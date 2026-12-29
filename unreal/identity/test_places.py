import importlib.util
from pathlib import Path
import struct
import sys
import tempfile
import types
import unittest
import zlib
from unittest.mock import patch
from places import classify, footprints, save_attributes

def fixture(ring):
    return struct.pack('<IIf',1,len(ring),4) + b''.join(struct.pack('<ff',x,y) for x,y in ring)

class Places(unittest.TestCase):
    def test_fallback(self):
        self.assertEqual(classify({'building':'yes','name':'Residence'}),bytes(4))
        self.assertEqual(classify({'building':'apartments','roof:shape':'gabled','roof:colour':'red'}),bytes([2,2,1,0]))
        self.assertEqual(classify({'shop':'books','building:material':'brick'}),bytes([3,0,0,1]))

    def test_rotation_and_duplicate(self):
        a=[(0,0),(4,0),(4,2),(0,2)]
        b=a[1:]+[a[0]]
        first,n=footprints(fixture(a))
        self.assertEqual(first,footprints(fixture(b[::-1]))[0])
        self.assertEqual(n,1)
        self.assertEqual(list(footprints(fixture(a)+fixture(b))[0].values()),[None])
        with self.assertRaises(ValueError):
            footprints(fixture(a)[:-1])

    def test_header(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'town.blocks'
            p.write_bytes(fixture([(0,0),(1,0),(1,1)]))
            save_attributes(p,bytes((1,2,3,4)))
            data=Path(str(p)+'.places').read_bytes()
            self.assertEqual(len(data),16)
            magic,a,b=struct.unpack('<4sII',data[:12])
            self.assertEqual(magic,b'SBP1')
            self.assertEqual(a,zlib.crc32(p.read_bytes()))
            self.assertEqual(b,zlib.crc32(data[12:]))
            self.assertNotEqual(a,zlib.crc32(p.read_bytes()[::-1]))
            self.assertNotEqual(b,zlib.crc32(data[12:][::-1]))

    def test_local_import(self):
        runtime=Path(__file__).resolve().parents[2]/'out/IdentityRuntime/roads.py'
        if not runtime.exists():
            self.skipTest('Stage Identity runtime for importer test')
        with tempfile.TemporaryDirectory() as d:
            imagery=types.ModuleType('imagery')
            imagery.ROOT=Path(d)
            imagery.key=lambda pack:'region'
            spec=importlib.util.spec_from_file_location('identity_roads',runtime)
            module=importlib.util.module_from_spec(spec)
            with patch.dict(sys.modules,{'imagery':imagery}):
                spec.loader.exec_module(module)
            ring=[(10,45),(10.0001,45),(10.0001,45.0001),(10,45.0001),(10,45)]
            inputs=[(0,dict(building='house',**{'roof:shape':'flat'}),ring),
                    (0,dict(highway='service'),[(10.001,45),(10.001,45.001)]),
                    (0,dict(building='no'),ring),
                    (0,dict(building='warehouse',**{'roof:material':'metal'}),[(x+.002,y) for x,y in ring])]
            module.write(None,dict(bounds=[9.95,44.95,10.05,45.05]),inputs)
            target=Path(d)/'out/Identity/Saved/region.blocks'
            self.assertEqual(footprints(target.read_bytes())[1],3)
            self.assertEqual(Path(str(target)+'.places').read_bytes()[12:],bytes([1,1,0,0,0,0,0,0,4,0,2,0]))

if __name__=='__main__':
    unittest.main()
