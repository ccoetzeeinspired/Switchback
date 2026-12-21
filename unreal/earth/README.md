# Atlas 5.2 · Cape Peninsula

See [Ride guide](Ride%20guide.txt) for the desktop and Android flow. This experiment stages a separate build over the Atlas 5.1 source overlays, uses ports 9497–9499 and keeps local generated data under out/. Preserve that directory when using shortcuts. The APK contains the companion only.

## Rebuild from the repository root

Use the existing Atlas Windows toolchain, Unreal 5.9 with Python enabled, Node, Playwright with Chrome, and the Android SDK for packaging. Start with the Atlas 5.1 peninsula grid, line.js and district captures. Python needs osmium, rasterio, numpy, Pillow and fast-simplification 0.2.0. Put the source palm in out/assets52/palm.glb as described in palm.py.

```powershell
New-Item -ItemType Directory -Force out/Atlas52/Saved
Copy-Item out/Atlas51/Saved/peninsula.bin out/Atlas52/Saved/
python unreal/earth/satellite.py
python unreal/earth/streets.py
Copy-Item out/map52/streets.bin out/Atlas52/Saved/
python unreal/earth/palm.py
./unreal/earth/build.ps1
./out/EarthRuntime/apk.ps1
node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/earth/staged.test.cjs
node unreal/earth/ui.cjs
./unreal/earth/check.ps1 -Sweep
```

Run check.ps1 without switches for a stream interruption test and tour. Wait for the previous host to close first. For matched stills run Launch.cmd with stdout redirected to unreal/earth/host.log, then run `node unreal/earth/showcase.cjs --hd --districts --quick`. The local log contains the temporary pairing code. Keep it private. The comparison uses out/atlas-review/after and out/earth-review/after. Record with `node unreal/earth/showcase.cjs --hd --video --start=105600` and transcode after/ride.webm to out/earth-review/Atlas.mp4 for the gallery.

## Sources and limits

* Buildings and roads © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, via [BBBike Cape Town](https://download.bbbike.org/osm/bbbike/CapeTown/). The local extract covers part of the course. Keep the derived map database separate and observe ODbL when distributing it. Heights and widths fall back to estimates. Roofs, façades, side roads and placements are approximations. The GPX controls riding and the map adds scenery.
* Modified Copernicus Sentinel data (2021) from [ESA WorldCover annual composites](https://registry.opendata.aws/esa-worldcover-vito-composites/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reprojected, exposure adjusted and sampled over the Atlas terrain. The same elevation and GPX licensing notes as Atlas 5.1 apply.
* [Mint palm](https://mint.gg/free-3d-models/palm-tree), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Source-specific GLB reader, sampled vertex colours and simplified geometry. Placement is illustrative.

## Next geometry experiment

Keep the course centreline and elevation independent from visual assets so a new model cannot change resistance. Start with a single authored Sea Point block. Use static mesh instances for repeated trees and façades and compare against the same station in this gallery. Check road clearance, contact with sloped terrain and frame times before extending coverage.

For the rider, bind a skinned cyclist to a skeleton with crank-driven foot targets and fixed handlebar grips. Compare captured side views over a full pedal cycle at several cadences. Inspect shoes, jaw, elbows and wheel trails in the local render and the received stream separately. The current rider still uses procedural meshes and temporal smoothing.
