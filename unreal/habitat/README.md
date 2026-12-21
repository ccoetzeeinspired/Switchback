# Human & Habitat · Atlas 5.3

Start with the [ride guide](Ride%20guide.txt). This preview keeps 5.2 available. Ports 9597–9599 and package local.switchback.atlas53 are isolated from the earlier release.

The custom CPU rig in Riders.inl uses two-link solves with handlebar and pedal targets. Hinge rings blend between limb directions. This remains a generated body, with no external character skeleton or motion capture. The numerical tests sample limb reach and knee continuity. Motion blur, occlusion and joint appearance need the rendered side camera.

The waterfront is an interpretation assembled in road coordinates. Promenade.inl uses the terrain grid to choose the seaward side. Balconies.inl adds near-field façade depth to mapped footprints. The same imagery, maps and licence terms as [Atlas 5.2](../earth/README.md) apply. The [Italian stone pine](https://mint.gg/free-3d-models/italian-stone-pine-tree) by Mint is CC0, simplified and baked to vertex colours. The pine replaces selected inland trees. Palms remain on the Atlantic shore.

## Build

Use the Atlas 5.2 toolchain and data from the repository root. Place the original Mint GLB in out/assets53/pine.glb. The converter checks its exact hash.

```powershell
New-Item -ItemType Directory -Force out/Atlas53/Saved
Copy-Item out/Atlas52/Saved/*.bin,out/Atlas52/Saved/earth.rgb out/Atlas53/Saved
python unreal/earth/palm.py --pine
./unreal/habitat/build.ps1
./out/HabitatRuntime/apk.ps1
node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/habitat/*.test.cjs
node unreal/habitat/ui.cjs
./unreal/habitat/check.ps1 -Sweep
```

For captures start Launch.cmd with stdout redirected to unreal/habitat/host.log. Keep that temporary pairing log private. In another terminal run the following commands.

```powershell
node unreal/habitat/showcase.cjs --hd --districts --quick
node unreal/habitat/showcase.cjs --hd --video --start=105600
node unreal/habitat/showcase.cjs --hd --button
Copy-Item unreal/habitat/motion.html out/habitat-review/
```

Transcode out/habitat-review/after/ride.webm to Atlas.mp4 in out/habitat-review at 60 fps. Keep the matching 5.2 captures and MP4 in out/earth-review. The comparison page synchronizes the videos by elapsed time. The two simulations do not share camera or crank state.
