# Reality 10.3 · Living Landscapes

![Atlantic promenade before and after, above a ride under the trees at kilometre six](../../docs/landscapes103.jpg)

On the PC, open **1 - PC demo** and wait for the video. Choose **Under the pines** for a chase camera, **Atlantic coast** for palm shadows across the road or **Open country** to see the distant slopes. The original Cape Town, Chapman’s Peak and Stelvio sections are still available. Each starts about 500 metres of simulated riding. You can pick another starting point on any loaded route with enough samples.

For a connected ride, use **2 - Phone host** with the existing Android companion. The PC renders the scene. Your phone runs the ride, connects to the KICKR and records the session. The [local guide](Start%20here.txt) covers pairing, saving an early finish and reviewing a private diagnostics file in Ride Lab. The six demo cards live in the Windows viewer.

## How a route becomes a landscape

* **Trees** come from six Blender models with separate wood and leaf meshes. A matched pair uses the same origin, scale and orientation. Branches carry curved, masked sprays of foliage. Roots follow the ground, while flexible tips move with the wind. Land cover and deterministic seeds drive placement. Low branches get additional space at nearby road bends.
* **Hills** share vertices across neighbouring triangles. Slopes use both adjacent height samples, weighted for the changing distance between them. The Cape grid keeps its eight-metre centre and extends 10.72 km from the tile centre. The inland grid keeps its four-metre centre and extends 7.392 km. Those numbers describe the mesh. Available elevation data determines the detail that can be recovered.
* **Rock and grass** follow slope, surface colour and local exposure. Material detail fades with distance, retaining the underlying survey colour where imagery is available. Imported routes without a pack keep their GPX profile and receive generated surroundings.
* **Buildings** use measured footprint edges to divide walls into complete window bays. Shaders add glazing, window recesses, blinds, plaster and changing reflections. Nearby buildings also get projecting trim, shopfronts and balcony details. A secondary road running parallel inside the planted verge is suppressed while crossing streets can remain visible.

The scene is a reconstruction. Trees, window types and individual roadside objects are illustrative. Aerial colours and measured footprints do not describe what a camera would see at street level. Ridge shape, short roads, tree placement and building alignment can still be imperfect.

![A synthetic GPX test outside the installed survey area](../../docs/landscapes-gpx.jpg)

This 2.2 km test track sits outside the installed packs. The road follows the GPX samples. The surrounding hills and forest use the generated fallback and do not represent the actual location.

## What we checked

The renderer generated all 851 sections of the 108.87 km Cape Town route, including the final partial section. The offline wall audit checked 198,917 edges across 26,031 mapped buildings. The renderer excluded 173 buildings and left no mapped walls inside the seven-metre check radius. This checks the footprint data only. It cannot detect every visible overlap in a reconstructed scene.

All six presets started in the PC viewer. During the woodland demo, the test monitored the stream from 3.1 m to 497.3 m of a 499.9 m section. The local browser presented 59.9 frames per second on average with no failed stream checks. This is a single run on the development PC.

The [desktop review](Start%20here.txt) includes 14 Cape stops, five matched comparison views and a 34-second film from the local Unreal stream. The live browser runs and Ride Lab trace tests use simulated input. They do not measure Android Wi-Fi performance or the KICKR's physical response.

## Local build

This is a source overlay on the working [Roadside 10.2](../roadside/README.md) local installation. Its generated project, scan cache, course packs, runtime and client must already be present. The private GPX, Unreal installation, downloaded textures, compiled game and ride logs stay local. The build uses Unreal Engine 5.9 on Windows, Blender 4.5, Python 3, MSVC and Node. Set `SWITCHBACK_ENGINE` and `BLENDER` for custom paths. The first build fetches the small allowlist of material maps. Subsequent builds can use `-Offline`.

```powershell
./unreal/landscapes/build.ps1
node --test unreal/landscapes/landscapes.test.cjs
node unreal/meridian/sweep.cjs --landscapes --audit
node unreal/meridian/sweep.cjs --landscapes
node unreal/roadside/gpx-check.cjs --landscapes
node unreal/roadside/companion-check.cjs --landscapes
node unreal/tarmac/review.cjs --landscapes --ui --full-avenue
```

The capture tools use Chrome, Playwright, the local WebRTC host and FFmpeg with libass. Set `FFMPEG` to its executable. Run the jobs sequentially with the phone host closed. The first two commands record local video from the stream. They never record the desktop or microphone.

```powershell
node unreal/tarmac/review.cjs --landscapes --before --movie --native
node unreal/tarmac/review.cjs --landscapes --movie --native
node unreal/tarmac/review.cjs --landscapes --tour
node unreal/tarmac/movie.cjs --landscapes
node unreal/landscapes/showcase.cjs --landscapes
node unreal/roadside/tour.cjs --landscapes
node unreal/roadside/check-viewers.cjs --landscapes
./unreal/roadside/desktop.ps1 -Landscapes
./unreal/roadside/clean-review.ps1 -Landscapes
./unreal/clean-local.ps1 -LandscapesOnly
```

The final two commands preview the disposable takes and compiler outputs. Add `-Apply` after verifying the desktop copies. The build shares immutable inputs with 10.2 where possible. Route files, settings, logs and staged executables stay separate.

## Sources

The custom tree meshes use [Poly Haven](https://polyhaven.com/license) materials from [Pine Tree 01](https://polyhaven.com/a/pine_tree_01), [Fir Tree 01](https://polyhaven.com/a/fir_tree_01), [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree), [Island Tree 02](https://polyhaven.com/a/island_tree_02) and [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark). The terrain and buildings add [Rocky Terrain 03](https://polyhaven.com/a/rocky_terrain_03) and [Grey Plaster 02](https://polyhaven.com/a/grey_plaster_02). The fetcher checks the advertised sizes and checksums before import.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The local packs use Copernicus DEM and [ESA WorldCover](https://esa-worldcover.org/en/data-access). Existing packs, course data and earlier scans retain the attributions in the corresponding [Meridian](../meridian/README.md) and [Roadside](../roadside/README.md) notes.
