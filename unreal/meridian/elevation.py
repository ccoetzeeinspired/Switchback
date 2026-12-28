"""Build a buffered relief grid from the GLO-30 tiles already on the PC.
No additional tile requests, even where a horizon reaches beyond the local map.
"""
from imagery import ROOT,key,np,rasterio,math,struct,os,from_bounds,reproject,Resampling
from pathlib import Path
import sys,json
def relief(pack,folder,pad=8200):
    dest=folder/(key(pack)+'.hgt')
    w,s,e,n=pack['bounds']
    mx=111320*math.cos(math.radians((s+n)*.5))
    if not(-180<=w<e<=180 and -80<=s<n<=80 and e-w<2 and n-s<2 and 0<=pad<=16000):raise ValueError('Regional bounds')
    width,height=(e-w)*mx+2*pad,(n-s)*111120+2*pad
    step=max(26,width/4096,height/4096,math.sqrt(width*height/6400000))
    x,y=math.ceil(width/step),math.ceil(height/step)
    left,bottom,right,top=w-pad/mx,s-pad/111120,e+pad/mx,n+pad/111120
    transform=from_bounds(left,bottom,right,top,x,y)
    dem=np.full((y,x),-16384,dtype='float32')
    with rasterio.Env(GDAL_CACHEMAX=64*1024**2):
        for lat in range(math.floor(bottom),math.ceil(top)):
            for lon in range(math.floor(left),math.ceil(right)):
                tag=f'{"S" if lat<0 else "N"}{abs(lat):02}_00_{"W" if lon<0 else "E"}{abs(lon):03}_00'
                src=ROOT/'out/atlas'/f'Copernicus_DSM_COG_10_{tag}_DEM.tif'
                if not src.is_file():continue
                with rasterio.open(src) as f:
                    reproject(rasterio.band(f,1),dem,dst_transform=transform,dst_crs='EPSG:4326',
                        init_dest_nodata=False,resampling=Resampling.bilinear)
    if np.max(dem)<-1000:raise ValueError('No local GLO-30 coverage')
    dem[(dem< -1000)|(dem>9500)|~np.isfinite(dem)]=-16384
    folder.mkdir(exist_ok=True,parents=True)
    tmp=dest.with_suffix('.hgt.part')
    with tmp.open('wb') as f:
        f.write(struct.pack('<IIf',x,y,pad))
        np.rint(dem*2).astype('<i2').tofile(f)
    os.replace(tmp,dest)
    return dest
if __name__=='__main__':
    print(relief(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig')),ROOT/'out/Meridian/Saved'))
