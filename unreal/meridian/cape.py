"""Compile the peninsula from a Geofabrik South Africa PBF. No online route upload.
Uses the full local Cape GPX in track.bin, prepared by sweep.cjs.
"""
import sys, struct, math, re, os
from pathlib import Path
from roads import write,point,ROOT
import osmium
from collections import Counter
out=ROOT/'out/Meridian/Saved'
widths=dict(motorway=12,trunk=11,primary=9,secondary=8,tertiary=7,residential=6,
            service=4,unclassified=6,living_street=5)
def metres(t):
    return float(t) if re.fullmatch(r'\d+(?:\.\d+)?',t or '') else 0

def compile_map(source):
    raw=(out/'track.bin').read_bytes()
    length,n,kind=struct.unpack_from('<fII',raw)
    if kind!=2 or length<108000 or len(raw)!=12*n+12:raise ValueError('Select full Cape GPX first')
    cells=set()
    for z,x,y in struct.iter_unpack('<fff',raw[12:]):
        for i in range(-5,6):
            for j in range(-5,6):cells.add((int(x//100)+i,int(y//100)+j))
    mx=111320*math.cos(math.radians(34.11))
    def xy(p):return ((p.lon-18.25)*mx,(-33.83-p.lat)*111120)
    def near(p):
        x,y=xy(p)
        return (int(x//100),int(y//100)) in cells
    def within(p):
        return 18.30<p.lon<18.56 and -34.31<p.lat< -33.86
    counts=Counter()
    def features(f):
        reader=osmium.FileProcessor(str(source)).with_locations().with_filter(
            osmium.filter.KeyFilter('highway','building','natural'))
        for o in reader:
            if o.is_node():
                if within(o) and (k:=point(o.tags)):yield k,{},[(o.lon,o.lat)]
                continue
            if not o.is_way() or len(o.nodes)<2:continue
            p=o.nodes[0]
            if not p.location.valid() or not within(p):continue
            tags=dict(o.tags)
            road=tags.get('highway','').removesuffix('_link')
            if road:yield 0,tags,[(a.lon,a.lat) for a in o.nodes if a.location.valid()]
            if tags.get('building') not in (None,'no','roof','construction') and o.is_closed() and near(p):
                kind=1
                default=12 if tags['building'] in ('apartments','office','commercial','hotel') else 5
                dim=min(180,max(2.5,metres(tags.get('height')) or 3.2*metres(tags.get('building:levels')) or default))
                pts=[xy(a) for a in o.nodes if a.location.valid()][:-1]
                if not 3<=len(pts)<=256:continue
            elif road in widths and not ('tunnel' in tags or 'bridge' in tags) and any(near(a) for a in o.nodes if a.location.valid()):
                kind=2
                dim=min(18,max(3,metres(tags.get('width')) or widths[road]))
                pts=[xy(a) for a in o.nodes if a.location.valid()]
                if not 2<=len(pts)<=1024:continue
            else:continue
            counts[kind]+=1
            f.write(struct.pack('<IIf',kind,len(pts),dim))
            f.write(b''.join(struct.pack('<ff',*v) for v in pts))
    tmp=out/'blocks.part'
    with tmp.open('wb') as f:print(write(None,features=features(f)))
    if not counts[1] or not counts[2]:raise ValueError('No urban data, check the regional extract')
    # Atomic replacement breaks the initial read-only hardlink to the Apex base.
    os.replace(tmp,out/'streets.bin')
    print('Buildings and side roads',counts[1],counts[2])
if __name__=='__main__':compile_map(Path(sys.argv[1]))
