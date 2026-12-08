"""Security helpers: real client IP, security headers, blocked files and an admin-login brute-force limit."""
from django.conf import settings
from django.contrib.auth.signals import user_logged_in, user_login_failed
from django.core.cache import cache
from django.dispatch import receiver
from django.http import HttpResponse

LOGIN_MAX_FAILURES = 5
LOGIN_LOCK_SECONDS = 15 * 60

# Files that live in ./frontend for the build tools only - never needed by visitors.
BLOCKED_FILES = {"/package.json", "/package-lock.json", "/tailwind.config.js", "/postcss.config.js"}

CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
])


def client_ip(request) -> str:
    """The visitor's IP. Behind a proxy (Render, Cloudflare) set NUM_PROXIES so the right
    X-Forwarded-For entry is used; with 0 the direct connection address is used (nobody can fake it)."""
    n = getattr(settings, "NUM_PROXIES", 0)
    if n > 0:
        parts = [p.strip() for p in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",") if p.strip()]
        if len(parts) >= n:
            return parts[-n]
    return request.META.get("REMOTE_ADDR", "unknown")


def _admin_prefix() -> str:
    return "/" + getattr(settings, "ADMIN_URL", "admin/").strip("/") + "/"


def _login_key(request) -> str:
    return f"admin-login-fail:{client_ip(request)}"


class SecurityMiddleware:
    """Blocks build files, adds CSP + Permissions-Policy (not on the admin pages) and limits admin logins."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path
        if path in BLOCKED_FILES or "/." in path:
            return HttpResponse("Not found", status=404, content_type="text/plain")

        if request.method == "POST" and path == _admin_prefix() + "login/":
            if cache.get(_login_key(request), 0) >= LOGIN_MAX_FAILURES:
                return HttpResponse(
                    "Too many failed login attempts. Please wait 15 minutes and try again.",
                    status=429, content_type="text/plain",
                )

        response = self.get_response(request)
        response.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()")
        if not path.startswith(_admin_prefix()):          # the Django admin needs its own inline scripts
            response.setdefault("Content-Security-Policy", CSP)
        return response


@receiver(user_login_failed)
def _count_failed_login(sender, credentials=None, request=None, **kwargs):
    if request is None:
        return
    key = _login_key(request)
    cache.add(key, 0, LOGIN_LOCK_SECONDS)
    try:
        cache.incr(key)
    except ValueError:
        cache.set(key, 1, LOGIN_LOCK_SECONDS)


@receiver(user_logged_in)
def _reset_failed_logins(sender, request=None, **kwargs):
    if request is not None:
        cache.delete(_login_key(request))
