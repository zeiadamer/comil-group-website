import re
import tempfile
import zipfile
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.contrib import admin
from django.core.exceptions import PermissionDenied
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.utils import timezone
from datetime import timedelta
from django.shortcuts import render
from django.urls import path
from django.utils.html import format_html

from .excel_convert import convert_many, write_rows
from .excel_export import products_workbook

MAX_EXCEL_FILES = 20
MAX_EXCEL_BYTES = 25 * 1024 * 1024          # per uploaded file
MAX_EXCEL_UNPACKED = 400 * 1024 * 1024      # what the .xlsx may expand to (zip-bomb guard)


def _xlsx_problem(path: Path):
    """Returns a message when the file is not a normal .xlsx (zip) workbook, else None."""
    try:
        with zipfile.ZipFile(path) as zf:
            if "xl/workbook.xml" not in zf.namelist():
                return "is not an Excel workbook"
            if sum(i.file_size for i in zf.infolist()) > MAX_EXCEL_UNPACKED:
                return "is too large once unpacked"
            if any(i.filename.startswith(("/", "..")) or ".." in i.filename.split("/") for i in zf.infolist()):
                return "contains unsafe paths"
    except zipfile.BadZipFile:
        return "is not a valid .xlsx file"
    return None

from .models import Category, ContactMessage, Product, QuoteItem, QuoteRequest


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("logo_preview", "slug", "name_en", "name_ar", "products_count", "sort_order")
    list_display_links = ("slug", "name_en")
    list_editable = ("sort_order",)
    search_fields = ("slug", "name_en", "name_ar")

    @admin.display(description="Logo")
    def logo_preview(self, obj):
        if obj.logo:
            return format_html('<img src="{}" style="height:32px;max-width:120px;object-fit:contain">', obj.logo.url)
        return "—"

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(_products=Count("products"))

    @admin.display(description="Products inside", ordering="_products")
    def products_count(self, obj):
        return obj._products


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("sku", "name_en", "brand", "category", "is_featured", "is_active", "sort_order")
    list_filter = ("category", "brand", "is_featured", "is_active")
    list_editable = ("is_featured", "is_active", "sort_order")
    search_fields = ("sku", "code", "brand", "name_en", "name_ar")
    prepopulated_fields = {"code": ("sku",)}
    list_per_page = 200          # more rows per page, so "Delete selected" can cover more at once
    actions_on_top = True
    actions_on_bottom = True
    actions = ["make_featured", "remove_featured", "export_selected"]

    XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    @admin.action(description="Export selected products to Excel (backup / bulk edit)")
    def export_selected(self, request, queryset):
        resp = HttpResponse(products_workbook(queryset), content_type=self.XLSX)
        resp["Content-Disposition"] = 'attachment; filename="comil-products-selected.xlsx"'
        return resp

    def export_all_view(self, request):
        """Every product in one .xlsx - same columns as the import, so it can be edited in Excel and uploaded again."""
        if not self.has_view_permission(request):
            raise PermissionDenied
        resp = HttpResponse(products_workbook(self.model.objects.all()), content_type=self.XLSX)
        resp["Content-Disposition"] = f'attachment; filename="comil-products-{timezone.now():%Y-%m-%d}.xlsx"'
        return resp

    @admin.action(description="Show on the first page (featured) - selected products")
    def make_featured(self, request, queryset):
        n = queryset.update(is_featured=True)
        self.message_user(request, f"{n} product(s) will now appear in 'Featured Products' on the first page.")

    @admin.action(description="Remove from the first page (not featured) - selected products")
    def remove_featured(self, request, queryset):
        n = queryset.update(is_featured=False)
        self.message_user(request, f"{n} product(s) removed from 'Featured Products'.")

    change_list_template = "admin/store/product/change_list.html"   # adds the "Import from Excel" button

    def get_urls(self):
        extra = [path("import-excel/", self.admin_site.admin_view(self.import_excel_view),
                      name="store_product_import_excel"),
                 path("export-excel/", self.admin_site.admin_view(self.export_all_view),
                      name="store_product_export_excel")]
        return extra + super().get_urls()

    def import_excel_view(self, request):
        """Upload one or more supplier .xlsx sheets -> split into products -> import (or preview only)."""
        if not self.has_add_permission(request):
            raise PermissionDenied
        ctx = {**self.admin_site.each_context(request), "opts": self.model._meta,
               "title": "Import products from Excel"}
        if request.method == "POST":
            files = request.FILES.getlist("files")
            cats_en = request.POST.getlist("cat_en")      # one category per file, same order as the files
            cats_ar = request.POST.getlist("cat_ar")
            preview = bool(request.POST.get("preview"))
            bad = [f.name for f in files if not f.name.lower().endswith(".xlsx")]
            if not files:
                ctx["error"] = "Choose at least one .xlsx file."
            elif bad:
                ctx["error"] = "Only .xlsx files are accepted: " + ", ".join(bad)
            elif len(files) > MAX_EXCEL_FILES:
                ctx["error"] = f"Please upload at most {MAX_EXCEL_FILES} files at a time."
            elif any(f.size > MAX_EXCEL_BYTES for f in files):
                ctx["error"] = f"Each file must be smaller than {MAX_EXCEL_BYTES // (1024 * 1024)} MB."
            else:
                with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
                    items = []
                    for i, f in enumerate(files):
                        dest = Path(tmp) / Path(f.name).name
                        with open(dest, "wb") as fh:
                            for chunk in f.chunks():
                                fh.write(chunk)
                        problem = _xlsx_problem(dest)
                        if problem:
                            raise ValueError(f"{f.name} {problem}.")
                        en = (cats_en[i].strip() if i < len(cats_en) else "") or re.sub(r"[-_]+", " ", dest.stem).strip()
                        ar = cats_ar[i].strip() if i < len(cats_ar) else ""
                        items.append((dest, en, ar))
                    try:
                        rows, report = convert_many(
                            items, Path(settings.BASE_DIR) / "frontend" / "assets" / "images" / "products",
                            Path(tmp) / "logos")
                        out_file = Path(tmp) / "import.xlsx"
                        write_rows(rows, out_file)
                        out, err = StringIO(), StringIO()
                        try:
                            call_command("import_catalog", str(out_file), dry_run=preview, stdout=out, stderr=err, no_color=True)
                            ctx["result"] = re.sub(r"\x1b\[[0-9;]*m", "", out.getvalue())
                        except CommandError as exc:
                            ctx["error"] = re.sub(r"\x1b\[[0-9;]*m", "", f"{exc}\n{err.getvalue()}")
                        ctx["report"] = report
                        ctx["count"] = len(rows)
                        ctx["flagged"] = [r for r in rows if r["review_note"]][:40]
                        ctx["flagged_total"] = sum(1 for r in rows if r["review_note"])
                        ctx["preview"] = preview
                    except Exception as exc:  # a broken sheet should show a message, not a 500 page
                        ctx["error"] = f"Could not read the file(s): {exc}"
        return render(request, "admin/store/product/import_excel.html", ctx)


