"""JSON API consumed by the static Comil frontend."""
import json
import logging

from django.conf import settings
from django.core.cache import cache
from django.views.decorators.cache import never_cache
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from .security import client_ip
from .models import Category, ContactMessage, Product, QuoteItem, QuoteRequest

logger = logging.getLogger(__name__)

MAX_ITEMS = 50
RATE_LIMIT = 10  # submissions
RATE_WINDOW = 600  # per 10 minutes, per IP
QUANTITY_RANGES = {"", "1", "2-4", "5-10", "10+"}


def _error(message: str, status: int = 400, **extra) -> JsonResponse:
    return JsonResponse({"ok": False, "error": message, **extra}, status=status)


def _client_ip(request) -> str:
    return client_ip(request)      # honours NUM_PROXIES (see settings)


def _rate_limited(request, bucket: str) -> bool:
    key = f"rl:{bucket}:{_client_ip(request)}"
    cache.add(key, 0, RATE_WINDOW)
    try:
        return cache.incr(key) > RATE_LIMIT
    except ValueError:  # key expired between add and incr
        cache.set(key, 1, RATE_WINDOW)
        return False


def _json_body(request):
    # Only real JSON requests: a plain <form> on another site cannot send this content type (CSRF protection).
    if request.content_type != "application/json":
        return None
    try:
        data = json.loads(request.body.decode("utf-8") or "{}")
    except (ValueError, UnicodeDecodeError):
        return None
    return data if isinstance(data, dict) else None


def _text(data: dict, key: str, max_len: int) -> str:
    value = data.get(key, "")
    return value.strip()[:max_len] if isinstance(value, str) else ""


def _lang(data: dict) -> str:
    return "ar" if data.get("language") == "ar" else "en"


def _valid_email(value: str) -> bool:
    try:
        validate_email(value)
    except ValidationError:
        return False
    return True


def _one_line(value: str) -> str:
    """No line breaks in e-mail subjects (header injection)."""
    return " ".join(str(value).split())


def _notify(subject: str, body: str) -> None:
    subject = _one_line(subject)
    recipient = getattr(settings, "NOTIFY_EMAIL", "")
    if not recipient:
        return
    try:
        send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [recipient], fail_silently=True)
    except Exception:  # never fail a submission because of mail trouble
        logger.exception("Could not send notification e-mail")


@never_cache          # always send the latest data: a product removed from 'featured' must disappear at once
@require_GET
def catalog(request):
    """Categories + active products in the exact shape the frontend data module uses."""
    categories = [
        {"id": c.slug, "name_en": c.name_en, "name_ar": c.name_ar, "logo": c.logo.url if c.logo else ""}
        for c in Category.objects.all()
    ]
    products = [
        p.to_frontend()
        for p in Product.objects.filter(is_active=True).select_related("category")
    ]
    return JsonResponse({"categories": categories, "products": products})


@csrf_exempt
@require_POST
def create_quote(request):
    data = _json_body(request)
    if data is None:
        return _error("Invalid JSON body.")
    if data.get("website"):  # honeypot: real users never fill this hidden field
        return JsonResponse({"ok": True, "reference": "Q0000000000"})
    if _rate_limited(request, "quote"):
        return _error("Too many requests. Please try again later.", status=429)

    company = _text(data, "company", 200)
    email = _text(data, "email", 254)
    if not company or not _valid_email(email):
        return _error("Company name and a valid e-mail are required.")

    quantity_range = _text(data, "quantity", 10)
    if quantity_range not in QUANTITY_RANGES:
        quantity_range = ""

    raw_items = data.get("items")
    raw_items = raw_items if isinstance(raw_items, list) else []
    raw_items = [i for i in raw_items if isinstance(i, dict)][:MAX_ITEMS]

    codes = {str(i.get("id", ""))[:60] for i in raw_items}
    products = {p.code: p for p in Product.objects.filter(code__in=codes)}

    with transaction.atomic():
        quote = QuoteRequest.objects.create(
            company_name=company,
            email=email,
            phone=_text(data, "phone", 40),
            quantity_range=quantity_range,
            notes=_text(data, "notes", 4000),
            language=_lang(data),
        )
        lines = []
        for item in raw_items:
            product = products.get(str(item.get("id", ""))[:60])
            try:
                qty = max(1, min(int(item.get("quantity", 1)), 99999))
            except (TypeError, ValueError):
                qty = 1
            name = product.name_en if product else _text(item, "name", 200)
            sku = product.sku if product else _text(item, "sku", 60)
            if not name:
                continue
            lines.append(QuoteItem(quote=quote, product=product, product_name=name, sku=sku, quantity=qty))
        QuoteItem.objects.bulk_create(lines)

    _notify(
        f"New quotation request {quote.reference} — {quote.company_name}",
        f"{quote.company_name} <{quote.email}> {quote.phone}\n\n"
        + "\n".join(f"- {l.quantity} x {l.product_name} ({l.sku})" for l in lines)
        + f"\n\nNotes: {quote.notes}",
    )
    return JsonResponse({"ok": True, "reference": quote.reference}, status=201)


@csrf_exempt
@require_POST
def create_contact(request):
    data = _json_body(request)
    if data is None:
        return _error("Invalid JSON body.")
    if data.get("website"):
        return JsonResponse({"ok": True})
    if _rate_limited(request, "contact"):
        return _error("Too many requests. Please try again later.", status=429)

    name = _text(data, "name", 150)
    email = _text(data, "email", 254)
    message = _text(data, "message", 5000)
    if not name or not message or not _valid_email(email):
        return _error("Name, a valid e-mail and a message are required.")

    msg = ContactMessage.objects.create(
        name=name,
        company=_text(data, "company", 200),
        email=email,
        phone=_text(data, "phone", 40),
        subject=_text(data, "subject", 200),
        message=message,
        language=_lang(data),
    )
    _notify(f"New contact message from {msg.name}", f"{msg.name} <{msg.email}> {msg.phone}\n\n{msg.message}")
    return JsonResponse({"ok": True}, status=201)
