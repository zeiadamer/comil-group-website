"""Search-engine and sharing pages: robots.txt, sitemap.xml and one shareable page per product (/p/<code>/)."""
import json
from urllib.parse import quote
from xml.sax.saxutils import escape

from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, render
from django.views.decorators.http import require_GET

from .models import Product

STATIC_PAGES = ["", "products.html", "brands.html", "about.html", "contact.html"]


def _abs(request, path: str) -> str:
    if path.startswith(("http://", "https://")):
        return path
    return request.build_absolute_uri("/" + path.lstrip("/"))


@require_GET
def robots_txt(request):
    body = "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: " + _abs(request, "sitemap.xml") + "\n"
    return HttpResponse(body, content_type="text/plain")


@require_GET
def sitemap_xml(request):
    urls = [(_abs(request, p), None) for p in STATIC_PAGES]
    for code, updated in Product.objects.filter(is_active=True).order_by("id").values_list("code", "updated_at")[:49000]:
        urls.append((_abs(request, f"p/{code}/"), updated.date().isoformat()))
    parts = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, lastmod in urls:
        parts.append(f"<url><loc>{escape(loc)}</loc>" + (f"<lastmod>{lastmod}</lastmod>" if lastmod else "") + "</url>")
    parts.append("</urlset>")
    return HttpResponse("\n".join(parts), content_type="application/xml")


@require_GET
def product_page(request, code):
    """A complete, indexable page for one product. Google, WhatsApp and Facebook read this one."""
    product = get_object_or_404(Product.objects.select_related("category"), code=code, is_active=True)
    canonical = _abs(request, f"p/{product.code}/")
    image = _abs(request, product.image_url) if product.image_url else ""
    description = (product.short_description_en or f"{product.name_en} - Comil Group commercial kitchen & hospitality equipment.")[:300]
    wa_text = f"Hello Comil Group, I would like a quotation for: {product.name_en} (SKU: {product.sku})\n{canonical}"
    ld = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name_en,
        "sku": product.sku,
        "description": description,
        "category": product.category.name_en,
        "url": canonical,
    }
    if product.brand:
        ld["brand"] = {"@type": "Brand", "name": product.brand}
    if image:
        ld["image"] = [image]
    specs = [s for s in (product.specs or []) if isinstance(s, dict)]
    ctx = {
        "product": product,
        "canonical": canonical,
        "image": image,
        "description": description,
        "specs": specs,
        "details_url": f"/product-details.html?id={quote(product.code)}",
        "wa_link": f"https://wa.me/{settings.WHATSAPP_NUMBER}?text={quote(wa_text)}",
        "site_url": _abs(request, "products.html"),
        # "<" is escaped so the data can never close the <script> tag
        "ld_json": json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c"),
    }
    return render(request, "store/product_page.html", ctx)
