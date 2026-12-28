"""Download only the nine CC0 maps used by the local, personal Unreal build."""
from pathlib import Path
import hashlib
import json
import time
import urllib.request

CACHE = Path(__file__).resolve().parents[2] / "out" / "Tarmac" / "Scans"
USER_AGENT = "Switchback-Tarmac/10.1 (personal non-commercial build; https://github.com/ccoetzeeinspired/Switchback)"
SOURCES = (("asphalt_02", "Pitch"), ("asphalt_04", "Chip"), ("gravelly_sand", "Grit"))
CHANNELS = (("Diffuse", "Base"), ("nor_dx", "Relief"), ("arm", "Finish"))


def download(url, limit):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                data = response.read(limit + 1)
                if len(data) > limit:
                    raise ValueError("Map exceeded advertised size")
                return data
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def fetch():
    CACHE.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for name, prefix in SOURCES:
        remote = json.loads(download("https://api.polyhaven.com/files/" + name, 4 << 20))
        for channel, suffix in CHANNELS:
            resolution = "4k" if channel == "Diffuse" and prefix != "Grit" else "2k"
            entry = remote[channel][resolution]["jpg"]
            url, length = entry["url"], int(entry["size"])
            if not url.startswith("https://dl.polyhaven.org/file/ph-assets/Textures/") or not 0 < length <= 48 << 20:
                raise ValueError(name)
            file = CACHE / (prefix + suffix + ".jpg")

            def matches(b):
                return len(b) == length and hashlib.md5(b, usedforsecurity=False).hexdigest() == entry["md5"]

            if not file.exists() or not matches(file.read_bytes()):
                raw = download(url, length)
                if not matches(raw) or not raw.startswith(b"\xff\xd8"):
                    raise ValueError(f"Bad file {url}")
                temp = file.with_suffix(".part")
                temp.write_bytes(raw)
                temp.replace(file)
            print(name, channel, resolution, length, flush=True)
            manifest[file.stem] = dict(entry, asset=name, size_px=resolution)
    (CACHE / "maps.json").write_text(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    fetch()
