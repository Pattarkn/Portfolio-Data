# =====================================================================
# Make the groundwater wells file small enough for GitHub (< 25 MB)
#
#   TH_underground_water_well.geojson  (big)  →  wells_compact.json  (small)
#
# How: a compact table instead of GeoJSON. Column names are written once (not on every well),
# repeated words (province, district, type…) are stored once in a list and referred to by number,
# coordinates are rounded to 5 decimals (~1 m), quote marks and empty values are removed.
# main.js turns it back into normal map points, so the map looks and works the same.
#
# Run in VS Code (same folder as the GeoJSON):   python shrink_wells.py
# or in Google Colab: upload the GeoJSON + this file, then run:  !python shrink_wells.py
# The original file is not changed.
# =====================================================================
import json, os, re

SRC = "TH_underground_water_well.geojson"
OUT = "wells_compact.json"

# Columns the map uses (popup, label, filters), in this order. Everything else is dropped.
FIELDS = ["หมายเลขบ่อ", "ตำบล", "อำเภอ", "จังหวัด", "ประเภทบ่อ",
          "สถานะบ่อน้ำ", "สภาพน้ำ", "ความลึกเจาะ", "ความลึกพัฒนา", "ปริมาณน้ำ"]
NUMBERS = {"ความลึกเจาะ", "ความลึกพัฒนา", "ปริมาณน้ำ"}           # stored as numbers
LOOKUP  = {"ตำบล", "อำเภอ", "จังหวัด", "ประเภทบ่อ", "สถานะบ่อน้ำ", "สภาพน้ำ"}   # repeated words → number

QUOTES = re.compile(r"^['‘’`\"“”\s]+|['‘’`\"“”\s]+$")

def clean(v, numeric):
    if v is None:
        return None
    if isinstance(v, str):
        v = QUOTES.sub("", v)
        if v == "":
            return None
        if not numeric:
            return v                          # well IDs stay text, e.g. "0012"
        try:
            v = float(v)
        except ValueError:
            return v
    if isinstance(v, float):
        return int(v) if v.is_integer() else round(v, 2)
    return v

with open(SRC, encoding="utf-8-sig") as f:
    data = json.load(f)

lists = {k: [] for k in FIELDS if k in LOOKUP}   # e.g. lists["จังหวัด"] = ["เชียงใหม่", "ลำพูน", …]
index = {k: {} for k in lists}
rows, skipped = [], 0

for ft in data["features"]:
    g = ft.get("geometry")
    if not g or g.get("type") != "Point" or not g.get("coordinates"):
        skipped += 1
        continue
    x, y = g["coordinates"][:2]
    row = [round(x, 5), round(y, 5)]
    props = ft.get("properties") or {}
    for k in FIELDS:
        v = clean(props.get(k), k in NUMBERS)
        if k in lists and v is not None:
            if v not in index[k]:
                index[k][v] = len(lists[k])
                lists[k].append(v)
            v = index[k][v]
        row.append(v)
    while len(row) > 2 and row[-1] is None:   # drop empty values at the end of the row
        row.pop()
    rows.append(row)

found = {k for f in data["features"] for k in (f.get("properties") or {})}
missing = [k for k in FIELDS if k not in found]
if missing:
    print("⚠️ Not found in the file (check the column names):", missing)

out = {"format": "wells-compact-1", "fields": FIELDS, "lookup": lists, "rows": rows}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

mb = lambda p: os.path.getsize(p) / 1e6
print(f"Wells: {len(rows):,}   (skipped without a point: {skipped})")
print(f"Before: {mb(SRC):.1f} MB  →  After: {mb(OUT):.1f} MB")
print("✔ Small enough for GitHub (upload wells_compact.json)" if mb(OUT) < 25
      else "✖ Still over 25 MB, send Claude the numbers above")
