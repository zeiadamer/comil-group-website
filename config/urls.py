from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from store import seo

urlpatterns = [
    path(settings.ADMIN_URL, admin.site.urls),
    path("api/", include("store.urls")),
    path("robots.txt", seo.robots_txt),
    path("sitemap.xml", seo.sitemap_xml),
    path("p/<str:code>/", seo.product_page, name="product_page"),
    # The static frontend (/, /products.html, /css/..., /js/..., /assets/...) is served
    # by WhiteNoise from ./frontend — see WHITENOISE_ROOT in settings.
]

# Serve user-uploaded media during development.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
