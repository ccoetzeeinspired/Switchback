"""Remux one local H264 sample per RTP timestamp. No video re-encoding."""
from fractions import Fraction
from pathlib import Path
import json
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "out/TarmacReview/deps"))
import av

def mux(base):
    raw = base.with_suffix(".h264")
    times = json.loads(base.with_suffix(".rtp.json").read_text())
    target = base.with_suffix(".mkv")
    clock = Fraction(1, 90000)
    start = times[0][0]
    pts = [(t - start) % (2**32) for t, _ in times]
    if not (5 < float(pts[-1] * clock) < 10) or any(b <= a for a, b in zip(pts, pts[1:])):
        raise ValueError("Invalid video clock")
    with av.open(str(raw), format="h264") as probe, av.open(str(target), "w") as dst:
        original = probe.streams.video[0]
        if (original.width, original.height) != (1920, 1080):
            raise ValueError("Only full HD loopback captures belong in this reel")
        stream = dst.add_stream_from_template(original)
        stream.time_base = clock
        # H264 in low-latency mode has no B pictures. WebRTC already gives
        # complete access units in order. Preserve the original delivery gaps.
        with raw.open("rb") as fp:
            for i, (_, size) in enumerate(times):
                data = fp.read(size)
                if len(data) != size:
                    raise ValueError("Incomplete capture")
                packet = av.Packet(data)
                packet.stream = stream
                packet.pts = packet.dts = pts[i]
                packet.duration = pts[i+1]-pts[i] if i+1 < len(pts) else pts[i]-pts[i-1]
                packet.time_base = clock
                packet.is_keyframe = i == 0
                dst.mux(packet)
    with av.open(str(target)) as check:
        first = next(check.decode(video=0))
        if not first.key_frame:
            raise ValueError("Bad keyframe")
    print(f"{base.stem}  {len(pts)} original frames in {float(pts[-1]*clock):.2f}s")

if __name__ == "__main__":
    mux(Path(sys.argv[1]))
