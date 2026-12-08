"""
Django settings for the Comil Group website (static frontend + JSON API + admin).

Configuration is environment-driven so the same codebase runs locally
(SQLite, DEBUG on) and in production (Postgres, DEBUG off) without edits.
Copy .env.example to .env and adjust values.
"""
from pathlib import Path
import os

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def env_bool(key: str, default: bool = False) -> bool:
    return os.getenv(key, str(default)).strip().lower() in {"1", "true", "yes", "on"}


# --- Core security -----------------------------------------------------------
DEBUG = env_bool("DEBUG", False)          # safe default: debug pages leak code and settings, so it must be switched on on purpose
SECRET_KEY = os.getenv("SECRET_KEY", "").strip()
if not SECRET_KEY:
    if not DEBUG:
        from django.core.exceptions import ImproperlyConfigured
        raise ImproperlyConfigured("SECRET_KEY is missing. Put a long random value in .env (see .env.example).")
    SECRET_KEY = "dev-insecure-key-only-for-local-debugging"   # never used when DEBUG is off
elif not DEBUG and (len(SECRET_KEY) < 40 or SECRET_KEY.lower().startswith(("change-me", "dev-insecure"))):
    from django.core.exceptions import ImproperlyConfigured
    raise ImproperlyConfigured("SECRET_KEY is too short or is still the example value. Generate a new one (see .env.example).")

# WhatsApp number used in the "request a quote" links of the shareable product pages (country code, no + or spaces).
WHATSAPP_NUMBER = os.getenv("WHATSAPP_NUMBER", "YOUR_WHATSAPP_NUMBER")

# The admin lives at /<ADMIN_URL>. In production set ADMIN_URL to a private, hard-to-guess path (e.g. "panel-x7k2m9/").
ADMIN_URL = os.getenv("ADMIN_URL", "admin/").strip().strip("/") + "/"
# How many proxies sit in front of the site (Render = 1, Cloudflare + Render = 2, none = 0). Used to read the visitor's real IP.
NUM_PROXIES = int(os.getenv("NUM_PROXIES", "0"))
ALLOWED_HOSTS = [h.strip() for h in os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",") if h.strip()]
CSRF_TRUSTED_ORIGINS = [o.strip() for o in os.getenv("CSRF_TRUSTED_ORIGINS", "").split(",") if o.strip()]

# --- Applications ------------------------------------------------------------
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Local apps
    "store",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "store.security.SecurityMiddleware",            # blocked files, CSP, admin login limiter
    "whitenoise.middleware.WhiteNoiseMiddleware",  # serves static files in production
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# --- Database ----------------------------------------------------------------
# Defaults to SQLite. Set DATABASE_URL (e.g. postgres://user:pass@host:5432/db)
# to use Postgres in production. Parsing kept dependency-free.
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if DATABASE_URL.startswith(("postgres://", "postgresql://")):
    from urllib.parse import urlparse

    url = urlparse(DATABASE_URL)
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": url.path.lstrip("/"),
            "USER": url.username or "",
            "PASSWORD": url.password or "",
            "HOST": url.hostname or "",
            "PORT": str(url.port or ""),
            "CONN_MAX_AGE": 600,
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

# --- Password validation -----------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 12}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# --- Internationalization ----------------------------------------------------
LANGUAGE_CODE = "en-us"
TIME_ZONE = os.getenv("TIME_ZONE", "UTC")
USE_I18N = True
USE_TZ = True

# --- Static & media ----------------------------------------------------------
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    # Hashed+compressed manifest storage requires `collectstatic` to build a
    # manifest, so it's production-only. Dev/tests use the plain storage.
    "staticfiles": {
        "BACKEND": (
            "django.contrib.staticfiles.storage.StaticFilesStorage"
            if DEBUG
            else "whitenoise.storage.CompressedManifestStaticFilesStorage"
        )
    },
}

# The static Comil frontend (HTML/CSS/JS/assets) lives in ./frontend and is served
# at the site root by WhiteNoise (e.g. /products.html, /css/output.css, /assets/...).
WHITENOISE_ROOT = BASE_DIR / "frontend"
WHITENOISE_INDEX_FILE = True
WHITENOISE_AUTOREFRESH = DEBUG

MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# --- Notifications -----------------------------------------------------------
# Quotation requests / contact messages are always stored in the database.
# Set NOTIFY_EMAIL (and real SMTP settings) to also receive them by e-mail.
NOTIFY_EMAIL = os.getenv("NOTIFY_EMAIL", "").strip()
DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "no-reply@comil.local")
EMAIL_BACKEND = os.getenv("EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend")
EMAIL_HOST = os.getenv("EMAIL_HOST", "localhost")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "25"))
EMAIL_HOST_USER = os.getenv("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.getenv("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = env_bool("EMAIL_USE_TLS", False)

# --- Always-on hardening (also in development) -------------------------------
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_AGE = 60 * 60 * 8                  # admin sessions expire after 8 hours
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
X_FRAME_OPTIONS = "DENY"
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"
DATA_UPLOAD_MAX_MEMORY_SIZE = 2 * 1024 * 1024     # JSON / form bodies (files are limited separately)
DATA_UPLOAD_MAX_NUMBER_FIELDS = 5000              # admin lists with many editable rows send many fields
FILE_UPLOAD_PERMISSIONS = 0o644

# --- Logging: failed logins and server errors go to the console ---------------
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {
        "django.security": {"handlers": ["console"], "level": "WARNING", "propagate": False},
        "django.request": {"handlers": ["console"], "level": "WARNING", "propagate": False},
    },
}

# --- Production hardening (active only when DEBUG is off) --------------------
if not DEBUG:
    SECURE_SSL_REDIRECT = env_bool("SECURE_SSL_REDIRECT", True)
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = int(os.getenv("SECURE_HSTS_SECONDS", "31536000"))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_CONTENT_TYPE_NOSNIFF = True
    X_FRAME_OPTIONS = "DENY"
    if "*" in ALLOWED_HOSTS:
        from django.core.exceptions import ImproperlyConfigured
        raise ImproperlyConfigured("ALLOWED_HOSTS must list your real domain(s), not '*'.")

# --- Deployment overrides (appended for Render) ---
import os as _os
_db = _os.getenv("DATABASE_URL", "").strip()
if _db:
    import dj_database_url as _dj
    DATABASES = {"default": _dj.parse(_db, conn_max_age=600)}
try:
    ALLOWED_HOSTS
except NameError:
    ALLOWED_HOSTS = ["localhost", "127.0.0.1"]
try:
    CSRF_TRUSTED_ORIGINS
except NameError:
    CSRF_TRUSTED_ORIGINS = []
_rh = _os.getenv("RENDER_EXTERNAL_HOSTNAME")
if _rh:
    ALLOWED_HOSTS = list(ALLOWED_HOSTS) + [_rh]
    CSRF_TRUSTED_ORIGINS = list(CSRF_TRUSTED_ORIGINS) + ["https://" + _rh]

# --- Cloudinary media storage (only active when CLOUDINARY_URL is set) ---
if _os.getenv("CLOUDINARY_URL"):
    INSTALLED_APPS = list(INSTALLED_APPS) + ["cloudinary", "cloudinary_storage"]
    STORAGES = dict(STORAGES)
    STORAGES["default"] = {"BACKEND": "cloudinary_storage.storage.MediaCloudinaryStorage"}
