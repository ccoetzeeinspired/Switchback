"""Audit walls against the actual road and exclusion set of a new OSM extract."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[2]
sys.path[:0]=[str(ROOT/d) for d in ['out/map52/deps','out/atlas/dependencies','unreal/apex']]
from clearance import audit
if __name__=='__main__':
    root=ROOT/('out/Roadside/Saved' if '--roadside' in sys.argv else 'out/Tarmac/Saved' if '--tarmac' in sys.argv else 'out/Meridian/Saved')
    audit(root/'track.bin',root/'streets.bin',root/'Clearance.log',legacy_fixture=False)
