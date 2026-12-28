# Switchback Reality 10.1 · Tarmac

A Windows renderer update for the [Meridian companion](../meridian/README.md). The Android app can keep using the same host protocol. Either host can run on its own. Close the other host first.

![Cape Town from the old and new rider cameras above a low view across the road at Chapman’s Peak](../../docs/tarmac101.jpg)

Both upper panels use the same road position, lens and daylight setting. Meridian is on the left. Tarmac is on the right. The bottom panel shows the fork camera.

## Try a short ride

In the Windows release folder, open **1 - PC demo**. When the stream connects, choose a road on **Ride**, choose the camera and weather, then select **Start 500 m demo**. The buttons use the nearest elevation samples, so distance can differ by a few metres. The full route library remains available below. For trainer rides open **2 - Phone host** and pair from the existing Meridian app on your trusted home network. The new selector and fork camera are available on the Windows viewer.

| Section | Start | What to look for |
| --- | ---: | --- |
| Chapman’s Peak | 80 km | Low sun across the coarse stones and the crown of the road |
| Cape Town | 0.12 km | Lane repairs, weathered paint and wet reflections in rain |
| Passo dello Stelvio | 11.48 km | The texture under the wheel through a sustained gradient |

**Compare.html** is a self-contained slider with four pairs of 1080p frames. **Tarmac.mp4** is a silent side-by-side ride followed by low camera shots. Both use the local Unreal stream. Weather and moving objects can differ slightly between runs.

## What the surface represents

The Cape and generic GPX mesh builders share one road profile. Lateral slopes are 1.5% outside a narrow flat crown. The main rider stays on the original surveyed line. Rider bases and paint follow the surface. This cosmetic crossfall does not change the longitudinal grade, speed solver, resistance commands or power recording.

The shader projects the scans in metres. It rotates and offsets samples at the vertices of a triangular grid, then blends colour, normal and surface properties with the same weights. Explicit texture gradients select appropriate detail at oblique viewing angles. Mapped road classes influence wear. Mapped gravel suppresses the regular longitudinal markings. Rain changes roughness and pools in low-looking patches, with screen-space reflections in the standard preset. Eco disables those reflections. The viewer needs no external texture service during a ride.

The scans are representative of materials. Local road data does not identify the actual cracks, drain covers, patches, surface condition or water depth. Lane widths, surface details, vegetation and surrounding buildings remain illustrative. Screen-space reflections can miss objects outside the view. The 1,024 m local road coordinate repeats some repairs. Coverage depends on the map data, and the app can still fall back to generated scenery.

## Local build

Use the existing [Meridian build and terrain setup](../meridian/README.md) on Windows, including its staged project, runtime and desktop assets, the Atlas65 shader sources, Unreal 5.9 with Python support, Node, Playwright Core, Chrome and Python 3. The private GPX, map packs, installed engine, cooked packages and binaries stay local. The first personal build downloads nine image maps. Rebuild with `-Offline` to reuse the verified copies. The local project remains separate under `out/Tarmac`.

```powershell
./unreal/tarmac/build.ps1
node --test unreal/tarmac/tarmac.test.cjs
node unreal/meridian/sweep.cjs --tarmac --audit
node unreal/meridian/sweep.cjs --tarmac
node unreal/tarmac/review.cjs --ui --sample
```

The review uses disposable desktop profiles on loopback. Close any running host before each command. The optional capture uses current Chrome with [encoded transforms](https://developer.mozilla.org/en-US/docs/Web/API/RTCRtpScriptTransform) and PyAV to remux only the local demo video, preserving RTP timestamps. Without `--native`, the review uses the browser recorder. Set `FFMPEG` to an FFmpeg executable with libx264, VP8 and libass.

```powershell
python -m pip install --target out/TarmacReview/deps "av>=14,<18"
node unreal/tarmac/review.cjs --before --movie --native
node unreal/tarmac/review.cjs --movie --native
node unreal/tarmac/movie.cjs
node unreal/tarmac/showcase.cjs
./unreal/tarmac/desktop.ps1
./unreal/clean-local.ps1 -TarmacOnly
```

The cleanup command previews compiler outputs. Add `-Apply` to remove matched files after closing renderers and builds. Use `./unreal/tarmac/clean-review.ps1` to preview temporary video takes. Add `-Apply` to discard those takes after the desktop copies pass hash checks.

## Validation and credits

The local Cape course streamed all 851 sections. The clearance audit checked mapped building walls against the sampled route. After 173 building exclusions it found none within 7 m. This check cannot certify every object, ride line or other GPX. The desktop demo tests use simulated telemetry. Hardware validation requires a ride on the trainer.

The materials use Poly Haven’s [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Asphalt 04](https://polyhaven.com/a/asphalt_04) and [Gravelly Sand](https://polyhaven.com/a/gravelly_sand), available under [CC0](https://polyhaven.com/license). The fetch script is for the personal build. See [Meridian data credits](../meridian/README.md#data-credits) for OpenStreetMap, WorldCover, Sentinel-2 and elevation sources.
