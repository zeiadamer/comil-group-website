import json

from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse

from .models import Category, ContactMessage, Product, QuoteRequest


def post_json(client, url, payload):
    return client.post(url, data=json.dumps(payload), content_type="application/json")


class CatalogApiTests(TestCase):
    def test_seed_and_catalog_shape(self):
        call_command("seed")
        call_command("seed")  # idempotent
        self.assertEqual(Product.objects.count(), 18)
        data = self.client.get(reverse("store:catalog")).json()
        self.assertEqual(len(data["products"]), 18)
        first = data["products"][0]
        for key in ("id", "sku", "category", "name", "shortDescription", "specs", "image", "isFeatured"):
            self.assertIn(key, first)
        self.assertEqual(set(first["name"]), {"en", "ar"})

    def test_inactive_products_hidden(self):
        cat = Category.objects.create(slug="x", name_en="X", name_ar="س")
        Product.objects.create(code="p1", sku="S1", category=cat, name_en="A", name_ar="أ", is_active=False)
        self.assertEqual(self.client.get(reverse("store:catalog")).json()["products"], [])


class QuoteApiTests(TestCase):
    def setUp(self):
        cache.clear()
        call_command("seed")

    def test_creates_quote_with_items(self):
        p = Product.objects.first()
        res = post_json(self.client, reverse("store:create_quote"), {
            "company": "Hotel A", "email": "a@hotel.com", "quantity": "2-4", "language": "ar",
            "items": [{"id": p.code, "name": "ignored", "quantity": 3}, {"id": "", "name": "Custom", "sku": "C1"}],
        })
        self.assertEqual(res.status_code, 201)
        quote = QuoteRequest.objects.get(reference=res.json()["reference"])
        self.assertEqual(quote.language, "ar")
        self.assertEqual(quote.quantity_range, "2-4")
        lines = list(quote.items.order_by("id"))
        self.assertEqual((lines[0].product, lines[0].quantity, lines[0].product_name), (p, 3, p.name_en))
        self.assertEqual((lines[1].product, lines[1].product_name), (None, "Custom"))

    def test_validation(self):
        url = reverse("store:create_quote")
        self.assertEqual(post_json(self.client, url, {"company": "", "email": "a@b.com"}).status_code, 400)
        self.assertEqual(post_json(self.client, url, {"company": "X", "email": "nope"}).status_code, 400)
        self.assertEqual(self.client.post(url, data="not json", content_type="application/json").status_code, 400)
        self.assertEqual(QuoteRequest.objects.count(), 0)

    def test_honeypot_and_method(self):
        url = reverse("store:create_quote")
        post_json(self.client, url, {"company": "Bot", "email": "b@b.com", "website": "spam"})
        self.assertEqual(QuoteRequest.objects.count(), 0)
        self.assertEqual(self.client.get(url).status_code, 405)

    def test_rate_limit(self):
        url = reverse("store:create_quote")
        codes = [post_json(self.client, url, {"company": "X", "email": "a@b.com"}).status_code for _ in range(12)]
        self.assertEqual(codes[:10], [201] * 10)
        self.assertEqual(codes[10:], [429, 429])


class ContactApiTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_contact_message(self):
        res = post_json(self.client, reverse("store:create_contact"),
                        {"name": "Ali", "email": "ali@x.com", "message": "Hi"})
        self.assertEqual(res.status_code, 201)
        self.assertEqual(ContactMessage.objects.get().name, "Ali")

    def test_contact_requires_fields(self):
        res = post_json(self.client, reverse("store:create_contact"), {"name": "Ali", "email": "bad", "message": ""})
        self.assertEqual(res.status_code, 400)


class FrontendServingTests(TestCase):
    def test_pages_served_by_whitenoise(self):
        for path in ("/", "/products.html", "/about.html", "/brands.html", "/contact.html",
                     "/product-details.html", "/js/main.js", "/css/output.css"):
            self.assertEqual(self.client.get(path).status_code, 200, path)
