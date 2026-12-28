"""Range-read ESA WorldCover 2021 Sentinel-2 RGBNIR or a local licensed RGB GeoTIFF.
Only the bounded PC-side raster is stored. The companion never receives pixels.
"""
from pathlib import Path
import hashlib, base64, json, math, sys, struct, os
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'out/atlas/dependencies'))
import numpy as np
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import reproject, Resampling
from rasterio.windows import from_bounds as window

def key(pack):
    raw=base64.b64decode(pack['grid'],validate=True)
    if len(raw)!=2*pack['cols']*pack['rows']: raise ValueError('Incorrect grid dimensions')
    return hashlib.sha256(struct.pack('<II',pack['cols'],pack['rows'])+raw).hexdigest()[:32]

def sources(bounds):
    w,s,e,n=bounds
    for y in range(math.floor(s),math.ceil(n)):
        for x in range(math.floor(w),math.ceil(e)):
            lat=f'{"S" if y<0 else "N"}{abs(y):02}'
            lon=f'{"W" if x<0 else "E"}{abs(x):03}'
            yield f'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/{lat}/ESA_WorldCover_10m_2021_v200_{lat}{lon}_S2RGBNIR.tif'

def paint(pack,folder,local=None):
    dest=folder/(key(pack)+'.rgb')
    if dest.exists() and not local:return dest
    w,s,e,n=pack['bounds']
    if not(-180<=w<e<=180 and -80<=s<n<=80 and e-w<2 and n-s<2): raise ValueError('Regional bounds')
    width=(e-w)*111320*math.cos(math.radians((s+n)/2))
    height=(n-s)*111120
    step=max(10,width/4096,height/4096,math.sqrt(width*height/6500000))
    nx,ny=max(2,math.ceil(width/step)),max(2,math.ceil(height/step))
    affine=from_bounds(w,s,e,n,nx,ny)
    data=np.zeros((3,ny,nx),dtype=np.uint16)
    # Bound remote reads and downsample large regions on the server overview grid.
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='1',GDAL_HTTP_TIMEOUT='18',GDAL_CACHEMAX=64*1024**2):
        for src in ([local] if local else sources((w,s,e,n))):
            with rasterio.open(src) as f:
                if not f.crs or f.count<3: raise ValueError('Expected a georeferenced RGB raster')
                if local:
                    if f.dtypes[0]!='uint8': raise ValueError('Local imagery must be 8 bit RGB')
                    arr,transform=rasterio.band(f,[1,2,3]),f.transform
                else:
                    win=window(max(w,f.bounds.left),max(s,f.bounds.bottom),min(e,f.bounds.right),min(n,f.bounds.top),f.transform)
                    sy,sx=max(1,min(ny,math.ceil(win.height))),max(1,min(nx,math.ceil(win.width)))
                    arr=f.read([1,2,3],window=win,out_shape=(3,sy,sx),resampling=Resampling.bilinear)
                    transform=f.window_transform(win)*rasterio.Affine.scale(win.width/sx,win.height/sy)
                reproject(arr,data,src_crs=f.crs,src_transform=transform,dst_crs='EPSG:4326',
                    dst_transform=affine,init_dest_nodata=False,resampling=Resampling.bilinear,src_nodata=0)
    if not np.any(data):raise ValueError('No imagery coverage')
    rgb=data.astype(np.uint8) if local else np.clip(255*(data.astype(np.float32)/4800)**.47,0,254).astype(np.uint8)
    folder.mkdir(parents=True,exist_ok=True)
    temp=dest.with_suffix('.tmp')
    with temp.open('wb') as f:
        f.write(struct.pack('<II',nx,ny))
        rgb.transpose(1,2,0).tofile(f)
    os.replace(temp,dest)
    return dest

if __name__=='__main__':
    pack=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
    print(paint(pack,ROOT/'out/Meridian/Saved',Path(sys.argv[2]) if len(sys.argv)>2 else None))
