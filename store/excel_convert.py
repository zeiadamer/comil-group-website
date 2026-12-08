"""
convert_excel.py - turn a FOLDER of supplier Excel sheets (the "web.xlsx" layout) into ONE
file that `manage.py import_catalog` understands, and copy the pictures to the website.

Expected layout of every sheet (same as web.xlsx):
    a header row   NO | DESCRIPTION | Brand | Code | Images      (extra columns are fine)
    item rows under it, pictures sitting in the Images column (merged cells are fine)
    several blocks one under the other, each starting with its own header row
    an optional title row right above a block ("Milano", "Side\\n45547") = series name

Usage (from the folder that contains manage.py):
    python tools/convert_excel.py  excel_files
    python tools/convert_excel.py  excel_files --out catalog_work/all_products.xlsx

Optional: put a file `categories.csv` inside the excel folder:
    file,category_en,category_ar
    cutlery,Cutlery,الشوك والسكاكين والملاعق
(`file` = the xlsx file name without .xlsx). If it is missing the script uses the file name as category
and creates the template for you.
Nothing is written to the database - it only prepares the Excel + the pictures.
"""
import argparse, csv, hashlib, io, re, struct, sys, zipfile
import posixpath
import xml.etree.ElementTree as ET
from pathlib import Path

from openpyxl import load_workbook, Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
from .catalog_import import COLUMNS

AR = {
    "table spoon": "ملعقة طعام", "table fork": "شوكة طعام", "table knife": "سكين طعام",
    "dessert spoon": "ملعقة حلو", "dessert fork": "شوكة حلو", "dessert knife": "سكين حلو",
    "soup spoon": "ملعقة شوربة", "mocha spoon": "ملعقة موكا", "tea spoon": "ملعقة شاي",
    "ice cream spoon": "ملعقة آيس كريم", "cake fork": "شوكة كيك", "cocktail spoon": "ملعقة كوكتيل",
    "steak knife": "سكين ستيك", "butter knife": "سكين زبدة", "soup serving ladle": "مغرفة تقديم الشوربة",
    "serving spoon": "ملعقة تقديم", "serving fork": "شوكة تقديم", "cake spatule": "مجرفة كيك",
    "cake spatula": "مجرفة كيك", "ice tea spoon": "ملعقة آيس تي", "fish knife": "سكين سمك",
    "fish fork": "شوكة سمك",
}
COUNTRY_AR = {"Italy": "إيطاليا", "Turkey": "تركيا", "Germany": "ألمانيا", "France": "فرنسا", "China": "الصين",
              "Spain": "إسبانيا", "Egypt": "مصر", "Japan": "اليابان", "Portugal": "البرتغال"}
GENERIC_ORIGIN = {"imported", "local", "italy", "turkey", "germany", "china", "france", "spain", "egypt"}
STRIP_TITLE = re.compile(r"\s*(cutlery|catalog(ue)?|products?|price\s*list|collection)\s*$", re.I)

NS = {"xdr": "http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing",
      "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
      "rel": "http://schemas.openxmlformats.org/package/2006/relationships"}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s).lower()).strip("-") or "x"


# ---------------------------------------------------------------- pictures
def emf_to_image(data):
    """Pull the bitmap out of an EMF file (EMR_STRETCHDIBITS / EMR_BITBLT records)."""
    pos, best = 0, None
    while pos + 8 <= len(data):
        rtype, size = struct.unpack_from("<II", data, pos)
        if size < 8:
            break
        rec = data[pos:pos + size]
        try:
            if rtype == 81 and size >= 80:                     # STRETCHDIBITS
                offBmi, cbBmi, offBits, cbBits = struct.unpack_from("<IIII", rec, 48)
            elif rtype == 76 and size >= 100:                  # BITBLT
                offBmi, cbBmi, offBits, cbBits = struct.unpack_from("<IIII", rec, 84)
            else:
                offBmi = 0
            if offBmi and cbBmi and cbBits:
                bmi, bits = rec[offBmi:offBmi + cbBmi], rec[offBits:offBits + cbBits]
                bmp = b"BM" + struct.pack("<IHHI", 14 + len(bmi) + len(bits), 0, 0, 14 + len(bmi)) + bmi + bits
                im = Image.open(io.BytesIO(bmp)); im.load()
                if best is None or im.width * im.height > best.width * best.height:
                    best = im
        except Exception:
            pass
        pos += size
    return best


def load_media(data, ext):
    if ext == "emf":
        return emf_to_image(data)
    try:
        im = Image.open(io.BytesIO(data)); im.load(); return im
    except Exception:
        return None


