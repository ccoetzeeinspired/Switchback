"""Sample the Cape Peninsula window of the 2021 Sentinel-2 RGBNIR composites."""
from pathlib import Path
import sys,struct
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'out/atlas/dependencies'))
import numpy as np
import rasterio
from rasterio.windows import from_bounds
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds as affine
out=root/'out/Atlas52/Saved'
with (out/'peninsula.bin').open('rb') as f:
    w,h=struct.unpack('<ii',f.read(8))
bounds=(18.25,-34.39,18.635,-33.83)
dest=np.zeros((3,h,w),dtype=np.float32)
for d in ([] if '--cached' in sys.argv else ['S34','S35']):
    url=f'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/{d}/ESA_WorldCover_10m_2021_v200_{d}E018_S2RGBNIR.tif'
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='2',GDAL_HTTP_TIMEOUT='25'):
        with rasterio.open(url) as ds:
            print(d,ds.bounds,ds.dtypes,ds.descriptions,ds.scales,flush=True)
            win=from_bounds(*bounds,ds.transform).round_offsets().round_lengths().intersection(rasterio.windows.Window(0,0,ds.width,ds.height))
            data=ds.read([1,2,3],window=win)
            print(np.percentile(data,[1,25,50,75,95,99]),flush=True)
            reproject(data,dest,src_crs=ds.crs,src_transform=ds.window_transform(win),dst_crs='EPSG:4326',dst_transform=affine(*bounds,w,h),init_dest_nodata=False,resampling=Resampling.bilinear)
cache=root/'out/atlas/colour.npy'
if '--cached' in sys.argv:
    dest=np.load(cache,mmap_mode='r')
else:
    np.save(cache,dest)
assert dest.shape==(3,h,w)
# RGBNIR composite scaled by 0.0001. Apply a common exposure curve to land.
rgb=np.clip(255*np.power(np.maximum(dest,0)/4800.,.47),0,254).astype('uint8')
rgb.transpose(1,2,0).tofile(out/'earth.rgb')
