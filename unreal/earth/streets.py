"""Compile local OpenStreetMap data from BBBike. © OpenStreetMap contributors, ODbL.
https://www.openstreetmap.org/copyright
Install Python osmium, then run from the project root after creating Atlas line.js.
"""
import json
import math
import re
import struct
import sys
import urllib.request
from pathlib import Path

out = Path("out/map52")
out.mkdir(exist_ok=True, parents=True)
sys.path.insert(0, str(out / "deps"))
import osmium

source = out / "cape-city.osm.pbf"
if not source.exists() or not source.stat().st_size:
    temp = out / "cape-city.partial"
    urllib.request.urlretrieve("https://download.bbbike.org/osm/bbbike/CapeTown/CapeTown.osm.pbf", temp)
    temp.replace(source)

def xy(lat, lon):
    return ((lon - 18.25)*111320*math.cos(math.radians(34.11)), (-33.83-lat)*111120)

route = json.loads(Path("out/atlas-review/line.js").read_text().split("=", 1)[1])
cells = set()
for lat, lon, _ in route["pts"]:
    x, y = xy(lat, lon)
    for i in range(-4, 5):
        for j in range(-4, 5):
            cells.add((int(x/100)+i, int(y/100)+j))

widths = dict(motorway=12,trunk=11,primary=9,secondary=8,tertiary=7,
              residential=6,service=4,unclassified=6,living_street=5)

def metres(text):
    m = re.fullmatch(r"([0-9]+(?:[.][0-9]+)?) *m?", text or "")
    return float(m[1]) if m else 0

counts = [0, 0, 0]
with (out/"streets.tmp").open("wb") as f:
    for way in osmium.FileProcessor(str(source)).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)):
        tags=way.tags
        road=tags.get("highway", "").removesuffix("_link")
        if tags.get("building") and way.is_closed() and tags.get("building") not in ("no","roof","construction"):
            kind=1
        elif road in widths and "tunnel" not in tags and "bridge" not in tags:
            kind=2
        else:
            continue
        if len(way.nodes)<2 or not way.nodes[0].location.valid():
            continue
        x,y=xy(way.nodes[0].lat,way.nodes[0].lon)
        if kind==1 and (int(x/100),int(y/100)) not in cells:
            continue
        pts=[xy(p.lat,p.lon) for p in way.nodes if p.location.valid()]
        if kind==1:
            pts=pts[:-1]
            if len(pts)<3 or len(pts)>256:
                continue
            default=12 if tags.get("building") in ("apartments","office","commercial","hotel") else 5
            dim=min(180,max(2.5,metres(tags.get("height")) or 3.2*metres(tags.get("building:levels")) or default))
        else:
            if not 2<=len(pts)<=1024 or not any((int(x/100),int(y/100)) in cells for x,y in pts):
                continue
            dim=min(18,max(3,metres(tags.get("width")) or widths[road]))
        counts[kind]+=1
        f.write(struct.pack("<IIf",kind,len(pts),dim))
        f.write(b"".join(struct.pack("<ff",*p) for p in pts))
if not all(counts[1:]):
    raise ValueError("Empty map")
(out/"streets.tmp").replace(out/"streets.bin")
print("Buildings, roads:", counts[1:])
