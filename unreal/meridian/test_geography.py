"""Offline checks. Run python unreal/meridian/test_geography.py."""
import base64
import json
import struct
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path
import imagery,roads,download,passes
from imagery import np,rasterio

class LocalMaps(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.pack=dict(bounds=(10.0,46.0,10.001,46.001),cols=2,rows=2,
                       grid=base64.b64encode(bytes(range(8))).decode())

    def test_raster_rect_orientation_and_grid_key(self):
        file=self.root/'test.tif'
        rgb=np.zeros((3,10,10),dtype='uint8')
        rgb[0,:5]=212
        rgb[2,5:]=129
        with rasterio.open(file,'w',driver='GTiff',crs='EPSG:4326',width=10,height=10,count=3,
                           transform=imagery.from_bounds(*self.pack['bounds'],10,10),dtype='uint8') as f:f.write(rgb)
        dest=imagery.paint(self.pack,self.root,file)
        raw=dest.read_bytes()
        w,h=struct.unpack_from('<II',raw)
        self.assertEqual(len(raw),8+3*w*h)
        self.assertEqual(raw[8:11],bytes([212,0,0]))
        self.assertEqual(raw[-3:],bytes([0,0,129]))
        self.assertEqual(dest.stem,imagery.key(self.pack))
        with self.assertRaises(ValueError):imagery.key(dict(self.pack,grid='QQ=='))

    def test_south_west_seams(self):
        urls=list(imagery.sources((-.01,-.01,.1,.1)))
        self.assertEqual(len(urls),4)
        self.assertIn('S01W001',urls[0])
        self.assertIn('N00E000',urls[-1])

    def test_osm_layers(self):
        path=self.root/'region.json'
        coords=[dict(lon=10.00001,lat=46.00099),dict(lon=10.0001,lat=46.00099),dict(lon=10.00001,lat=46.0008)]
        path.write_text(json.dumps(dict(elements=[
            dict(type='way',tags=dict(highway='secondary',lanes='2',maxspeed='50',bridge='yes'),geometry=coords[:2]),
            dict(type='way',tags=dict(highway='primary',tunnel='yes'),geometry=coords[:2]),
            dict(type='node',id=1,tags=dict(highway='traffic_signals'),**coords[0]),
            dict(type='way',tags=dict(building='yes',height='8'),geometry=coords+coords[:1])
        ])))
        with patch.object(roads,'ROOT',self.root):
            counts=roads.write(path,self.pack)
        self.assertEqual(counts,{3:1,11:1})
        stem=self.root/'out/Meridian/Saved'/imagery.key(self.pack)
        k,f,l,s,x,y,tx,ty=struct.unpack_from('<4B4f',stem.with_suffix('.ways').read_bytes())
        self.assertEqual((k,f,l,s),(3,2,2,50))
        self.assertTrue(0<x<tx and 0<y<2 and y==ty)
        self.assertEqual(struct.unpack_from('<IIf',stem.with_suffix('.blocks').read_bytes()),(1,3,8.))

    def test_no_request_for_large_bounds(self):
        with patch.object(download,'urlopen') as network:
            with self.assertRaises(ValueError):download.get_map((46,10,47,11),self.root/'map.json')
            network.assert_not_called()

    def test_no_shortcut_for_disconnected_pass(self):
        a,b=(10,46),(10.01,46)
        nodes=[dict(type='way',tags=dict(highway='secondary',ref='A'),nodes=[i,i+1],
            geometry=[dict(lon=x,lat=46),dict(lon=x+.0002,lat=46)]) for i,x in [(1,a[0]),(3,b[0])]]
        with self.assertRaisesRegex(ValueError,'Disconnected'):passes.follow(nodes,'A',a,b)

if __name__=='__main__':unittest.main()
