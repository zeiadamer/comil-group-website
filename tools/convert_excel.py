"""Command-line wrapper: python tools/convert_excel.py excel_files   (see store/excel_convert.py)"""
import argparse, csv, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from store.excel_convert import convert_many, write_rows  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", help="folder with the .xlsx files")
    ap.add_argument("--out", default=str(ROOT / "catalog_work" / "all_products.xlsx"))
    a = ap.parse_args()
    folder = Path(a.folder)
    files = sorted(p for p in folder.glob("*.xlsx") if not p.name.startswith("~$"))
    if not files:
        sys.exit(f"No .xlsx files in {folder}")
    cats, cfile = {}, folder / "categories.csv"
    if cfile.exists():
        with open(cfile, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                cats[r["file"].strip().lower()] = (r["category_en"].strip(), (r.get("category_ar") or "").strip())
    items, new_cats = [], []
    for p in files:
        if p.stem.lower() in cats:
            en, ar = cats[p.stem.lower()]
        else:
            en, ar = re.sub(r"[-_]+", " ", p.stem).strip(), ""
            new_cats.append((p.stem, en, ar))
        items.append((p, en, ar))
    rows, report = convert_many(items, ROOT / "frontend/assets/images/products", ROOT / "catalog_work" / "logos")
    if new_cats and not cfile.exists():
        with open(cfile, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f); w.writerow(["file", "category_en", "category_ar"]); w.writerows(new_cats)
        report.append(f"Created {cfile} with guessed categories (file names). Edit it, then run this script again.")
    elif new_cats:
        report.append("Files without a line in categories.csv (file name used as category): " + ", ".join(n[0] for n in new_cats))
    write_rows(rows, a.out)
    per = {}
    for r in rows:
        per[r["_src"].split("!")[0]] = per.get(r["_src"].split("!")[0], 0) + 1
    for k, v in per.items():
        print(f"{k}: {v} products")
    print(f"\nTOTAL {len(rows)} products from {len(files)} file(s) -> {a.out}")
    print(f"{sum(1 for r in rows if r['review_note'])} rows have a note in column 'review_note'")
    for line in report:
        print("!", line)


if __name__ == "__main__":
    main()
