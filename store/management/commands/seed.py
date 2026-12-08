"""Load the Comil demo catalog (categories + products) from store/fixtures/catalog.json."""
import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from store.models import Category, Product

FIXTURE = Path(__file__).resolve().parents[2] / "fixtures" / "catalog.json"


class Command(BaseCommand):
    help = "Create or update demo categories and products (idempotent)."

    @transaction.atomic
    def handle(self, *args, **options):
        data = json.loads(FIXTURE.read_text(encoding="utf-8"))

        cats = {}
        for order, c in enumerate(data["categories"]):
            cats[c["id"]], _ = Category.objects.update_or_create(
                slug=c["id"],
                defaults={"name_en": c["name_en"], "name_ar": c["name_ar"], "sort_order": order},
            )

        for order, p in enumerate(data["products"]):
            Product.objects.update_or_create(
                code=p["id"],
                defaults={
                    "sku": p["sku"],
                    "category": cats[p["category"]],
                    "name_en": p["name"]["en"],
                    "name_ar": p["name"]["ar"],
                    "short_description_en": p["shortDescription"]["en"],
                    "short_description_ar": p["shortDescription"]["ar"],
                    "specs": p.get("specs", []),
                    "image_path": p.get("image", ""),
                    "is_featured": bool(p.get("isFeatured")),
                    "sort_order": order,
                },
            )
        self.stdout.write(self.style.SUCCESS(
            f"Seeded {len(cats)} categories and {len(data['products'])} products."
        ))
