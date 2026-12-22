# Odyssey 6.3 · World Roads

[Ride guide and data credits](Ride%20guide.txt) · [Windows prerequisites](../pulse/README.md)

The Unreal host uses ports 9997–9999. The Android package is local.switchback.atlas63. The existing Cape renderer remains separate from the general landscape. Imported routes carry local coordinates, a height profile and optionally a matching Switchback terrain grid. The renderer blends measured hills or generated relief into the verge. Trees, road furniture and buildings are illustrative. The grid does not override the slope sent to the trainer.

## Build

Start with the local 6.2 data and build tools. The three fictional tracks are generated locally. For the optional Swiss example, save this [OpenStreetMap map extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=10.415,46.535,10.452,46.602) as out/umbrail-osm.json. Download the [Copernicus elevation tile](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N46_00_E010_00_DEM/Copernicus_DSM_COG_10_N46_00_E010_00_DEM.tif) to out/atlas. With rasterio and numpy installed, run

```powershell
python unreal/odyssey/road.py out/umbrail-osm.json "Via Pass Umbrail" out/atlas/Copernicus_DSM_COG_10_N46_00_E010_00_DEM.tif out/Umbrail.gpx
python src/atlas.py --gpx out/Umbrail.gpx --output out/Umbrail.json --name Umbrail
```

The converter chooses the longest continuous unbranched section of a named road. OpenStreetMap edits can change the result. The Swiss route is a simulation with estimated elevations. The source map and derived GPX are subject to ODbL. See the [OpenStreetMap attribution](https://www.openstreetmap.org/copyright).

```powershell
New-Item -ItemType Directory -Force out/Atlas63/Saved
Copy-Item out/Atlas62/Saved/*.bin,out/Atlas62/Saved/earth.rgb out/Atlas63/Saved
./unreal/odyssey/build.ps1
./out/OdysseyRuntime/apk.ps1
node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/pulse/*.test.cjs unreal/odyssey/*.test.cjs
./unreal/odyssey/Launch.cmd
```

## Check a new region

Use a local GPX with elevations and run `python src/atlas.py --gpx ride.gpx --output out/region.json --name Region`. The builder downloads public tiles based on the bounding box. Load the track and region in Ride. The Unreal badge should change from generated to offline terrain without reloading the GPX. Forget the region and check that the badge returns to generated. Regional packs cover less than two degrees per side and latitudes between 80° S and 80° N.

For automated clips, run the host with its output redirected to unreal/odyssey/host.log. Keep that pairing log private. Run `node unreal/odyssey/showcase.cjs --hd --video --summit`, substituting forest, valley or umbrail for summit. The film selector expects matching MP4 and JPG files beside start.html. The local films and Android binaries are excluded from source control.
