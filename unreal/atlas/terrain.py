"""Build a PC-only higher density Cape terrain file from cached public tiles."""
import base64
import math
from pathlib import Path
import struct
import sys

root = Path(__file__).resolve().parents[2]
cache = root / "out/atlas"
sys.path[:0] = [str(cache / "dependencies"), str(root / "src")]
from atlas import compile_pack

bounds = (18.25, -34.39, 18.635, -33.83)
pack = compile_pack(bounds, cache, "Cape Peninsula", desktop=True)
w, s, e, n = bounds
width = (e-w)*111320*math.cos((n+s)*math.pi/360)
header = struct.pack("<iiff", pack["cols"], pack["rows"], width, (n-s)*111120)
data = base64.b64decode(pack["grid"])
assert len(data) == pack["cols"]*pack["rows"]*2
target = root / "out/Atlas51/Saved/peninsula.bin"
target.parent.mkdir(parents=True, exist_ok=True)
target.with_suffix(".tmp").write_bytes(header+data)
target.with_suffix(".tmp").replace(target)
