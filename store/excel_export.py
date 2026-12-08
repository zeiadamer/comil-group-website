"""Products -> .xlsx in the same layout that `import_catalog` / the admin "Import from Excel" read (a backup you can edit and re-import)."""
from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

from .catalog_import import COLUMNS, MAX_SPECS

PICTURE_DIR = "assets/images/products/"


def products_workbook(queryset) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "products"
    ws.append(COLUMNS)
    for p in queryset.select_related("category").order_by("category__sort_order", "category__name_en", "sort_order", "id"):
        row = {
            "sku": p.sku, "category_en": p.category.name_en, "category_ar": p.category.name_ar,
            "name_en": p.name_en, "name_ar": p.name_ar, "brand": p.brand,
            "description_en": p.short_description_en, "description_ar": p.short_description_ar,
            "image": p.image_path[len(PICTURE_DIR):] if p.image_path.startswith(PICTURE_DIR) else "",
            "featured": "yes" if p.is_featured else "no", "active": "yes" if p.is_active else "no",
        }
        for n, spec in enumerate([s for s in (p.specs or []) if isinstance(s, dict)][:MAX_SPECS], start=1):
            for part in ("label_en", "label_ar", "value_en", "value_ar"):
                row[f"spec{n}_{part}"] = spec.get(part, "")
        ws.append([row.get(c, "") for c in COLUMNS])
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="1E293B")
    ws.freeze_panes = "B2"
    for i, c in enumerate(COLUMNS, start=1):
        ws.column_dimensions[get_column_letter(i)].width = {"sku": 26, "name_en": 34, "name_ar": 34, "description_en": 48, "description_ar": 44}.get(c, 14)
    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()
