"""Create a local GPX from one continuous, named OpenStreetMap road and cached Copernicus elevation."""
import argparse
import json
from pathlib import Path
import numpy as np
import rasterio


def build(source, name, dem, target):
    data = json.loads(source.read_text(encoding='utf8'))['elements']
    coords = {p['id']: (p['lon'], p['lat']) for p in data if p['type'] == 'node'}
    edges = {}
    for w in data:
        tags = w.get('tags', {})
        if w['type'] != 'way' or tags.get('name') != name or not tags.get('highway'):
            continue
        for a, b in zip(w['nodes'], w['nodes'][1:]):
            edges.setdefault(a, set()).add(b)
            edges.setdefault(b, set()).add(a)
    # Do not jump gaps or guess a turn at a junction.
    paths = []
    for start in [p for p in edges if len(edges[p]) == 1]:
        path = [start]
        while True:
            options = edges[path[-1]] - set(path[-2:])
            if len(options) != 1:
                break
            path.append(next(iter(options)))
        paths.append(np.array([coords[p] for p in path]))
    if not paths:
        raise ValueError('No continuous road with endpoints')
    def stations(xy):
        scale = [111320*np.cos(np.deg2rad(xy[:, 1].mean())), 111120]
        return np.r_[0, np.cumsum(np.linalg.norm(np.diff(xy, axis=0)*scale, axis=1))]
    road = max(paths, key=lambda p: stations(p)[-1])
    d = stations(road)
    s = np.linspace(0, d[-1], int(d[-1]/5)+1)
    x, y = [np.interp(s, d, v) for v in road.T]
    with rasterio.open(dem) as f:
        if not f.crs.is_geographic:
            raise ValueError('Expected geographic Copernicus tile')
        z = np.array([p[0] for p in f.sample(zip(x, y), masked=True)])
        if not np.isfinite(z).all() or z.min() < -500 or z.max() > 9000:
            raise ValueError('Road outside tile')
    # Surface heights are estimates. Smooth canopy and cliff noise along chainage.
    kernel = np.hanning(41)
    z = np.convolve(np.pad(z, 20, mode='edge'), kernel/kernel.sum(), mode='valid')
    if z[0] < z[-1]:
        x, y, z = x[::-1], y[::-1], z[::-1]
    from xml.etree import ElementTree as et
    root = et.Element('gpx', version='1.1', creator='Switchback', xmlns='http://www.topografix.com/GPX/1/1')
    track = et.SubElement(root, 'trk')
    et.SubElement(track, 'name').text = name
    et.SubElement(track, 'desc').text = 'OpenStreetMap contributors, ODbL. Copernicus DEM surface estimate. Simulation only.'
    seg = et.SubElement(track, 'trkseg')
    for lon, lat, alt in zip(x, y, z):
        et.SubElement(et.SubElement(seg, 'trkpt', lon=f'{lon:.7f}', lat=f'{lat:.7f}'), 'ele').text = f'{alt:.2f}'
    et.ElementTree(root).write(target, encoding='utf-8', xml_declaration=True)
    print(name, round(s[-1]), 'm', round(z[0]), 'to', round(z[-1]), 'm')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('name')
    parser.add_argument('dem', type=Path)
    parser.add_argument('target', type=Path)
    build(**vars(parser.parse_args()))
