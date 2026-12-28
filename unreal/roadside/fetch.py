"""Small allowlist of Poly Haven CC0 inputs for one local personal build."""
import hashlib
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "unreal/tarmac"))
from fetch import download

CACHE = ROOT / "out/Roadside/Field"
SURFACES = {"Walk": "concrete_pavement_02", "Bond": "rock_wall_08",
            "Bluff": "rock_face_03", "Turf": "sparse_grass"}
MODELS = {"Rush": "grass_bermuda_01", "Tussock": "grass_medium_01",
          "Shrub": "shrub_03", "Rooibos": "wild_rooibos_bush",
          "Iceplant": "crystalline_iceplant", "Scree": "namaqualand_rocks_01",
          "Boulder": "namaqualand_boulder_03", "Fern": "fern_02"}


def get(entry, dest):
    size = int(entry["size"])
    uri = urlsplit(entry["url"])
    if uri.scheme != "https" or uri.hostname != "dl.polyhaven.org" or not uri.path.startswith("/file/ph-assets/"):
        raise ValueError("Unexpected source")
    if not 0 < size < 32000000:
        raise ValueError("Unexpected size")

    def good(data):
        return len(data) == size and hashlib.md5(data, usedforsecurity=False).hexdigest() == entry["md5"]

    if dest.is_file() and good(dest.read_bytes()):
        return
    data = download(entry["url"], size)
    if not good(data):
        raise ValueError(f"Bad source {dest.name}")
    tmp = dest.with_suffix(".part")
    tmp.write_bytes(data)
    tmp.replace(dest)


def fetch():
    CACHE.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for name, asset in {**SURFACES, **MODELS}.items():
        entries = json.loads(download("https://api.polyhaven.com/files/" + asset, 4 << 20))
        model = name in MODELS
        size = "1k" if model else "2k"
        folder = CACHE / name
        folder.mkdir(exist_ok=True)
        if model:
            source = entries["gltf"]["1k"]["gltf"]
            get(source, folder / "source.gltf")
            buffers = json.loads((folder / "source.gltf").read_text())["buffers"]
            for buffer in buffers:
                uri = buffer["uri"]
                if Path(uri).name != uri or not uri.endswith(".bin"):
                    raise ValueError("Invalid geometry buffer name")
                get(source["include"][uri], folder / uri)
        channels = {"Base": "Diffuse", "Relief": "nor_dx", "Finish": "arm"}
        if model and "Alpha" in entries:
            channels["Cut"] = "Alpha"
        maps = {}
        for suffix, channel in channels.items():
            entry = entries[channel][size]["jpg"]
            get(entry, folder / (name + suffix + ".jpg"))
            maps[suffix] = entry["md5"]
        manifest[name] = {"asset": asset, "model": model, "maps": maps}
        print(name, asset, size, list(maps), flush=True)
    (CACHE / "index.json").write_text(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    fetch()
