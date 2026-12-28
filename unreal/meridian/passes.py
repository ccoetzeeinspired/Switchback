"""Build two optional local climb examples, plus the same PC layers as imported GPX.
Generate the road geometry from a connected OSM way graph, never draw a straight connector.
"""
import sys,math,json,heapq,os
from pathlib import Path
from xml.etree import ElementTree as et
from imagery import ROOT,paint,np,rasterio
from elevation import relief
from roads import write
sys.path.insert(0,str(ROOT/'src'))
from atlas import compile_pack

HERE=ROOT/'out/Meridian'
CLIMBS={
 'stelvio':('Passo dello Stelvio','Italy','SS38',(10.510977,46.552703),(10.452781,46.528787),(46.521,10.442,46.563,10.525)),
 'tourmalet':('Col du Tourmalet','France','D 918',(.227119,42.984457),(.14512,42.908023),(42.897,.133,42.993,.249)),
}

def follow(elements,ref,start,end):
    graph,points={},{}
    scale=111320*math.cos(math.radians(start[1]))
    def distance(a,b):return math.hypot((a[0]-b[0])*scale,(a[1]-b[1])*111120)
    for way in elements:
        if way['type']!='way' or way['tags'].get('ref')!=ref or not way['tags'].get('highway'):continue
        ids=way['nodes']
        for k,p in zip(ids,way['geometry']):points[k]=(p['lon'],p['lat'])
        for a,b in zip(ids,ids[1:]):
            graph.setdefault(a,set()).add(b)
            graph.setdefault(b,set()).add(a)
    def nearest(p):
        idx=min(points,key=lambda k:distance(points[k],p))
        if distance(points[idx],p)>100:raise ValueError('Missing endpoint for '+ref)
        return idx
    a,z=nearest(start),nearest(end)
    best={a:0};previous={};todo=[(0,a)]
    while todo:
        d,v=heapq.heappop(todo)
        if v==z:break
        if d>best[v]:continue
        for u in graph[v]:
            cost=d+distance(points[u],points[v])
            if cost<best.get(u,math.inf):
                best[u]=cost
                previous[u]=v
                heapq.heappush(todo,(cost,u))
    if z not in previous:raise ValueError('Disconnected road '+ref)
    p=[z]
    while p[-1]!=a:p.append(previous[p[-1]])
    return np.array([points[k] for k in p[::-1]])

def road(xy,name,tile):
    scale=[111320*np.cos(np.deg2rad(xy[:,1].mean())),111120]
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(xy,axis=0)*scale,axis=1))]
    s=np.linspace(0,d[-1],int(d[-1]/5)+1)
    x,y=[np.interp(s,d,v) for v in xy.T]
    with rasterio.open(tile) as f:
        z=np.array([p[0] for p in f.sample(zip(x,y))])
    if not np.isfinite(z).all() or z.min()<0 or z.max()>5500:raise ValueError('Check elevation source')
    # GLO-30 is a surface model, trees and rocky banks add spikes.
    # Smooth over 300 m along the road, then limit residual grade artifacts
    # while retaining the two endpoints of the filtered series.
    k=np.hanning(61)
    z=np.convolve(np.pad(z,30,mode='reflect'),k/k.sum(),mode='valid')
    g=np.diff(z)/np.diff(s)
    lo,hi=-.3,.3
    for _ in range(32):
        delta=(hi+lo)/2
        if np.clip(g+delta,-.15,.15).mean()<g.mean():lo=delta
        else:hi=delta
    z=np.r_[z[0],z[0]+np.cumsum(np.clip(g+delta,-.15,.15)*np.diff(s))]
    xml=et.Element('gpx',version='1.1',creator='Switchback',xmlns='http://www.topografix.com/GPX/1/1')
    t=et.SubElement(xml,'trk')
    et.SubElement(t,'name').text=name
    et.SubElement(t,'desc').text='OpenStreetMap contributors, ODbL. Filtered Copernicus DEM surface estimate. Simulation only.'
    seg=et.SubElement(t,'trkseg')
    for lon,lat,h in zip(x,y,z):
        et.SubElement(et.SubElement(seg,'trkpt',lat=f'{lat:.7f}',lon=f'{lon:.7f}'),'ele').text=f'{h:.2f}'
    lat,lon=np.radians(np.round(y,7)),np.radians(np.round(x,7))
    hav=np.sin(np.diff(lat)/2)**2+np.cos(lat[:-1])*np.cos(lat[1:])*np.sin(np.diff(lon)/2)**2
    length=12742000*np.arcsin(np.sqrt(hav)).sum()
    return dict(xml=et.tostring(xml,encoding='unicode'),metres=round(length),low=round(z[0]),high=round(z[-1]))

def build(slug):
    name,country,ref,start,end,bounds=CLIMBS[slug]
    file=HERE/(slug+'-osm.json')
    if not file.exists():
        from download import get_map
        get_map(bounds,file)
    xy=follow(json.loads(file.read_bytes())['elements'],ref,start,end)
    x,y=xy.T
    extent=(x.min()-.024,y.min()-.014,x.max()+.024,y.max()+.014)
    pack=compile_pack(extent,ROOT/'out/atlas',name)
    tiles=list((ROOT/'out/atlas').glob(f'Copernicus_DSM_COG_10_N{int(y[0])}_00_E{int(x[0]):03}_00_DEM.tif'))
    info=road(xy,name,tiles[0])
    data=dict(name=name,country=country,id=slug,pack=pack,**info)
    print(name,info['metres'],info['low'],info['high'])
    print(relief(pack,HERE/'Saved'));print(paint(pack,HERE/'Saved'))
    print(write(file,pack))
    (HERE/(slug+'.json')).write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
if __name__=='__main__':
    for slug in sys.argv[1:] or list(CLIMBS):build(slug)
