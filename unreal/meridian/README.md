# Switchback Meridian 10.0

[Ride guide](Ride%20guide.txt) · [Simulation](../roadlab/README.md) · [Local video](../footage/README.md) · [Ride Coach](../coach/README.md)

## What the rider sees

The Windows PC renders Unreal locally. A browser or the Android companion receives its video. The phone owns the ride clock, trainer, controls and records. The same streamed route can be used in a no-hardware demo.

| Route in the local preview | Distance | Source |
| --- | ---: | --- |
| Cape Town Cycle Tour | 108.87 km | Existing local 2025 GPX with the expanded peninsula extract |
| Via Pass Umbrail | 7.06 km | Swiss descent from the [Odyssey setup](../odyssey/README.md) |
| Passo dello Stelvio | 14.53 km | SS38 from the Trafoi side, about 1,521 to 2,756 m |
| Col du Tourmalet | 16.95 km | D 918 from Sainte-Marie-de-Campan, about 857 to 2,114 m |

The two ascents are training examples. Official race stages, race video and a surveyed representation of every building are outside their scope. The road follows connected OpenStreetMap ways between selected endpoints. The altitude estimate uses a 300 m Hann smoothing window over the Copernicus surface model. A ±15% filter limits remaining grade spikes on these two examples. The imported GPX sets road heights. Imagery, buildings, barriers and traffic lights never set trainer resistance.

## Build on PC

Choose **Ride → GPX → Build terrain from this route** in a paired session. The terrain slot on the companion holds one custom region at a time. Installed examples stay available. The builder accepts bounded regions up to 1.99° on each axis within ±80° latitude, including padding. Split longer routes into regional sections. Antimeridian-spanning packs are unsupported.

The PC downloads public DEM and land-cover tiles. The first request can require hundreds of MB. The host checks for 8 GiB free before starting. It also attempts a bounded Sentinel-2 composite and uses already cached elevation tiles around the region to extend mountain silhouettes. A local grid key matches companion samples to PC files. If a layer is missing, the renderer can fall back to relief and land cover, or generated scenery when no terrain pack fits.

**Include mapped streets and buildings** is an opt-in request to the public Overpass service. It sends the regional bounding rectangle, which can reveal the locality. No ride file or personal training data is sent to the map service. A request must cover at most 0.03 square degrees and span at most 0.35° per axis. Responses are limited to 16 MB. Larger routes can use a local extract. Road associations use heading and distance, with a 14 m search radius. They can be wrong around parallel carriageways or stacked roads. The indicator in Explore the route describes available files. It cannot certify every rendered feature.

The PC can use a local 8-bit georeferenced RGB raster in place of satellite colour. Use imagery you are allowed to process. The renderer interpolates colour on the terrain mesh. Street-level textures, vegetation, road width, barriers, shop fronts and traffic signals remain illustrative. Bridges and tunnels can diverge from the actual road. For camera detail, use your own [ride footage](../footage/README.md).

## Reproduce the local build

This is an incremental build on the [Apex Windows project and cooked assets](../apex/README.md) and [Precision companion](../precision/README.md). A source checkout alone does not include the cooked content, regional downloads, private routes, keys or local Android toolchain. The renderer uses the same Windows content directory as Apex, a separate executable, its own ride data and the original ports. Keep one host running at a time.

Run from the repository root with Node, Playwright Core and Chrome, Unreal Engine 5.9 and Windows C++ build tools. Python tools use NumPy, Rasterio, Shapely and pyosmium. The local setup can load packages from the existing Atlas and map52 directories. The Android release step also needs the existing SDK and personal signing key. Set FFMPEG to a build supporting H.264, VP8 and libass for the recording.

```powershell
# Render and prepare the optional European data.
./unreal/meridian/build.ps1
python unreal/meridian/passes.py
python unreal/meridian/imagery.py out/Umbrail.json
python unreal/meridian/elevation.py out/Umbrail.json
python unreal/meridian/roads.py out/umbrail-osm.json out/Umbrail.json
node unreal/meridian/client.cjs

# With the private Cape course selected by default, sweep writes the projected track.
node unreal/meridian/sweep.cjs
python unreal/meridian/cape.py out/Meridian/sa.osm.pbf
node unreal/meridian/sweep.cjs --audit
node unreal/meridian/sweep.cjs

# Optional offline layers for another region.
python unreal/meridian/imagery.py out/world.json path/to/licensed-rgb.tif
python unreal/meridian/elevation.py out/world.json
python unreal/meridian/roads.py path/to/local.osm.pbf out/world.json
```

For the Cape step save the [Geofabrik South Africa extract](https://download.geofabrik.de/africa/south-africa/index.html) as `out/Meridian/sa.osm.pbf`. The compiler reads it once, selects the peninsula roads and keeps buildings near the full Cape course. It replaces the staging hard link with a private street layer. The separate Cape renderer can still use the original data. Rebuild after changing the GPX to extend the detailed building corridor.

```powershell
python unreal/meridian/test_geography.py
node --test unreal/meridian/meridian.test.cjs
node unreal/meridian/review.cjs --hybrid
node unreal/meridian/review.cjs --movie
./unreal/meridian/release.ps1
./unreal/clean-local.ps1 -MeridianOnly
```

The review tests require the local example data and run on loopback. The release step reruns companion checks, signs the APK, compares its signer to the local field APK if present, builds the offline lab and creates shortcuts in the desktop folder. The cleanup script previews compiler caches and a hash-verified redundant executable. Add `-Apply` to remove the listed build files. Mutable data, map caches, the packaged renderer and the older APK stay in place.

## What was tested

On the local Cape data, Unreal processed 851 streamed sections. It matched road segments at 54,414 of 54,435 sampled positions. The independent clearance audit checked 54,434 road chords against 198,917 walls from 26,031 building footprints. After the renderer excluded 173 footprints, zero remaining mapped walls came within 7 m of the centreline. This checks the building layer only. It does not test every tree, roadside prop, camera angle, bridge or terrain triangle.

Desktop Chrome received the live WebRTC stream and switched between a local test video and Unreal across two filmed intervals and two gaps. Synthetic trainer replays cover command equivalence with coaching, sensor loss, recovery and partial exports. Forecast agreement tests compare two integration steps on the same equations. Physical resistance, measured speed accuracy, phone decoding under load and sustained Wi-Fi streaming still require hardware tests.

## Data credits

- Roads and buildings © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The Cape data came via [Geofabrik](https://download.geofabrik.de/africa/south-africa/index.html). Mountain examples use OpenStreetMap and the Overpass API. Derived map files and GPX tracks remain local.
- [ESA WorldCover 2021 and Sentinel-2 composites](https://esa-worldcover.org/en/data-access). Contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The colours are resampled and tone mapped.
- [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) GLO-30. © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.
