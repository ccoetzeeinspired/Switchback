"""One optional, bounded Overpass query per small PC region. No GPS trace is sent."""
from urllib.request import Request,urlopen
from urllib.parse import urlencode
from pathlib import Path
from tempfile import TemporaryDirectory
import json
from roads import write,ROOT,key

def get_map(bounds,target):
    south,west,north,east=bounds
    if not (-80<=south<north<=80 and -180<=west<east<=180 and
            (north-south)*(east-west)<=.03 and max(north-south,east-west)<=.35):
        raise ValueError('Use a smaller area or a local PBF')
    box='('+','.join(f'{v:.5f}' for v in bounds)+')'
    query=f'[out:json][timeout:38];(way["highway"]{box};way["building"]{box};node["highway"]{box};node["natural"="tree"]{box};);out geom;'
    address='https://overpass-api.de/api/interpreter?'+urlencode({'data':query})
    req=Request(address,headers={'User-Agent':'Switchback-Local-Terrain/10.0 (+https://github.com/ccoetzeeinspired/Switchback)'})
    with urlopen(req,timeout=56) as r:
        raw=r.read(16000001)
    if len(raw)>16000000:raise ValueError('Map too large')
    result=json.loads(raw)
    if result.get('remark') or not result.get('elements'):raise ValueError('No complete map available')
    target.parent.mkdir(exist_ok=True,parents=True)
    target.write_bytes(raw)

def regional(pack):
    stem=ROOT/'out/Meridian/Saved'/key(pack)
    if stem.with_suffix('.ways').is_file() and stem.with_suffix('.ways').stat().st_size:return
    w,s,e,n=pack['bounds']
    with TemporaryDirectory(dir=ROOT/'out/Meridian') as d:
        file=Path(d)/'streets.json'
        get_map((s,w,n,e),file)
        write(file,pack)
    if not stem.with_suffix('.ways').stat().st_size:raise ValueError('No roads')
