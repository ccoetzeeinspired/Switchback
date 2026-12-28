"""Independent plan-view audit of the actual 2 m road chords and mapped walls."""
from pathlib import Path
import numpy as np, shapely as sh, struct, sys
def center(d,points,length):
    k=np.asarray(d)*(len(points)-1)/length
    i=np.clip(np.floor(k).astype(int),0,len(points)-2)
    u=(k-i)[...,None]
    a,b,c,e=points[np.maximum(0,i-1)],points[i],points[i+1],points[np.minimum(len(points)-1,i+2)]
    return np.where((u<0)|(u>1), b+(c-b)*u,
        b+(c-b)*(3-2*u)*u*u+.5*u*(1-u)*((c-a)*(1-u)-(e-b)*u))

def audit(track,streets,log=None,legacy_fixture=True):
    raw=Path(track).read_bytes()
    length,n,kind=struct.unpack_from('<fII',raw)
    assert kind==2 and n>=2
    points=np.frombuffer(raw,'<f4',n*3,12).reshape(n,3)[:,1:].astype(float)
    d=np.arange(0,int(length)+2,2)
    path=center(d,points,length)
    lines=sh.linestrings(np.stack((path[:-1],path[1:]),axis=1))
    tree=sh.STRtree(lines)
    raw=Path(streets).read_bytes()
    offset=0;ids=[];edges=[];owner=[];means=[];corners=[]
    index=0
    while offset<len(raw):
        kind,n,h=struct.unpack_from('<IIf',raw,offset)
        xy=np.frombuffer(raw,'<f4',2*n,offset+12).reshape(n,2).astype(float)
        offset+=12+n*8
        if kind!=2:
            ids.append(index);means.append(xy.mean(axis=0));corners.extend(xy)
            owner.extend([len(ids)-1]*n)
            edges.extend(np.stack((xy,np.roll(xy,-1,axis=0)),axis=1))
        index+=1
    ids=np.array(ids);owner=np.array(owner)
    edge=sh.linestrings(edges)
    a,b=tree.query(edge,predicate='dwithin',distance=7.0)
    dist=sh.distance(edge[a],lines[b])
    print(round(length/1000,3),'km;',len(lines),'road segments;',len(ids),'buildings;',len(edges),'walls')
    # Approximate the old point gate across the full course, ignoring tile limits.
    sample=center(np.arange(0,length,4),points,length)
    samples=sh.STRtree(sh.points(sample))
    def gaps(p):
        q=sh.points(p)
        return sh.distance(q,samples.geometries[samples.nearest(q)])
    gaps_c=gaps(means)
    gaps_v=np.full(len(ids),np.inf)
    np.minimum.at(gaps_v,owner,gaps(corners))
    survives=(gaps_c>=8)&((gaps_c>=40)|(gaps_v>=5.8))
    for clearance in [0,4.36,7]:
        hit=np.unique(owner[a[dist<=clearance]])
        print('Within',clearance,'m:',len(hit),'buildings. Estimated legacy misses',sum(survives[hit]))
    hits=(dist==0)&survives[owner[a]]
    found=sorted(set((int(ids[owner[i]]),int(d[j])) for i,j in zip(a[hits],b[hits])))
    print('Legacy crossing candidates (feature, metres)',found[:24])
    if log:
        import re
        report=Path(log).read_text(errors='ignore')
        assert re.search(r'Apex clearance [1-9]\d* samples, \d+ exclusions, invalid 0',report),'Invalid route index'
        if legacy_fixture:assert report.count('Apex clearance omit 6867')==1,'Expected the 502 m crossing to be excluded'
        removed=set(map(int,re.findall(r'Apex clearance omit (\d+)',report)))
        assert removed,'No renderer audit data'
        print('Renderer excluded',len(removed),'buildings')
        remaining=set(ids[owner[a]])-removed
        print('Remaining buildings with walls within 7 m:',len(remaining))
        assert not remaining,sorted(remaining)[:20]
if __name__=='__main__':audit(*sys.argv[1:])
