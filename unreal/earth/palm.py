"""Bake the Mint CC0 palm to Atlas's compact, metre-normalized mesh format.

Source https://mint.gg/free-3d-models/palm-tree
Licence https://creativecommons.org/publicdomain/zero/1.0/
Python dependencies: numpy, Pillow and fast-simplification==0.2.0.
Place the GLB from https://mint.gg/free-3d-models/download/palm-tree.glb?direct=1
in out/assets52/palm.glb. Run python unreal/earth/palm.py from the repo.
"""
from pathlib import Path
import hashlib
import io
import json
import struct
import sys

root = Path(__file__).resolve().parents[2]
assets = root / 'out/assets52'
sys.path.insert(0, str(assets / 'dependencies'))
import fast_simplification
import numpy as np
from PIL import Image

# This reader depends on the exact interleaving and node transforms of this GLB.
pine = '--pine' in sys.argv
source = (root/'out/assets53/pine.glb' if pine else assets/'palm.glb').read_bytes()
expected = 'fd8218ae2ddccd9bba672dea6d61ab84b225d62f1919089b704f5350b6001d83' if pine else '02ff8775fc742e86dc514d2331525404cd541b4cd3ce8aed443f2046da91c203'
if hashlib.sha256(source).hexdigest() != expected:
    raise ValueError('The tree GLB differs from the reviewed Mint download.')
size = struct.unpack_from('<I', source, 12)[0]
document = json.loads(source[20:20 + size])
buffer = memoryview(source)[28 + size:]


def view(i):
    entry = document['bufferViews'][i]
    offset = entry.get('byteOffset', 0)
    return buffer[offset:offset + entry['byteLength']]


def trunk_scale(points):
    # Give the narrow trunk a larger error budget share during decimation.
    return (1 + 2 * np.clip((-points[:, 1] - .03) / .12, 0, 1))[:, None]


positions = np.frombuffer(view(0), '<f4').reshape(-1, 3)
uv = np.frombuffer(view(2), '<f4').reshape(-1, 2)
faces = np.frombuffer(view(3), '<u4').reshape(-1, 3)
diffuse = np.asarray(Image.open(io.BytesIO(view(4))).convert('RGB'))
unique, remap = np.unique(positions, axis=0, return_inverse=True)
unique[:, [0, 2]] *= trunk_scale(unique)
vertices, triangles = fast_simplification.simplify(
    unique.copy(), remap.reshape(-1)[faces].astype(np.int32), target_count=1200, agg=7)
vertices[:, [0, 2]] /= trunk_scale(vertices)
# Edge collapses can leave repeated corner indices. Drop these before instancing.
triangles = triangles[(np.diff(np.sort(triangles, axis=1), axis=1) > 0).all(axis=1)]

# Sample inside the original UV islands to avoid bleeding from the atlas gutter.
corners = uv[faces]
samples = corners * .76 + corners.mean(axis=1, keepdims=True) * .24
x, y = np.rint(samples * (np.array(diffuse.shape[1::-1]) - 1)).astype(int).T
colors = diffuse[y, x].transpose(1, 0, 2).reshape(-1, 3)
original = positions[faces.ravel()]
packed = np.empty(len(vertices), dtype=[('xyz', '<f4', 3), ('rgba', 'u1', 4)])
for i, point in enumerate(vertices):
    dist = np.square(original - point).sum(axis=1)
    near = np.argpartition(dist, 15)[:16]
    packed['rgba'][i, :3] = np.average(colors[near], axis=0, weights=1 / (.0001 + dist[near]))
packed['rgba'][:, 3] = 255

# Right-handed Y-up to right-handed Z-up, preserving the source triangle order.
vertices = vertices[:, [0, 2, 1]].copy()
vertices[:, 1] *= -1
vertices[:, 2] -= vertices[:, 2].min()
base = vertices[vertices[:, 2] < .04, :2]
vertices[:, :2] -= (base.max(axis=0) + base.min(axis=0)) * .5
packed['xyz'] = vertices / vertices[:, 2].max()
assert np.isfinite(packed['xyz']).all() and 0 <= triangles.min() <= triangles.max() < len(vertices)
target = root / ('out/Atlas53/Saved/pine.bin' if pine else 'out/Atlas52/Saved/palm.bin')
target.parent.mkdir(parents=True, exist_ok=True)
target.write_bytes(struct.pack('<II', len(vertices), triangles.size) +
                   packed.tobytes() + triangles.astype('<u4').tobytes())
print(target, len(vertices), 'vertices', len(triangles), 'triangles', target.stat().st_size, 'bytes')