def resolve(base_dir, target):
    return target.lstrip("/") if target.startswith("/") else posixpath.normpath(posixpath.join(base_dir, target))


def sheet_images(zf, sheet_path):
    """-> list of dicts {r1, r2, c1, c2 (0-based, inclusive), data, ext} for one worksheet."""
    out = []
    rels_path = posixpath.join(posixpath.dirname(sheet_path), "_rels", posixpath.basename(sheet_path) + ".rels")
    if rels_path not in zf.namelist():
        return out
    for rel in ET.fromstring(zf.read(rels_path)):
        if rel.get("Type", "").endswith("/drawing"):
            dpath = resolve(posixpath.dirname(sheet_path), rel.get("Target"))
            drels = posixpath.join(posixpath.dirname(dpath), "_rels", posixpath.basename(dpath) + ".rels")
            targets = {}
            if drels in zf.namelist():
                for r in ET.fromstring(zf.read(drels)):
                    targets[r.get("Id")] = resolve(posixpath.dirname(dpath), r.get("Target"))
            for anchor in ET.fromstring(zf.read(dpath)):
                frm, to = anchor.find("xdr:from", NS), anchor.find("xdr:to", NS)
                blip = anchor.find(".//a:blip", NS)
                if frm is None or blip is None:
                    continue
                rid = blip.get("{%s}embed" % NS["r"])
                path = targets.get(rid)
                if not path or path not in zf.namelist():
                    continue
                r1 = int(frm.find("xdr:row", NS).text); c1 = int(frm.find("xdr:col", NS).text)
                if to is not None:
                    r2 = int(to.find("xdr:row", NS).text); c2 = int(to.find("xdr:col", NS).text)
                else:
                    r2, c2 = r1, c1
                out.append(dict(r1=r1, r2=r2, c1=c1, c2=c2, data=zf.read(path), ext=path.rsplit(".", 1)[-1].lower()))
    return out


def sheet_paths(zf):
    wb = ET.fromstring(zf.read("xl/workbook.xml"))
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))}
    res = {}
    for s in wb.find("m:sheets", NS):
        t = rels[s.get("{%s}id" % NS["r"])]
        res[s.get("name")] = t.lstrip("/") if t.startswith("/") else posixpath.normpath("xl/" + t)
    return res


def save_web(im, dest, maxside=800):
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA"); bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
    im = im.convert("RGB")
    if max(im.size) > maxside:
        im.thumbnail((maxside, maxside), Image.LANCZOS)
    im.save(dest, "JPEG", quality=85, optimize=True, progressive=True)
    if dest.parent.name != "thumbs":                      # small copy for the catalogue pages
        tdir = dest.parent / "thumbs"; tdir.mkdir(exist_ok=True)
        small = im.copy(); small.thumbnail((360, 360), Image.LANCZOS)
        small.save(tdir / (dest.stem + ".jpg"), "JPEG", quality=80, optimize=True, progressive=True)


# ---------------------------------------------------------------- sheet parsing
def header_map(ws, r):
    """Header row -> {'item':col,'brand':col,'code':col,'image':col,'extra':[(col,label)]} or None."""
    cells = {c: (str(ws.cell(r, c).value).strip() if ws.cell(r, c).value is not None else "") for c in range(1, ws.max_column + 1)}
    if cells.get(1, "").upper().rstrip(".") not in ("NO", "#", "NO.", "م"):
        return None
    m = {"extra": []}
    for c, t in cells.items():
        k = t.lower()
        if c == 1 or not k:
            continue
        if k in ("description", "name", "item", "product", "product name", "الوصف", "الصنف") and "item" not in m:
            m["item"] = c
        elif k in ("brand", "make", "البراند", "الماركة"):
            m["brand"] = c
        elif k in ("code", "sku", "model", "ref", "item code", "الكود"):
            m["code"] = c
        elif k in ("image", "images", "picture", "photo", "الصورة", "الصور"):
            m["image"] = c
        else:
            m["extra"].append((c, t))
    return m if "item" in m else None


