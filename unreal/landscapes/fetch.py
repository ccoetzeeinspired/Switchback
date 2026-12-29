"""Build a local, bounded canopy map library. No source tree meshes are needed."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "unreal"))
from roadside.fetch import get, download

CACHE = ROOT / "out/Landscapes/Canopy"
MAPS = {
    "Timber": ("pine_tree_01", "bark_", True, False),
    "Needles": ("fir_tree_01", "twig_", True, True),
    "Lace": ("jacaranda_tree", "leaves_", True, True),
    "Blade": ("island_tree_02", "leaves_", True, True),
    "Husk": ("palm_tree_bark", "", True, False),
    "Fell": ("rocky_terrain_03", "", False, False),
    "Render": ("grey_plaster_02", "", False, False),
}


def collect(name):
    slug, prefix, model, cut = MAPS[name]
    sources = json.loads(download("https://api.polyhaven.com/files/" + slug, 4 << 20))
    folder = CACHE / name
    folder.mkdir(exist_ok=True)
    channels = {"Base": "diff" if prefix else "Diffuse", "Relief": "nor_dx", "Finish": "arm"}
    if cut:
        channels["Cut"] = "alpha"
    hashes = {}
    for suffix, channel in channels.items():
        entry = sources[prefix + channel]["2k" if cut or not model else "1k"]["jpg"]
        get(entry, folder / (name + suffix + ".jpg"))
        hashes[suffix] = entry["md5"]
    print(name, slug, list(hashes), flush=True)
    return name, dict(asset=slug, model=model, maps=hashes)


if __name__ == "__main__":
    CACHE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        entries = dict(pool.map(collect, MAPS))
    (CACHE / "index.json").write_text(json.dumps(entries, indent=2))
