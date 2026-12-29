"""Check all four site envelopes against the same GPX chords as the wall audit."""
import re
import struct
from pathlib import Path
import numpy as np
import shapely as sh
from clearance import center

def check(track):
    raw=Path(track).read_bytes()
    length,n,kind=struct.unpack_from('<fII',raw)
    assert kind==2 and n>=2
    points=np.frombuffer(raw,'<f4',n*3,12).reshape(n,3)[:,1:].astype(float)
    road=sh.LineString(center(np.arange(-44,int(length)+48,2),points,length))
    text=Path(__file__).with_name('Heritage.inl').read_text(encoding='utf8')
    sites=text.split('constexpr FSiteDef Heritage[]={',1)[1].split('};',1)[0]
    rows=re.findall(r'\{([^{}]+)\}',sites)
    assert len(rows)==4
    for values in rows:
        x,y,dx,dy,sign,w,h,k=map(float,values.split(','))
        u=np.array([dx,dy])/np.hypot(dx,dy)
        v=np.array([-u[1],u[0]])*sign
        bounds=sh.Polygon([np.array([x,y])+i*w*u+j*h*v for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))])
        gap=road.distance(bounds)
        print(('Cenotaph','Boshof','Station','Posthuys')[int(k)],'envelope',round(gap,2),'m')
        assert gap>7.