def convert_file(path, cat_en, cat_ar, prod_dir, logo_dir, report):
    rows, stem = [], path.stem
    wb = load_workbook(path)
    zf = zipfile.ZipFile(path)
    paths = sheet_paths(zf)
    saved = {}                                                   # image hash -> web file name
    for ws in wb.worksheets:
        merged = {}
        for mr in ws.merged_cells.ranges:
            v = ws.cell(mr.min_row, mr.min_col).value
            for rr in range(mr.min_row, mr.max_row + 1):
                for cc in range(mr.min_col, mr.max_col + 1):
                    merged[(rr, cc)] = v

        def val(r, c):
            v = ws.cell(r, c).value
            if v is None:
                v = merged.get((r, c))
            return v.strip() if isinstance(v, str) else v

        heads = [r for r in range(1, ws.max_row + 1) if header_map(ws, r)]
        hmaps = {r: header_map(ws, r) for r in heads}
        headerless = False
        if not heads:                                            # no header row: A=number, B=name, C=brand, D=picture
            start = next((r for r in range(1, ws.max_row + 1)
                          if isinstance(val(r, 1), (int, float)) and isinstance(val(r, 2), str) and val(r, 2)), None)
            if start:
                heads, headerless = [start - 1], True
                icols = [im["c1"] + 1 for im in sheet_images(zf, paths[ws.title])] if ws.title in paths else []
                icol = max(set(icols), key=icols.count) if icols else 4
                hmaps[start - 1] = {"item": 2, "brand": 3, "image": icol, "extra": []}
        if not heads:
            report.append(f"[{path.name}] sheet '{ws.title}': no header row (NO | DESCRIPTION ...) found - skipped")
            continue
        imgs = sheet_images(zf, paths[ws.title]) if ws.title in paths else []
        first_title = val(heads[0] - 1, 1) if heads[0] > 1 and not headerless else None
        sheet_brand = STRIP_TITLE.sub("", first_title).strip() if isinstance(first_title, str) and first_title else ""
        used_imgs = set()
        for bi, head in enumerate(heads):
            hm = hmaps[head]
            title = None
            if bi > 0:                                           # title row right above this header = series
                t = val(head - 1, 1)
                if isinstance(t, str) and t and head - 1 > heads[bi - 1]:
                    title = t
            last = ws.max_row
            if bi + 1 < len(heads):                              # block ends before the next header (and its title row)
                nxt = heads[bi + 1]
                tn = val(nxt - 1, 1)
                last = nxt - 2 if (isinstance(tn, str) and tn and nxt - 1 > head) else nxt - 1
            for r in range(head + 1, last + 1):
                item = val(r, hm["item"])
                if not item or not isinstance(item, str):
                    continue
                item = re.sub(r"\s+", " ", item).strip()
                notes = []
                brand_raw, code = val(r, hm["brand"]) if "brand" in hm else None, val(r, hm["code"]) if "code" in hm else None
                if title:
                    series, _, ref = title.partition("\n"); series, ref = series.strip(), ref.strip()
                else:
                    series, ref = (str(code) if code not in (None, "") and not isinstance(code, (int, float)) else ""), ""
                if brand_raw:
                    brand, _, origin = [p.strip() for p in str(brand_raw).partition(" - ")]
                    if brand.lower() in GENERIC_ORIGIN:          # "Imported", "Local", "Italy" are origins, not brands
                        brand, origin = "", (origin or brand)
                else:
                    brand, origin = sheet_brand, ""
                    if not brand and not origin and False:
                        pass
                    if brand:
                        notes.append(f"Brand taken from the sheet title '{first_title}'")
                    elif not origin:
                        notes.append("NO BRAND found - fill it in")
                if isinstance(code, (int, float)):
                    sku = str(int(code))
                else:
                    sku = re.sub(r"[^A-Z0-9]+", "-", f"{series} {item}".upper()).strip("-")
                    notes.append("SKU generated: no per-item code in your sheet")
                    if not series:
                        sku = f"{slug(stem)}-{sku}".upper()
                # picture covering this row, inside the Images column
                image_name = ""
                icol = hm.get("image")
                if icol:
                    cand = [(i, im) for i, im in enumerate(imgs)
                            if im["r1"] + 1 <= r <= im["r2"] + 1 and im["c1"] + 1 <= icol <= im["c2"] + 1]
                    if not cand:                                 # picture anchored to the merged cell's first row
                        for mr in ws.merged_cells.ranges:
                            if mr.min_col <= icol <= mr.max_col and mr.min_row <= r <= mr.max_row:
                                cand = [(i, im) for i, im in enumerate(imgs)
                                        if mr.min_row <= im["r1"] + 1 <= mr.max_row and im["c1"] + 1 <= icol <= im["c2"] + 1]
                    if cand:
                        i, im = cand[0]; used_imgs.add(i)
                        h = hashlib.md5(im["data"]).hexdigest()[:10]
                        if h not in saved:
                            pic = load_media(im["data"], im["ext"])
                            if pic is None:
                                report.append(f"[{path.name}] row {r}: picture could not be read ({im['ext']})")
                                saved[h] = ""
                            else:
                                fname = f"{slug(stem)}-{slug(series or ('r' + str(r)))}-{h[:4]}.jpg"
                                save_web(pic, prod_dir / fname)
                                saved[h] = fname
                        image_name = saved[h]
                if not image_name:
                    notes.append("no picture")
                extras = [("Series", "السلسلة", series, series)] if series else []
                if origin:
                    extras.append(("Origin", "بلد المنشأ", origin.title() if origin.islower() else origin, COUNTRY_AR.get(origin.title(), {"Imported": "مستورد", "Local": "محلي"}.get(origin.title(), origin))))
                if ref:
                    extras.append(("Series Ref", "رقم السلسلة", ref, ref))
                for c, label in hm["extra"]:
                    v = val(r, c)
                    if v not in (None, ""):
                        extras.append((label, label, str(v), str(v)))
                if len(extras) > 6:
                    notes.append(f"{len(extras) - 6} spec(s) dropped (max 6)"); extras = extras[:6]
                item_ar = AR.get(item.lower())
                if not item_ar:
                    notes.append("Arabic name missing - copy of English used")
                name_en = f"{item} - {series}" if series else item
                name_ar = f"{item_ar or item} - {series}" if series else (item_ar or item)
                row = {c: "" for c in COLUMNS}
                row.update(
                    sku=sku, category_en=cat_en, category_ar=cat_ar, name_en=name_en, name_ar=name_ar, brand=brand,
                    description_en=f"{item}{' from the ' + series + ' series' if series else ''}{' by ' + brand if brand else ''}.",
                    description_ar=((f"{item_ar} " if item_ar else "") + (f"من سلسلة {series} " if series and item_ar else "") + (f"من {brand}." if brand and item_ar else "")).strip(),
                    image=image_name, active="yes")
                for n, (le, la, ve, va) in enumerate(extras, start=1):
                    row.update({f"spec{n}_label_en": le, f"spec{n}_label_ar": la, f"spec{n}_value_en": ve, f"spec{n}_value_ar": va})
                row["review_note"] = "; ".join(notes)
                row["_src"] = f"{path.name}!{ws.title}:{r}"
                rows.append(row)
        # pictures outside the Images column = logos
        for i, im in enumerate(imgs):
            if i not in used_imgs:
                pic = load_media(im["data"], im["ext"])
                if pic is not None:
                    dest = logo_dir / f"{slug(stem)}-{i}-{hashlib.md5(im['data']).hexdigest()[:4]}.png"
                    pic.convert("RGBA").save(dest)
    zf.close(); wb.close()
    return rows


