"""Import the real catalog from a .xlsx/.csv file (see tools/extract_catalog.py for the template)."""
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Max

from store.catalog_import import parse_row, read_rows
from store.models import Category, Product

IMAGE_DIR = "assets/images/products/"


class Command(BaseCommand):
    help = "Create or update categories and products from a spreadsheet. Safe to re-run (matched by SKU)."

    def add_arguments(self, parser):
        parser.add_argument("file", help="Path to the .xlsx or .csv file")
        parser.add_argument("--dry-run", action="store_true", help="Validate only, write nothing")
        parser.add_argument("--replace-demo", action="store_true",
                            help="Delete the demo products created by `seed` (SKUs starting with DEMO-)")

    def handle(self, *args, file, dry_run, replace_demo, **options):
        path = Path(file)
        if not path.exists():
            raise CommandError(f"File not found: {path}")
        rows = read_rows(path)

        clean, errors = [], []
        for line, row in enumerate(rows, start=2):
            item, err = parse_row(row, line)
            if err:
                errors.append(err)
            elif item:
                clean.append(item)

        seen = {}
        for item in clean:
            if item["code"] in seen:
                errors.append(f"duplicate SKU: {item['sku']}")
            seen[item["code"]] = True

        frontend_dir = Path(settings.BASE_DIR) / "frontend" / IMAGE_DIR
        for item in clean:
            if item["image"] and not (frontend_dir / item["image"]).exists():
                self.stdout.write(self.style.WARNING(
                    f"  image not found for {item['sku']}: {item['image']} (put it in frontend/{IMAGE_DIR})"))

        if errors:
            for e in errors:
                self.stderr.write(self.style.ERROR(e))
            raise CommandError(f"{len(errors)} problem(s) found; nothing was imported.")
        if dry_run:
            self.stdout.write(self.style.SUCCESS(f"OK: {len(clean)} products would be imported."))
            return

        with transaction.atomic():
            if replace_demo:
                n, _ = Product.objects.filter(sku__startswith="DEMO-").delete()
                self.stdout.write(f"Deleted {n} demo product(s).")
            # New products go after the ones that already exist, so they never jump in between.
            next_order = (Product.objects.aggregate(m=Max("sort_order"))["m"] or 0) + 1
            cats, created, updated = {}, 0, 0
            for order, item in enumerate(clean):
                slug = item["category_slug"]
                if slug not in cats:
                    # Reuse an existing category (same slug, or same English name) and leave its names/logo alone.
                    cat = (Category.objects.filter(slug=slug).first()
                           or Category.objects.filter(name_en__iexact=item["category_en"]).first())
                    if cat is None:
                        cat = Category.objects.create(
                            slug=slug, name_en=item["category_en"], name_ar=item["category_ar"],
                            sort_order=(Category.objects.aggregate(m=Max("sort_order"))["m"] or 0) + 1,
                        )
                    cats[slug] = cat
                fields = {
                    "sku": item["sku"],
                    "brand": item["brand"],
                    "category": cats[slug],
                    "name_en": item["name_en"],
                    "name_ar": item["name_ar"],
                    "short_description_en": item["description_en"],
                    "short_description_ar": item["description_ar"],
                    "specs": item["specs"],
                    "image_path": (IMAGE_DIR + item["image"]) if item["image"] else "",
                    "is_featured": item["featured"],
                    "is_active": item["active"],
                }
                product = Product.objects.filter(code=item["code"]).first()
                if product is None:
                    Product.objects.create(code=item["code"], sort_order=next_order + order, **fields)
                    created += 1
                else:  # re-import: update the data, keep its position
                    for key, value in fields.items():
                        setattr(product, key, value)
                    product.save()
                    updated += 1
        self.stdout.write(self.style.SUCCESS(f"Done: {created} created, {updated} updated."))
