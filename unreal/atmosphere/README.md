# Reality 10.4 · Atmosphere

![The same curve at Chapman’s Peak in Living Landscapes on the left and Atmosphere on the right, with a second view of a coastal road below](../../docs/atmosphere104.jpg)

## Take a short ride

Open **1 - PC demo**, wait for the video, and try **Chapman’s Peak** with **Rider’s eye**, **Day to dusk** and clear weather. The simulated 500 m ride begins in daylight. At the midpoint the road turns gold and by the finish the lamps are on. The light follows your distance, so pausing holds the time of day. The clouds and waves keep moving.

To compare a single view, try the fixed Daylight, Golden hour and Dusk options. **Scene light** uses the suggested light for that card. Try **Atlantic coast** for a fixed dusk view. It uses the current PC light for a custom section. Import a GPX and open **Choose a start on your route** to try another location.

To ride on the trainer, close other hosts, open **2 - Phone host** and connect the existing Android app. **Eco - Phone host** uses a lighter sky and a 720p stream. The phone still controls the trainer, records the ride and can [export a local trace](../precision/README.md). The short PC demos are simulations. See the [desktop guide](Start%20here.txt) for pairing and Ride Lab steps.

## What the renderer does

* A local generator combines periodic gradient and cellular noise. It packs 128 slices into one 8 MiB source texture with wrapped edge texels and the next slice in adjacent channels. Unreal imports the density table once in linear colour. The renderer needs no online weather service.
* Each view ray samples the cloud layer on concentric shells. Clipping the first and last steps to the cloud boundaries keeps adjacent rays aligned near the horizon. The shader estimates sunlight through the cloud with four extra samples where needed, or two in Eco. A thinner upper layer and dusk colours sit behind it.
* Shading on the road and terrain samples the moving cloud field along the solar direction. The water samples that field along a reflected ray. These are approximations of light transport. The direct light still comes from Unreal.
* Haze integrates over the height change between the eye and the terrain. The lowlands are denser than the mountain passes. Rock texture varies with height and horizontal position to reduce stretching on steep faces. A bounded smoothing pass can lower nearby road cuts in the Cape terrain mesh. It leaves the route profile and trainer targets alone.
* Long ocean swells use wavelengths of about 38 and 62 metres. Displacement fades out near the coast. A second set of shorter waves breaks up highlights, and foam follows a shoreline traced on the near terrain grid.

**Limits.** The sky is an artistic simulation. Solar position is controlled by the app and does not track astronomical time. The water model omits tide predictions and reflections of individual buildings. Cloud detail, shorelines, distant mountains and small roadside objects can still differ from the real location. Imported tracks outside the installed packs use generated surroundings.

## Check the build

The 108.87 km Cape Town sweep visits all 851 terrain sections, including the partial final section. The separate clearance audit checked 198,917 wall edges in 26,031 mapped buildings. It excluded 173 buildings, leaving zero mapped walls inside the 7 m road buffer. This checks the building data. It cannot rule out every visual overlap or object in a camera view.

Local tests cover the numerical volume, atlas borders, distance integration, wave timing and demo light controls. The demo tests exercise a real Windows render and a browser using simulated inputs. An imported 2.2 km test GPX outside the installed area produced a 496 m playable section.

The local 1080p browser test started all six presets. On the woodland demo it measured from 3.1 m to 497.3 m of a 499.9 m section. The stream averaged 59.8 presented frames per second during that sample. The light held during pause, resumed with distance, crossed golden hour and reached dusk. This single measurement is specific to the test PC and workload. Physical trainer resistance, Bluetooth data and Android Wi-Fi performance require an on-bike test.

## Build locally

This is a source overlay on a working [Living Landscapes 10.3](../landscapes/README.md) installation. Keep its generated project, map packs, scans, models, runtime and viewer in place. Unreal Engine 5.9 on Windows, MSVC, Node and Python 3 are required. Set `SWITCHBACK_ENGINE` if necessary. The local GPX, compiled application and ride traces stay outside Git.

```powershell
./unreal/atmosphere/build.ps1
node --test unreal/atmosphere/atmosphere.test.cjs unreal/tarmac/frames.test.cjs
node unreal/meridian/sweep.cjs --atmosphere --audit
node unreal/meridian/sweep.cjs --atmosphere
node unreal/roadside/gpx-check.cjs --atmosphere
node unreal/roadside/companion-check.cjs --atmosphere
node unreal/tarmac/review.cjs --atmosphere --ui --full-avenue
```

The review uses Chrome, Playwright, PyAV and FFmpeg with libass from the existing setup. Set `FFMPEG` to its executable. Close phone hosts and run the checks one at a time. The recorder uses the received H.264 demo stream and leaves out desktop capture and sound. The two releases use the same route stations, camera and light presets. Moving clouds, crowds and rider positions can differ between takes.

```powershell
node unreal/tarmac/review.cjs --atmosphere --before --movie --native
node unreal/tarmac/review.cjs --atmosphere --movie --native
node unreal/tarmac/review.cjs --atmosphere --tour
node unreal/tarmac/movie.cjs --atmosphere
node unreal/landscapes/showcase.cjs --atmosphere
node unreal/roadside/tour.cjs --atmosphere
node unreal/roadside/check-viewers.cjs --atmosphere
./unreal/roadside/desktop.ps1 -Atmosphere
./unreal/roadside/clean-review.ps1 -Atmosphere
./unreal/clean-local.ps1 -AtmosphereOnly
```

The last two commands preview cleanup. Add `-Apply` to remove the temporary takes and compiler files after validating the desktop copies. Installation keeps 10.3 runnable and shares immutable source assets where possible.

## Sources

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). For Copernicus DEM, ESA WorldCover, Poly Haven materials and existing route and map sources see [Living Landscapes](../landscapes/README.md#sources), [Roadside](../roadside/README.md) and [Meridian](../meridian/README.md). The atmospheric lookup texture is generated locally from code in this directory.
