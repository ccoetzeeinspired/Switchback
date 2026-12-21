"""Build an offline terrain pack. Only whole public tile URLs leave this machine."""
import argparse
import base64
import json
import math
from pathlib import Path
import shutil
from urllib.request import urlopen
import xml.etree.ElementTree as ET

import numpy as np
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import reproject, Resampling


def fetch(url, target):
    if target.exists():
        return target
    print('Fetching', target.name, flush=True)
    temporary = target.with_suffix('.partial')
    with urlopen(url, timeout=120) as src, temporary.open('wb') as out:
        shutil.copyfileobj(src, out)
    temporary.replace(target)
    return target


def key(y, x):
    return f'{"S" if y < 0 else "N"}{abs(y):02}', f'{"W" if x < 0 else "E"}{abs(x):03}'


def compile_pack(bounds, cache, name, *, desktop=False):
    west, south, east, north = bounds
    if not (-180 <= west < east <= 180 and -80 <= south < north <= 80
            and east-west < 2 and north-south < 2):
        raise ValueError('Choose a regional route under two degrees across.')
    w = (east-west)*111320*math.cos(math.radians((north+south)/2))
    h = (north-south)*111120
    step = max(46, w/1350, h/1350, math.sqrt(w*h/1000000))
    if desktop:
        step = max(10, w/6400, h/6400, math.sqrt(w*h/24000000))
    cols, rows = math.ceil(w/step), math.ceil(h/step)
    affine = from_bounds(*bounds, cols, rows)
    dem = np.full((rows, cols), -9999, dtype=np.float32)
    cover = np.zeros((rows, cols), dtype=np.uint8)
    cache.mkdir(parents=True, exist_ok=True)
    for stride, dest in [(1, dem), (3, cover)]:
        for y in range(math.floor(south/stride)*stride, math.ceil(north), stride):
            for x in range(math.floor(west/stride)*stride, math.ceil(east), stride):
                lat, lon = key(y, x)
                if stride == 1:
                    tile = f'Copernicus_DSM_COG_10_{lat}_00_{lon}_00_DEM'
                    url = f'https://copernicus-dem-30m.s3.amazonaws.com/{tile}/{tile}.tif'
                else:
                    tile = f'ESA_WorldCover_10m_2021_v200_{lat}{lon}_Map'
                    url = f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/{tile}.tif'
                with rasterio.open(fetch(url, cache/(tile+'.tif'))) as src:
                    reproject(rasterio.band(src, 1), dest, dst_transform=affine,
                              dst_crs='EPSG:4326', init_dest_nodata=False,
                              resampling=Resampling.bilinear if stride == 1 else Resampling.nearest)
    if np.min(dem) < -1000 or not cover.any():
        raise ValueError('Incomplete terrain coverage')
    # Thirteen bits for elevation in metres, three for surface.
    # 0 open, 1 trees, 2 built-up, 3 bare, 4 water, 5 crops, 6 snow, 7 wetland
    land = np.zeros(256, dtype=np.uint16)
    land[[10, 50, 60, 80, 40, 70, 90, 95]] = [1, 2, 3, 4, 5, 6, 7, 1]
    grid = ((land[cover] << 13) | np.clip(np.rint(dem)+512, 0, 8191).astype(np.uint16))
    print(cols, rows, 'range', float(dem.min()), float(dem.max()), 'm')
    return dict(format='switchback-terrain-1', name=name[:52], bounds=bounds,
                cols=cols, rows=rows, grid=base64.b64encode(grid.astype('<u2').tobytes()).decode())


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--gpx', type=Path)
    p.add_argument('--cache', type=Path, default=Path('out/atlas'))
    p.add_argument('--output', type=Path, default=Path('out/world.json'))
    p.add_argument('--name', default='Local terrain')
    args = p.parse_args()
    bounds = (18.25, -34.39, 18.635, -33.83)
    if args.gpx:
        if args.gpx.stat().st_size > 8000000:
            raise ValueError('GPX too large')
        points = [(float(n.attrib['lon']), float(n.attrib['lat'])) for n in ET.parse(args.gpx).iter()
                  if n.tag.split('}')[-1] in ('trkpt', 'rtept')]
        xs, ys = zip(*points)
        bounds = (min(xs)-.045, min(ys)-.04, max(xs)+.045, max(ys)+.04)
    pack = compile_pack(bounds, args.cache, args.name if args.gpx else 'Cape Peninsula')
    data = json.dumps(pack, separators=(',', ':'))
    if args.output.suffix == '.js':
        if args.gpx:
            raise ValueError('Use a JSON file for custom regions.')
        data = 'window.capeTerrain='+data+';'
    args.output.write_text(data, encoding='utf-8')


if __name__ == '__main__':
    main()