def convert_many(items, prod_dir, logo_dir):
    """items = [(xlsx_path, category_en, category_ar)] -> (rows, report). Rows have unique SKUs."""
    prod_dir, logo_dir = Path(prod_dir), Path(logo_dir)
    prod_dir.mkdir(parents=True, exist_ok=True); logo_dir.mkdir(parents=True, exist_ok=True)
    report, allrows = [], []
    for path, en, ar in items:
        path = Path(path)
        allrows += convert_file(path, en, ar, prod_dir, logo_dir, report)
    seen = {}                                                    # the site stores code = slug(sku)[:60], so compare that
    key = lambda x: slug(x)[:60]
    for r in allrows:
        base = r["sku"][:50].rstrip("-")                         # leave room for a -2 / -3 suffix
        r["sku"] = base
        if key(base) in seen:
            pre = slug(Path(r["_src"].split("!")[0]).stem).upper()
            cand, n = f"{pre}-{base}"[:50].rstrip("-"), 1
            while key(cand) in seen:
                n += 1
                cand = f"{pre}-{base}"[:50].rstrip("-") + f"-{n}"
            r["sku"] = cand
            r["review_note"] = (r["review_note"] + "; " if r["review_note"] else "") + f"SKU '{base}' already used - renamed"
        seen[key(r["sku"])] = 1
    return allrows, report


def write_rows(allrows, out_path):
    cols = COLUMNS + ["review_note", "_src"]
    out = Workbook(); sh = out.active; sh.title = "products"; sh.append(cols)
    for r in allrows:
        sh.append([r.get(c, "") for c in cols])
    for c in sh[1]:
        c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="1E293B")
    sh.freeze_panes = "B2"
    for i, c in enumerate(cols, start=1):
        sh.column_dimensions[get_column_letter(i)].width = {"sku": 26, "name_en": 34, "name_ar": 34, "description_en": 48, "description_ar": 44, "review_note": 60, "_src": 30}.get(c, 14)
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    out.save(out_path)