class QuoteItemInline(admin.TabularInline):
    model = QuoteItem
    extra = 0
    readonly_fields = ("product", "product_name", "sku", "quantity")
    can_delete = False


@admin.register(QuoteRequest)
class QuoteRequestAdmin(admin.ModelAdmin):
    list_display = ("reference", "company_name", "email", "phone", "status", "created_at")
    list_filter = ("status", "language", "created_at")
    list_editable = ("status",)
    search_fields = ("reference", "company_name", "email", "phone")
    readonly_fields = ("reference", "created_at", "updated_at")
    inlines = [QuoteItemInline]
    date_hierarchy = "created_at"
    change_list_template = "admin/store/quoterequest/change_list.html"

    def get_urls(self):
        extra = [path("reports/", self.admin_site.admin_view(self.reports_view), name="store_quoterequest_reports")]
        return extra + super().get_urls()

    def reports_view(self, request):
        """What customers ask for: most requested products / brands / categories and requests per day."""
        if not self.has_view_permission(request):
            raise PermissionDenied
        now = timezone.now()
        items = QuoteItem.objects.all()

        def with_pct(rows, key):
            top = max([r[key] for r in rows], default=0) or 1
            for r in rows:
                r["pct"] = round(100 * r[key] / top)
            return rows

        products = with_pct(list(items.values("product_name", "sku").annotate(times=Count("quote", distinct=True), qty=Sum("quantity")).order_by("-times", "-qty")[:15]), "times")
        known = items.exclude(product__isnull=True)
        brands = with_pct(list(known.exclude(product__brand="").values("product__brand").annotate(times=Count("quote", distinct=True), qty=Sum("quantity")).order_by("-times", "-qty")[:10]), "times")
        cats = with_pct(list(known.values("product__category__name_en").annotate(times=Count("quote", distinct=True), qty=Sum("quantity")).order_by("-times", "-qty")[:10]), "times")
        days = with_pct(list(QuoteRequest.objects.filter(created_at__gte=now - timedelta(days=30)).annotate(day=TruncDate("created_at")).values("day").annotate(n=Count("id")).order_by("-day")), "n")
        ctx = {
            **self.admin_site.each_context(request), "opts": self.model._meta, "title": "Quotation insights",
            "total": QuoteRequest.objects.count(),
            "last7": QuoteRequest.objects.filter(created_at__gte=now - timedelta(days=7)).count(),
            "last30": QuoteRequest.objects.filter(created_at__gte=now - timedelta(days=30)).count(),
            "new": QuoteRequest.objects.filter(status=QuoteRequest.Status.NEW).count(),
            "products": products, "brands": brands, "cats": cats, "days": days,
        }
        return render(request, "admin/store/quoterequest/reports.html", ctx)


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "subject", "is_handled", "created_at")
    list_filter = ("is_handled", "created_at")
    list_editable = ("is_handled",)
    search_fields = ("name", "email", "company", "message")
    readonly_fields = ("created_at",)
