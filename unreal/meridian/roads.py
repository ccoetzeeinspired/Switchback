"""Build a local road layer from an OSM .osm.pbf extract or API map.json.
Map data © OpenStreetMap contributors, ODbL. Keep source attribution with derivatives.
"""
from collections import Counter
import sys,struct,math,json,re
from pathlib import Path
from imagery import ROOT,key
sys.path.insert(0,str(ROOT/'out/map52/deps'))

CLASSES={'motorway':5,'trunk':5,'primary':4,'secondary':3,'tertiary':2,
 'residential':1,'living_street':1,'unclassified':1,'service':1,'cycleway':6,'track':6}
POINTS={'crossing':10,'traffic_signals':11,'bus_stop':12,'street_lamp':14,'stop':15}

def point(tags):
    return 13 if tags.get('natural')=='tree' else POINTS.get(tags.get('highway'))
def stream(src):
    if src.suffix=='.json':
        nodes={}
        for x in json.loads(src.read_bytes())['elements']:
            if x['type']=='node':
                p=(x['lon'],x['lat'])
                nodes[x['id']]=p
                if t:=point(x.get('tags',{})):yield t,{},[p]
            if x['type']=='way' and ('highway' in x.get('tags',{}) or 'building' in x.get('tags',{})):
                if 'geometry' in x:yield 0,x['tags'],[(p['lon'],p['lat']) for p in x['geometry'] if p]
                elif all(i in nodes for i in x['nodes']):yield 0,x['tags'],[nodes[i] for i in x['nodes']]
    else:
        import osmium
        for o in osmium.FileProcessor(str(src)).with_locations().with_filter(osmium.filter.KeyFilter('highway','building','natural')):
            if o.is_node():
                if t:=point(o.tags):yield t,{},[(o.lon,o.lat)]
            elif o.is_way() and ('highway' in o.tags or 'building' in o.tags):
                if all(n.location.valid() for n in o.nodes):yield 0,dict(o.tags),[(n.lon,n.lat) for n in o.nodes]

def number(v,limit):
    return min(limit,int(v)) if re.fullmatch(r'[0-9]{1,3}',v) else 0
def write(src,pack=None,features=None):
    west,south,east,north=pack['bounds'] if pack else (18.25,-34.39,18.635,-33.83)
    mx=111320*math.cos(math.radians((south+north)/2))
    def project(lon,lat):return (lon-west)*mx,(north-lat)*111120
    width,height=project(east,south)
    target=ROOT/'out/Meridian/Saved'/((key(pack) if pack else 'cape')+'.ways')
    target.parent.mkdir(exist_ok=True,parents=True)
    counts=Counter()
    with target.with_suffix('.part').open('wb') as out,target.with_suffix('.blocks.part').open('wb') as blocks:
        for kind,t,pts in (features if features is not None else stream(src)):
            typ=kind or CLASSES.get(t.get('highway','').removesuffix('_link'))
            if not pts or t.get('tunnel')=='yes':continue
            a=project(*pts[0])
            if pack and not kind and -100<=a[0]<=width+100 and -100<=a[1]<=height+100:
                roof=t.get('building') not in (None,'roof','no','construction') and pts[0]==pts[-1]
                if (roof and 4<=len(pts)<=257) or (not roof and typ and len(pts)<=1024 and t.get('bridge')!='yes'):
                    pts2=pts[:-1] if roof else pts
                    if len(pts2)>=2:
                        if roof:
                            size=number(t.get('height',''),180) or number(t.get('building:levels',''),50)*3.2 or 5
                        else:size=number(t.get('width',''),18) or [0,5,7,8,9,11,4][typ]
                        blocks.write(struct.pack('<IIf',1 if roof else 2,len(pts2),max(2.5,size)))
                        blocks.write(b''.join(struct.pack('<ff',*project(*p)) for p in pts2))
                        if blocks.tell()>32000000:raise ValueError('Use a smaller town extract')
            if not typ:continue
            flags=(t.get('lit')=='yes')+2*(t.get('bridge')=='yes')+4*(t.get('oneway') in ('yes','1'))+8*(t.get('surface') in ('gravel','unpaved','dirt','fine_gravel','ground','compacted'))
            lanes=number(t.get('lanes',''),10)
            speed=number(t.get('maxspeed',''),150)
            a=project(*pts[0])
            for p in (pts if kind else pts[1:]):
                b=project(*p)
                if -100<=a[0]<=width+100 and -100<=a[1]<=height+100 and (kind or 0.3<math.dist(a,b)<5000):
                    out.write(struct.pack('<4B4f',typ,flags,lanes,speed,*a,*b))
                    counts[typ]+=1
                    if out.tell()>24000000:raise ValueError('Use a smaller regional extract')
                a=b
    target.with_suffix('.part').replace(target)
    if pack:target.with_suffix('.blocks.part').replace(target.with_suffix('.blocks'))
    else:target.with_suffix('.blocks.part').unlink()
    return counts
if __name__=='__main__':
    print(write(Path(sys.argv[1]),json.loads(Path(sys.argv[2]).read_text(encoding='utf-8-sig')) if len(sys.argv)>2 else None))
