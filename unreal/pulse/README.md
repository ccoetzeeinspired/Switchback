# Vélum 6.2 · Sea Point

[Ride guide](Ride%20guide.txt) · [Previous build and prerequisites](../velum/README.md) · [Map credits](../earth/README.md) · [Trees and asset licences](../habitat/README.md)

The 600 m showcase starts near kilometre 105.6. Broadcast follows moves in the simulated field and returns to your rider for the finish. The camera can cut to a rival even while your watts and position still refer to your own ride. Race radio and saved race traces work locally. The interactive film uses a separate recording and sampled telemetry, so small timing differences are possible.

The cyclists use a CPU-driven spine with weighted torso geometry, shaped heads, kit and articulated limbs. This is still a hybrid procedural model. Fine spokes and fast motion can show aliasing. The animated crowds and synthesised cheers are part of the presentation. The trainer control protocol is unchanged.

## Build on Windows

Use the [6.1 toolchain and local data](../velum/README.md). Start in the repository root with the 6.1 assets already generated. The project stages into out/Atlas62. The Android package is local.switchback.atlas62 and the host uses ports 9897–9899. Use a trusted LAN. Keep host logs private because they contain pairing codes.

```powershell
New-Item -ItemType Directory -Force out/Atlas62/Saved
Copy-Item out/Atlas61/Saved/*.bin,out/Atlas61/Saved/earth.rgb out/Atlas62/Saved
./unreal/pulse/build.ps1
./out/PulseRuntime/apk.ps1
node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/pulse/*.test.cjs
node unreal/pulse/ui.cjs
./unreal/pulse/check.ps1 -Sweep
./unreal/pulse/Launch.cmd
```

The sweep checks route streaming at intervals. A real ride is still needed to assess Bluetooth and trainer feel. The desktop films, APK and cooked Unreal build are local outputs. To inspect generated precompiled headers, run `./unreal/pulse/cache.ps1`. With the editor and compiler closed, add `-Clear` to remove only the listed generated headers. This can slow down the next compile.

## Local replay production

Close other hosts before running baseline.ps1 with the previous renderer installed. Then start Launch.cmd with output redirected to unreal/pulse/host.log. Use a second terminal for the following captures. Allow the viewer to disconnect between runs.

```powershell
node unreal/pulse/benchmark.cjs
node unreal/pulse/showcase.cjs --hd --video --final --start=105600
node unreal/pulse/showcase.cjs --hd --video --cinema --opening --start=79500
node unreal/pulse/showcase.cjs --hd --video --cinema --start=83200
node unreal/pulse/showcase.cjs --hd --districts --quick
node unreal/pulse/showcase.cjs --hd --video --start=105600
node unreal/pulse/score.cjs
node unreal/pulse/cinema.cjs
```

In out/pulse-review, transcode after/{final,opening,cinema,ride}.webm to Final.mp4, West.mp4, Chapman.mp4 and Atlas.mp4 respectively with H.264 and AAC. Use the clean Final.mp4 for replay.html. Burn race.ass into a separate copy for sharing. Save a frame from the sprint as sprint.jpg for start.html. Run `node unreal/pulse/review.cjs` to check playback. Comparisons also use the previous local films.
