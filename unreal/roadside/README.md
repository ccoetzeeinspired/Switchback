# Switchback Reality 10.2 · Roadside

Roadside is the Windows Unreal renderer and demo viewer for the existing [Meridian companion](../meridian/README.md). It keeps the previous ride and trainer protocol. Use one host at a time.

![The Stelvio approach with Tarmac on the left and Roadside on the right, above Chapman’s Peak from the right verge camera](../../docs/roadside102.jpg)

## Take a look

The local release folder contains three standalone previews. **Roadside.mp4** is a 34-second silent comparison of the live Unreal streams. The first four scenes use the same start, lens, weather and crop on both sides. The rides run separately, so the moving subjects can differ. The last three clips use the new cameras.

**Compare.html** lets you move the split across five pairs of frames at fixed route positions. Choose **Hairpin** to see the bend at 11.855 km on Stelvio. **Cape Tour.html** has 14 rider views from kilometre 0.12 to kilometre 108 with elevation and gradient. Use the arrow keys or the thumbnails.

## Ride a section

1. Open **1 - PC demo** and wait for the viewer to connect.
2. On **Ride**, choose one of the three cards, or load a GPX and expand **Choose a start on your route**.
3. Type a starting kilometre or move the slider. The readout shows the actual start, end, length and starting grade after rounding to the route samples. The slider uses the full source route behind the current section.
4. Pick the camera and weather, then press **Start 500 m demo**. Try the right verge at Chapman’s Peak and the left verge on Stelvio. The control is for simulated desktop rides. A GPX can be used without a downloaded map pack.
5. Close the host with **Q** then **Enter**. To use the trainer, start **2 - Phone host** instead and pair the existing Android app on a trusted local network. The phone controls the KICKR and sensors. The new camera selectors and section picker are desktop controls.

## How it works

The road builders share the surface shader, furniture and plant library. A local seed gives each two-metre span stable placements across 128 m tile changes. The worker prepares transforms, tests the footprint of each plant or rock against the sampled route and submits the accepted tile to the game thread. Twelve instanced meshes share eight model materials. A second UV channel encodes flexibility from root to tip. Distance limits and separate budgets keep the dense details near the camera.

Street, bridge and terrain data guide the choice of kerbs, grates, steel rails, stone parapets, retaining walls and scrub. Where that data is missing, the renderer uses simpler defaults. Road signs, pavement, vegetation, cliffs and structures remain reconstructions. Even with a terrain pack the scene cannot establish the actual condition of a particular road.

On imported mountain routes the road edge checks the nearest neighbouring branch and where adjacent cross sections intersect. The inside edge can narrow past the rider line. Extra triangles distribute the grade around a tight apex, and the shoulder meets the terrain grid instead of extending down through the next leg. The GPX distances, elevations, rider physics and trainer commands are unchanged.

The host publishes complete route files by renaming a temporary file. The desktop simulator waits for its own profile acknowledgement, even without an imagery or road pack. Cold preview loads can wait up to 12 seconds while control acknowledgements continue. In-ride freshness checks and the existing pause on stream loss remain in effect.

## Rebuild locally

Use a working local [Tarmac](../tarmac/README.md) project, its original scan cache, runtime, course packs and viewer. The private GPX, downloaded maps and Unreal installation are local prerequisites. The public repository contains the build scripts, tests and a few compressed previews. This build used Windows, Unreal Engine 5.9, Blender 4.5, MSVC, Python 3 and Node. Set `SWITCHBACK_ENGINE` to the Engine directory and `BLENDER` to the executable if installed elsewhere. The scripts use the previous SDK locations by default.

```powershell
./unreal/roadside/build.ps1
node --test unreal/roadside/roadside.test.cjs
node unreal/meridian/sweep.cjs --roadside --audit
node unreal/meridian/sweep.cjs --roadside
node unreal/roadside/gpx-check.cjs
node unreal/roadside/companion-check.cjs
node unreal/tarmac/review.cjs --roadside --ui --sample
```

Set `CXX` to a C++17 compiler to run the standalone geometry assertions if `cl.exe` is outside PATH. The other tests use the installed local runtime. The live checks use Chrome and playwright-core with a disposable profile on loopback. Run them sequentially with all other hosts closed.

For the optional movie, use the [Tarmac capture dependencies](../tarmac/README.md), including PyAV and FFmpeg with libass. Set `FFMPEG` to the executable path if needed. The capture records local H.264 packets with original timestamps. The movie is encoded at 60 fps without motion interpolation.

```powershell
node unreal/tarmac/review.cjs --roadside --before --sample
node unreal/tarmac/review.cjs --roadside --before --movie --native
node unreal/tarmac/review.cjs --roadside --movie --native
node unreal/tarmac/review.cjs --roadside --tour
node unreal/roadside/tour.cjs
node unreal/tarmac/movie.cjs --roadside
node unreal/tarmac/showcase.cjs --roadside
node unreal/roadside/check-viewers.cjs
./unreal/roadside/desktop.ps1
./unreal/clean-local.ps1 -RoadsideOnly
./unreal/roadside/clean-review.ps1
```

The last two commands preview removable compiler outputs and intermediate recordings. Add `-Apply` to each after verification. Large, fixed inputs are shared with Tarmac where the filesystem supports hard links. Each release has its own writable host files.

## Checks and sources

The local Cape traversal built all 851 sections of the 108.87 km profile. The clearance check excluded 173 building footprints and found no remaining mapped walls inside the seven-metre check radius. This checks the mapped building set. It does not guarantee visual clearance of every object on every GPX. The gallery samples 14 distinct views. A separate simulated ride used a generated GPX outside the installed map packs. The existing Meridian web companion streamed a 720p loopback demo after cleanup. These checks used a desktop browser. Android, local Wi-Fi and physical trainer behaviour still need a ride test.

Poly Haven supplies the [CC0 assets](https://polyhaven.com/license). The four surface sets are [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02), [Rock Wall 08](https://polyhaven.com/a/rock_wall_08), [Rock Face 03](https://polyhaven.com/a/rock_face_03) and [Sparse Grass](https://polyhaven.com/a/sparse_grass).

The model library uses [Wild Rooibos Bush](https://polyhaven.com/a/wild_rooibos_bush), [Crystalline Iceplant](https://polyhaven.com/a/crystalline_iceplant), [Namaqualand Rocks 01](https://polyhaven.com/a/namaqualand_rocks_01), [Namaqualand Boulder 03](https://polyhaven.com/a/namaqualand_boulder_03), [Bermuda Grass](https://polyhaven.com/a/grass_bermuda_01), [Medium Grass](https://polyhaven.com/a/grass_medium_01), [Shrub 03](https://polyhaven.com/a/shrub_03) and [Fern 02](https://polyhaven.com/a/fern_02).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [Meridian](../meridian/README.md) for the terrain and imagery sources and [Tarmac](../tarmac/README.md) for the asphalt and gravel materials.
