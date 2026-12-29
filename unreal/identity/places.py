"""Optional per-feature attributes for a Switchback .blocks or streets.bin."""
from pathlib import Path
from collections import Counter
import math
import struct
import sys
import zlib

def codes(*groups):
    return {s: i for i, group in enumerate(groups, 1) for s in group.split()}

USE = codes('house residential detached semidetached_house bungalow terrace villa farm cabin',
            'apartments hotel dormitory', 'retail commercial office supermarket kiosk',
            'warehouse industrial shed garage garages hangar farm_auxiliary barn carport',
            'civic government hospital school university public college train_station church chapel')
ROOF = codes('flat', 'gabled gambrel saltbox half-hipped', 'hipped pyramidal mansard', 'skillion')
COVER = codes('roof_tiles tiles tile clay red terracotta orange brown red-brown',
              'metal tin zinc copper steel corrugated_iron metal_sheet silver grey gray',
              'slate black darkgrey dark_gray charcoal', 'thatch grass reed')
SKIN = codes('brick bricks red_brick', 'stone sandstone limestone', 'glass mirror',
             'timber wood wood_panels', 'plaster stucco rendered painted concrete')

def classify(t):
    use = USE.get(t.get('building')) or (3 if t.get('shop') or t.get('office') else 0)
    roof = ROOF.get(t.get('roof:shape'), 0)
    cover = COVER.get(t.get('roof:material')) or COVER.get(t.get('roof:colour'), 0)
    skin = SKIN.get(t.get('building:material'), 0)
    return bytes((use, roof, cover, skin))

def save_attributes(target, data):
    raw = target.read_bytes()
    if len(data) % 4 or len(raw) > 32000000:
        raise ValueError('Invalid map')
    dest = Path(str(target)+'.places')
    temp = dest.with_suffix('.places.part')
    temp.write_bytes(struct.pack('<4sII', b'SBP1', zlib.crc32(raw), zlib.crc32(data)) + data)
    temp.replace(dest)

def footprints(raw):
    # Match the entire ring, allowing rotated starts and reversed direction.
    index, offset, count = {}, 0, 0
    while offset < len(raw):
        kind, n, h = struct.unpack_from('<IIf', raw, offset)
        offset += 12
        if kind not in (1, 2) or not 2 <= n <= 1024 or offset+8*n > len(raw) or not 0 < h <= 180:
            raise ValueError('Invalid map feature')
        if kind == 1:
            coords = struct.iter_unpack('<ff', raw[offset:offset+8*n])
            key = tuple(sorted((round(x*10), round(y*10)) for x,y in coords))
            index[key] = count if key not in index else None
        count += 1
        offset += 8*n
    return index, count

def enrich(target, source, bounds=(18.25,-34.39,18.635,-33.83)):
    import osmium
    west, south, east, north = bounds
    scale = 111320 * math.cos(math.radians((south+north)/2))
    index, count = footprints(target.read_bytes())
    data = bytearray(count*4)
    stats = Counter()
    for w in osmium.FileProcessor(str(source)).with_locations().with_filter(osmium.filter.KeyFilter('building')):
        if not w.is_way() or not 4 <= len(w.nodes) <= 1025 or not w.is_closed():
            continue
        tags = classify(w.tags)
        if not any(tags) or not all(p.location.valid() for p in w.nodes):
            continue
        pts = [(round((p.lon-west)*scale*10),round((north-p.lat)*1111200)) for p in w.nodes]
        i = index.get(tuple(sorted(pts[:-1])))
        if i is None:
            continue
        data[4*i:4*i+4] = tags
        stats['matched'] += 1
        stats.update(k for k, v in zip(('use','shape','cover','wall'),tags) if v)
    save_attributes(target, data)
    print('Identity', count, 'features', dict(stats))

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2] / 'out'
    sys.path.insert(0, str(root/'map52/deps'))
    if len(sys.argv) == 1:
        enrich(root/'Identity/Saved/streets.bin', root/'map52/cape-city.osm.pbf')
    elif len(sys.argv) == 7:
        enrich(Path(sys.argv[1]),Path(sys.argv[2]),list(map(float,sys.argv[3:])))
    else:
        raise SystemExit('Usage: places.py [pack.blocks map.osm.pbf west south east north]')
