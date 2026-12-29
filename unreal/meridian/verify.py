"""Audit walls against the actual road and exclusion set of a new OSM extract."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[2]
sys.path[:0]=[str(ROOT/d) for d in ['out/map52/deps','out/atlas/dependencies','unreal/apex']]
from clearance import audit
if __name__=='__main__':
    project = next((p for p in ('Identity', 'Streets', 'Atmosphere', 'Landscapes', 'Roadside', 'Tarmac') if '--' + p.lower() in sys.argv), 'Meridian')
    root = ROOT / 'out' / project / 'Saved'
    audit(root/'track.bin',root/'streets.bin',root/'Clearance.log',legacy_fixture=False)
    if project == 'Identity':
        sys.path.insert(0, str(ROOT/'unreal/identity'))
        from check_sites import check
        check(root/'track.bin')
