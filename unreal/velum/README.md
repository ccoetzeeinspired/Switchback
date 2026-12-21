# Vélum 6.1 · Chapman’s Peak

[Ride guide](Ride%20guide.txt) · [Atlas 6.0 requirements and credits](../summit/README.md)

This preview uses ports 9797–9799 and Android package local.switchback.atlas61. The companion exchanges the same 200-byte motion packet with the host. Camera IDs 6, 7 and 8 select lead, crane and wheel. The Sunset director is optional and runs against active ride time. The default showcase spans kilometres 83.2–85.2 of the forward Cape route.

The head and torso use hand-shaped half-section control meshes that are mirrored and deformed on the CPU. The existing two-link pedal and arm solves still drive the limbs. This is a hybrid model with no imported skeletal character. Rock seams, vegetation and light are artistic interpretations. Neither the course heights nor the trainer-control protocol was changed.

## Build

Use the Atlas 6.0 tools, map data and 5.3 asset licences. Run from the repository root in PowerShell.

```powershell
New-Item -ItemType Directory -Force out/Atlas61/Saved
Copy-Item out/Atlas60/Saved/*.bin,out/Atlas60/Saved/earth.rgb out/Atlas61/Saved
./unreal/velum/build.ps1
./out/VelumRuntime/apk.ps1
node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/velum/*.test.cjs
node unreal/velum/ui.cjs
./unreal/velum/check.ps1 -Sweep
```

## Benchmarks and films

Close test hosts between phases. The benchmark uses an isolated, local Chrome profile. A synthetic field moves at 10 m/s, four riders in front, at fixed cadence and with a scheduled camera, lighting and weather. It never starts a trainer session. The 6.0 comparison uses the packaged 6.0 host. Actual video arrival time, animation phases and environmental noise vary. These are short WebRTC presentation measurements, not GPU profiling.

Run ./unreal/velum/baseline.ps1 with the 6.0 host closed. Then start ./unreal/velum/Launch.cmd with stdout redirected to unreal/velum/host.log. Never publish host logs, which contain temporary pairing codes. In a separate terminal run

```powershell
node unreal/velum/benchmark.cjs
node unreal/velum/showcase.cjs --hd --video --cinema --opening --start=79500
node unreal/velum/showcase.cjs --hd --video --cinema --start=83200
node unreal/velum/showcase.cjs --hd --districts --quick
node unreal/velum/showcase.cjs --hd --video --start=105600
node unreal/velum/showcase.cjs --hd --button
```

In out/velum-review, transcode after/opening.webm to West.mp4, after/cinema.webm to Chapman.mp4 and after/ride.webm to Atlas.mp4. Use H.264 at 60 fps, stereo AAC and faststart. Keep out/summit-review for the earlier captures. Run node unreal/velum/cinema.cjs and node unreal/velum/review.cjs before opening out/velum-review/cinema.html. The director films use the course from each starting station and stop recording before the end. Chapters use one-second samples and may differ slightly from the first rendered frame of each shot.
