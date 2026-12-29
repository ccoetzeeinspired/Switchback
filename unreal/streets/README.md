# Reality 10.5 · Living Streets

![The same Cape junction in 10.4 on the left and 10.5 on the right, with a golden hour ride below](../../docs/streets105.jpg)

## A 500 m ride

Open **1 - PC demo** from the 10.5 desktop folder. When the viewer connects, open **Ride**, pick **Living streets**, select **Rider’s eye** and **Scene light**, then press **Start 500 m demo**. The first three cards take you to different parts of the Cape Town Cycle Tour.

| Start | What to look for |
| --- | --- |
| Living streets, 30.778 km | Parked vehicles and side streets on the approach to a bend |
| Café strip, 25.716 km | Striped canopies, pavement tables and passing pedestrians |
| Sunset ride, 72.612 km | The group riding through a neighbourhood in late light |

**Atlantic coast** starts at 108 km. Choose Golden hour for a brighter look at the runners on the promenade. You can still choose a custom starting point on any rideable GPX and change the light, camera and weather.

For a quieter ride, close the host with **Q** and **Enter**, then start **Quiet - PC demo** or **Quiet - Phone host**. The extra vehicles, pedestrians, junction barriers and terraces are disabled. The course spectators, other riders, buildings, shopfronts and lighting stay in place.

## Ride on the trainer

Open **2 - Phone host** or **Eco - Phone host** and use the existing Android companion. The [desktop guide](Start%20here.txt) covers pairing and saving a private [diagnostic trace](../precision/README.md). The phone owns the trainer connection, measurements, simulated distance and grade. Street animation consumes position and time on the PC. It sends no control commands.

## How a street is assembled

* **Junctions.** The renderer projects nearby road segments into the local route frame. It checks the two sides independently, filters skew and nearby parallel roads, and considers incoming one-way direction where the map provides it. A painted crossing and barriers close the side street for the event. Approaching vehicles decelerate to a stop behind the crossing.
* **Space.** Each terrain worker records which two-metre sections actually have pavement. It reserves junctions first, then parking and terrace space, then continuous walking paths. It checks swept paths against nearby samples from the whole route, including other branches at bends. Building checks use the loaded footprint index.
* **Movement.** A distance clock drives each walker's stride, knee bend and counter-swing. Turns ease out and back in. Repeatable placement and a clock shared across chunks keep movement continuous as terrain streams in. Corner traffic keeps its arrival time until the course changes.
* **Appearance.** A dynamic mesh combines pedestrians and vehicles. Nearby cars have window seals, indicators, wheel spokes and mirrors. Tinted glass, paint and lights respond to the existing sky and weather. The extra shop signs follow the building footprint winding.

These are synthetic event scenes. Lane geometry, people, vehicles and shop identities are illustrative. The road data can be incomplete. The street pass requires a local roads layer and suitable paving. A GPX outside the installed maps still uses the existing generated scenery. Shortening or reversing a course can reshuffle details. Checks on buildings and motion envelopes cannot rule out every overlap, especially on steep terrain or in a side camera.

## Verification

The release sweep loaded all 851 sections of the 108.869 km Cape Town Cycle Tour. The terrain windows contained pedestrians in 493 cases, parking in 397, junctions in 239, queued traffic in 155 and terraces in 164. The windows overlap, so a single junction may contribute to several counts.

The separate clearance check compared 54,434 road segments with 198,917 walls from 26,031 buildings. Unreal excluded 173 buildings. No retained wall was within seven metres of the sampled centreline.

The C++ tests exercise stops, junction classification, route clearance, and walking and jogging at ten-millisecond intervals for ten minutes over 14 path lengths. Browser tests use simulated riding data and the local video stream. A physical trainer and the Android Wi-Fi path need a separate on-bike check.

All nine PC presets started at 1080p. The Living streets demo finished at 499.95 m. From 3.15 m to the finish, the local browser presented 59.8 frames per second on average and reported no lost connection during the periodic checks. A separate 2.2 km GPX outside the installed maps produced a 496 m playable section. The earlier companion viewer connected at 720p in both regular and quiet mode.

Unreal logged the same headless input and codec preference errors seen in 10.4 during startup. The connection went on to deliver H.264 in the local captures. These results describe one test PC and browser.

## Build and reproduce

This source overlay requires a working local [Atmosphere 10.4](../atmosphere/README.md) project, runtime, desktop viewer and private map packs. Use Windows, Unreal Engine 5.9, Visual Studio C++ build tools, Node and Python. Set `SWITCHBACK_ENGINE` to the Unreal Engine directory for a nonstandard installation. The packager shares immutable inputs where possible. Generated applications, personal courses and traces stay out of Git.

Run these commands in the repository root from a Visual Studio Developer PowerShell session. The browser checks use Chrome and the same Playwright and streaming dependencies as 10.4. Run only one host or renderer at a time.

```powershell
./unreal/streets/build.ps1
node --test unreal/streets/streets.test.cjs
node unreal/meridian/sweep.cjs --streets --audit
node unreal/meridian/sweep.cjs --streets
node unreal/roadside/companion-check.cjs --streets
node unreal/roadside/companion-check.cjs --streets --quiet
node unreal/roadside/gpx-check.cjs --streets
node unreal/tarmac/review.cjs --streets --ui --full-market
```

For the release film and offline comparisons, keep 10.4 installed. Set `FFMPEG` to an FFmpeg executable with libass and libx264. The capture harness checks the terrain section and decoded frames after each seek. The film captures use a simulated ride on the complete Cape course. Each camera starts ten metres before the target and records after it reaches the requested point. The film encoder checks distance, camera, light and weather for every take. A section cut in the demo can have extra spectators and its own start gate.

```powershell
node unreal/tarmac/review.cjs --streets --before --movie --native
node unreal/tarmac/review.cjs --streets --movie --native
node unreal/tarmac/review.cjs --streets --tour
$env:STREET_STOPS='30778,25716,72612-1'
node unreal/tarmac/review.cjs --streets --scout-streets
node unreal/tarmac/movie.cjs --streets
node unreal/landscapes/showcase.cjs --streets
node unreal/roadside/tour.cjs --streets
node unreal/roadside/check-viewers.cjs --streets
./unreal/roadside/desktop.ps1 -Streets
./unreal/roadside/clean-review.ps1 -Streets
./unreal/clean-local.ps1 -StreetsOnly
```

The last two commands preview cleanup. Add `-Apply` after checking the installed release to remove temporary takes and compiler outputs.

## Sources

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [Atmosphere](../atmosphere/README.md#sources) for the existing elevation, land cover, materials and route credits. The street models, shop lettering and animation are generated in this directory.
