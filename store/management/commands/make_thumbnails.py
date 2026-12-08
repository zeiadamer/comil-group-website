"""Creates a small copy (360 px) of every product picture so the catalogue pages load fast.

    python manage.py make_thumbnails

The copies go to frontend/assets/images/products/thumbs/. Run it again after adding pictures
(pictures that already have an up-to-date copy are skipped).
"""
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from PIL import Image

EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def make_thumb(src: Path, dest: Path, size: int = 360) -> None:
    with Image.open(src) as im:
        im.load()
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            bg = Image.new("RGB", im.size, (255, 255, 255))
            bg.paste(im, mask=im.split()[3])
            im = bg
        im = im.convert("RGB")
        im.thumbnail((size, size), Image.LANCZOS)
        dest.parent.mkdir(parents=True, exist_ok=True)
        im.save(dest, "JPEG", quality=80, optimize=True, progressive=True)


class Command(BaseCommand):
    help = "Create small copies of the product pictures (faster pages)."

    def handle(self, *args, **options):
        src_dir = Path(settings.BASE_DIR) / "frontend" / "assets" / "images" / "products"
        out_dir = src_dir / "thumbs"
        if not src_dir.is_dir():
            self.stderr.write(f"Folder not found: {src_dir}")
            return
        made = skipped = failed = 0
        for f in sorted(src_dir.iterdir()):
            if not f.is_file() or f.suffix.lower() not in EXTS:
                continue
            dest = out_dir / (f.stem + ".jpg")
            if dest.exists() and dest.stat().st_mtime >= f.stat().st_mtime:
                skipped += 1
                continue
            try:
                make_thumb(f, dest)
                made += 1
            except Exception as exc:  # one broken picture must not stop the rest
                failed += 1
                self.stderr.write(f"  skipped {f.name}: {exc}")
        self.stdout.write(f"Done: {made} created, {skipped} already up to date, {failed} failed.")
