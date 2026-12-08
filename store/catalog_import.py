"""Pure-python parsing of the catalog spreadsheet (no Django imports, so it is easy to test)."""
import csv
import re
import unicodedata
from pathlib import Path

MAX_SPECS = 6

COLUMNS = (
    ["sku", "category_en", "category_ar", "name_en", "name_ar", "brand",
     "description_en", "description_ar", "image", "featured", "active"]
    + [f"spec{n}_{part}" for n in range(1, MAX_SPECS + 1)
       for part in ("label_en", "label_ar", "value_en", "value_ar")]
)

TRUE = {"1", "true", "yes", "y", "x", "نعم", "ايوه", "أيوه"}


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFKD", str(value)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def read_rows(path):
    """Return a list of dicts (header -> text) from .csv or .xlsx."""
    path = Path(path)
    if path.suffix.lower() == ".csv":
        with open(path, newline="", encoding="utf-8-sig") as fh:
            return [{(k or "").strip(): (v or "").strip() for k, v in r.items()} for r in csv.DictReader(fh)]
    from openpyxl import load_workbook

    wb = load_workbook(path, read_only=True, data_only=True)
    sheet = wb["products"] if "products" in wb.sheetnames else wb.worksheets[0]
    rows = list(sheet.iter_rows(values_only=True))
    wb.close()  # release the file (Windows refuses to delete an open file)
    if not rows:
        return []
    header = [str(h or "").strip() for h in rows[0]]
    return [
        {header[i]: ("" if v is None else str(v).strip()) for i, v in enumerate(r) if i < len(header)}
        for r in rows[1:]
    ]


def parse_row(row, line):
    """Validate one row. Returns (clean_dict, None) or (None, error_message)."""
    sku = row.get("sku", "")
    name_en = row.get("name_en", "")
    cat_en = row.get("category_en", "")
    if not sku and not name_en:
        return None, None  # empty line, skip silently
    if not sku or not name_en or not cat_en:
        return None, f"line {line}: sku, name_en and category_en are required"
    specs = []
    for n in range(1, MAX_SPECS + 1):
        g = lambda part: row.get(f"spec{n}_{part}", "")
        if g("label_en") or g("value_en") or g("label_ar") or g("value_ar"):
            specs.append({
                "label_en": g("label_en"), "label_ar": g("label_ar") or g("label_en"),
                "value_en": g("value_en"), "value_ar": g("value_ar") or g("value_en"),
            })
    return {
        "sku": sku[:60],
        "code": slugify(sku)[:60],
        "category_slug": slugify(cat_en)[:60],
        "category_en": cat_en[:100],
        "category_ar": (row.get("category_ar") or cat_en)[:100],
        "name_en": name_en[:200],
        "name_ar": (row.get("name_ar") or name_en)[:200],
        "brand": row.get("brand", "")[:100],
        "description_en": row.get("description_en", ""),
        "description_ar": row.get("description_ar") or row.get("description_en", ""),
        "image": row.get("image", ""),
        "featured": row.get("featured", "").strip().lower() in TRUE,
        "active": row.get("active", "").strip().lower() not in {"0", "false", "no", "لا"},
        "specs": specs,
    }, None
