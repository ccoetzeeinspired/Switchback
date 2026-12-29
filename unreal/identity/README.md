# Reality 10.6 · Geographic Identity

![Muizenberg in Living Streets and Geographic Identity with a view along the Cape route](../../docs/identity106.jpg)

## Ride the station approach

Open **1 - PC demo** in the 10.6 folder, then **Ride → Muizenberg station → Rider’s eye → Scene light → Start 500 m demo**. Look left for the clock tower, then right for the thatched cottage. The station, cottage, gates and memorial are original interpretations anchored to map positions. Building dimensions, detailing and colours are approximate.

| PC demo | Start on the Cape Town Cycle Tour | What to watch for |
| --- | --- | --- |
| Muizenberg station | 26.240 km | A brick arcade, four clock faces and Het Posthuys |
| Boshof Gates | 9.598 km | Pale gateposts and ironwork on the right |
| Heerengracht | 0.054 km | The Cenotaph on the left after the start arch |

The launcher keeps all nine previous scenes, including the Stelvio climb. **Choose a start on your route** takes a 500 m sample from the current GPX. The **Quiet** shortcuts remove the extra street activity and keep the architecture. Close a running host with **Q** then **Enter** before starting another.

For a trainer ride, open **2 - Phone host** or **Eco - Phone host**. Pair the existing Android companion from the Ride screen. The phone still controls the KICKR and records your ride. The [desktop guide](Start%20here.txt) includes [ride diagnostics](../precision/README.md).

## What follows the map

* The PC map importer keeps four optional attributes for each footprint. These describe building use, roof shape, roof covering and exterior material. The importer discards address data. Roads have an empty record to preserve feature order.
* A small `.places` companion file starts with `SBP1` and two little-endian CRC32 checksums covering the original blocks and the attribute payload. Unreal checks the length, feature count and both checksums before using it. Absent, changed or damaged attributes leave the ordinary footprint renderer available.
* The local Cape extract supplies 5,635 useful matches. Only 34 specify a recognised roof shape. Existing Cape footprints and the newer extract are joined on all outline vertices rounded to 10 cm. Repeated, ambiguous footprints in the target are skipped. Cached extracts vary by location and date.
* When the tags are missing, footprint area, elevation, height, location and a stable position seed guide the choice of roof, colour, glazing and planting. These are estimates. A quadrilateral with near-orthogonal corners can carry a ridge along its long axis. Complex outlines use a simpler cap. Mapped apartment blocks, shops, industrial buildings and houses get different treatments.
* The Cape renderer checks a local index of building plots before creating outcrops beside the road. New landmark envelopes have to clear every pass of the GPX before a replacement can take the place of its mapped building. The elevation trace and resistance stay intact.
* Imported regions use the same architecture rules. Other regions do not inherit Cape landmarks. A GPX supplies the course, and a local map pack supplies footprints. A route without that coverage keeps the [generated scenery](../meridian/README.md).

![A separate map pack at the foot of the Stelvio route](../../docs/identity-alpine.jpg)

The opening of the installed Stelvio route uses the same system. The first 128 m section generated 43 pitched roofs in its surrounding map window. This view comes from the 100 m mark.

## Build

This overlay requires a working [Living Streets 10.5](../streets/README.md) project, runtime, desktop viewer and personal map packs. Use Windows, Unreal Engine 5.9, Visual Studio C++ build tools, Node and Python. Set `SWITCHBACK_ENGINE` to the Unreal Engine directory for a custom installation. The build reuses the fixed terrain inputs. It can enrich the Cape map from a cached `out/map52/cape-city.osm.pbf` with Python osmium.

```powershell
./unreal/identity/build.ps1
```

For a different existing map, run `python unreal/identity/places.py pack.blocks map.osm.pbf west south east north` with the bounds of that pack in degrees. Use a corresponding source extract. New regional imports through the 10.6 runtime already write the optional attributes alongside the local blocks.

## Verification

The scripted rides use the packaged Windows renderer, a local connection and simulated bike data. They can exercise the companion stream without connecting to the physical trainer. Set `CXX` to a C++17 compiler and expose Playwright Core and the project’s Node dependencies on `NODE_PATH`.

```powershell
node --test unreal/identity/identity.test.cjs
node unreal/meridian/sweep.cjs --identity --audit
node unreal/meridian/sweep.cjs --identity
node unreal/roadside/companion-check.cjs --identity
node unreal/roadside/companion-check.cjs --identity --quiet
node unreal/roadside/gpx-check.cjs --identity
node unreal/tarmac/review.cjs --identity --ui --full-station
node unreal/tarmac/review.cjs --identity --alpine
```

On the local 108.869 km Cape route, the packaged renderer generated all **851** overlapping 128 m sections. The independent plan-view audit checked 198,917 mapped wall segments against 54,434 road chords. The renderer excluded 173 building footprints. No retained mapped wall was within 7 m of the centreline. The separate heritage-envelope check measured the closest approach at Muizenberg station, 8.6 m.

These checks cover route clearance and mesh generation. A tree or hillside can still obscure a view. Imported routes and different map versions need their own checks.

## Offline comparisons

Keep 10.5 available. Set `FFMPEG` to an executable with libass and libx264. The film uses simultaneous framing of two separate full-route simulations. The camera, course position, weather and light match at the start of each pair. The simulated riders may move slightly differently between runs.

```powershell
node unreal/tarmac/review.cjs --identity --before --movie --native
node unreal/tarmac/review.cjs --identity --movie --native
node unreal/tarmac/review.cjs --identity --tour
$env:STREET_STOPS='26240,9598,54'
node unreal/tarmac/review.cjs --identity --scout-streets
node unreal/landscapes/showcase.cjs --identity
node unreal/roadside/tour.cjs --identity
node unreal/roadside/check-viewers.cjs --identity
node unreal/tarmac/movie.cjs --identity
./unreal/roadside/desktop.ps1 -Identity
./unreal/roadside/clean-review.ps1 -Identity
./unreal/clean-local.ps1 -IdentityOnly
```

The last two commands preview the temporary recordings and compiler outputs eligible for cleanup. Add `-Apply` after verifying the installed copies.

## Sources

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. See [Living Streets](../streets/README.md#sources) for earlier route, terrain and material credits. Personal routes, map extracts, derived attributes, diagnostic files and builds stay local.

The brick arcade and clock tower draw on [South African History Online’s station history](https://sahistory.org.za/place/railway-station-muizenberg). The cottage draws on [SAHRA’s account of Het Posthuys](https://www.sahra.org.za/Wordpress/wp-content/uploads/2020/01/SAHRA-Properties-Booklet.pdf#page=9). The gateposts reference [the Boshof Gates drawing in the SANParks archive](https://www.sanparks.org/wp-content/uploads/2021/12/annexureb_part_1-1.pdf#page=25). The three figures follow [the description of the Cenotaph](https://en.wikipedia.org/wiki/The_Cenotaph%2C_Cape_Town). Green Point’s diagonal stripes follow [the City of Cape Town coastal guide](https://resource.capetown.gov.za/documentcentre/Documents/Graphics%20and%20educational%20material/CCT_Beaches_-_a_diversity_of_coastal_treasures_2009.pdf#page=51).
