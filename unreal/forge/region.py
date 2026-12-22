"""Compile only a bounded area supplied by the paired client."""
import json
from pathlib import Path
import sys
root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / 'out/atlas/dependencies'))
sys.path.insert(0, str(root / 'src'))
from atlas import compile_pack
bounds = tuple(float(v) for v in sys.argv[1:])
w, s, e, n = bounds
if not (-180 <= w < e <= 180 and -80 <= s < n <= 80 and e-w <= 1.99 and n-s <= 1.99):
    raise ValueError('Unsupported regional bounds')
pack = compile_pack(bounds, root / 'out/atlas', 'Ride terrain')
print(json.dumps(pack, separators=(',', ':')), flush=True)
