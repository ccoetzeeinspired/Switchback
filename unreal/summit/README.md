# Atlas 6.0 preview · Summit

The [ride guide](Ride%20guide.txt) covers the two desktop films and Android companion. This preview uses ports 9697–9699 and package local.switchback.atlas60. The existing signed app, maps and tools for [5.3](../habitat/README.md) remain separate. Its asset licences and the [5.2 map credits](../earth/README.md) still apply.

## Changes

- A moving origin for the group gives Unreal a rigid velocity between frames. The animated rider is still generated. Limbs and rims do not have independent per-vertex velocities. Camera changes mark a cut.
- Local course gates, mapped coastline smoothing and shoreline foam are visual only. The riding elevation profile and trainer control paths are unchanged.
- Director and 100 m terrain cues are opt-in. The camera schedule uses active ride time.
- The Cape Tour card merges distances from saved rides by log mode. It matches the start, midpoint and end against the original course. Transfers need a course and coordinates. Imported rides use their last available sample. Progress only exists in the log on this installation.

## Build and verification

From the project root with the 5.3 Unreal and Android toolchains and data available, run

```powershell
New-Item -ItemType Directory -Force out/Atlas60/Saved
Copy-Item out/Atlas53/Saved/*.bin,out/Atlas53/Saved/earth.rgb out/Atlas60/Saved
./unreal/summit/build.ps1
./out/SummitRuntime/apk.ps1
node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/summit/*.test.cjs
node unreal/summit/ui.cjs
./unreal/summit/check.ps1 -Sweep
```

For the local comparison, start Launch.cmd with stdout redirected to unreal/summit/host.log. This temporary log contains the pairing code and must stay private. Run these captures from another terminal.

```powershell
node unreal/summit/showcase.cjs --hd --districts --quick
node unreal/summit/showcase.cjs --hd --video --start=105600
node unreal/summit/showcase.cjs --hd --button
node unreal/summit/showcase.cjs --hd --video --cinema --start=80300
```

Transcode after/ride.webm and after/cinema.webm in out/summit-review to Atlas.mp4 and Chapman.mp4 respectively in that folder. Use 60 fps H.264 and AAC. Retain out/habitat-review for comparisons. Run node unreal/summit/cinema.cjs and node unreal/summit/review.cjs. Open out/summit-review/cinema.html. Shot labels reflect sampled camera selections and may lead or trail the stream by about a second.
