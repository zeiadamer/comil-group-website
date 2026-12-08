"""Domain models: bilingual catalog, quotation requests (RFQ) and contact messages."""
import uuid

from django.core.validators import MinValueValidator
from django.db import models


class Category(models.Model):
    slug = models.SlugField(max_length=60, unique=True)
    name_en = models.CharField("name (English)", max_length=100)
    name_ar = models.CharField("name (Arabic)", max_length=100)
    logo = models.ImageField(
        upload_to="categories/", blank=True,
        help_text="Optional. When set, the website shows this logo instead of the category name.",
    )
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["sort_order", "name_en"]

    def __str__(self) -> str:
        return self.name_en


class Product(models.Model):
    # `code` is the public identifier used by the frontend (?id=comil-ck-001).
    code = models.SlugField(max_length=60, unique=True)
    sku = models.CharField(max_length=60)
    brand = models.CharField(max_length=100, blank=True, help_text="e.g. Mepra, Hisar. Shown on the product and searchable.")
    category = models.ForeignKey(Category, related_name="products", on_delete=models.CASCADE)

    name_en = models.CharField("name (English)", max_length=200)
    name_ar = models.CharField("name (Arabic)", max_length=200)
    short_description_en = models.TextField("short description (English)", blank=True)
    short_description_ar = models.TextField("short description (Arabic)", blank=True)

    # List of {label_en, label_ar, value_en, value_ar}
    specs = models.JSONField(default=list, blank=True)

    # Either an uploaded image or a path to a bundled frontend asset.
    image = models.ImageField(upload_to="products/", blank=True)
    image_path = models.CharField(
        max_length=255, blank=True, help_text="Bundled asset path, e.g. assets/images/products/fryer.jpg"
    )

    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "id"]
        indexes = [models.Index(fields=["is_active", "sort_order"], name="store_product_active_sort_idx")]

    def __str__(self) -> str:
        return f"{self.sku} — {self.name_en}"

    def save(self, *args, **kwargs):
        # The admin form sends an empty "specs" box as None, but the column is NOT NULL.
        if self.specs is None:
            self.specs = []
        super().save(*args, **kwargs)

    @property
    def image_url(self) -> str:
        if self.image:
            return self.image.url
        return self.image_path

    def to_frontend(self) -> dict:
        """Shape expected by js/data/products.js."""
        return {
            "id": self.code,
            "sku": self.sku,
            "brand": self.brand,
            "category": self.category.slug,
            "name": {"en": self.name_en, "ar": self.name_ar},
            "shortDescription": {
                "en": self.short_description_en,
                "ar": self.short_description_ar,
            },
            "specs": self.specs or [],
            "image": self.image_url,
            "isFeatured": self.is_featured,
        }


class QuoteRequest(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "New"
        CONTACTED = "contacted", "Contacted"
        QUOTED = "quoted", "Quotation sent"
        CLOSED = "closed", "Closed"

    reference = models.CharField(max_length=12, unique=True, editable=False)
    company_name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    quantity_range = models.CharField(max_length=10, blank=True)
    notes = models.TextField(blank=True)
    language = models.CharField(max_length=2, default="en")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "quotation request"

    def __str__(self) -> str:
        return f"{self.reference} — {self.company_name}"

    def save(self, *args, **kwargs):
        if not self.reference:
            self.reference = "Q" + uuid.uuid4().hex[:10].upper()
        super().save(*args, **kwargs)


class QuoteItem(models.Model):
    quote = models.ForeignKey(QuoteRequest, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    # Snapshots keep the request readable even if the product is later edited/removed.
    product_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=60, blank=True)
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])

    def __str__(self) -> str:
        return f"{self.quantity} x {self.product_name}"


class ContactMessage(models.Model):
    name = models.CharField(max_length=150)
    company = models.CharField(max_length=200, blank=True)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    subject = models.CharField(max_length=200, blank=True)
    message = models.TextField()
    language = models.CharField(max_length=2, default="en")
    is_handled = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.name} <{self.email}>"
