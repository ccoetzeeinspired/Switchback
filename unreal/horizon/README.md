# Project Horizon 4.4 RC1

An experimental Windows Unreal renderer and Switchback Android companion. The GPX and elevation data drive the ride. Cliffs, vegetation, clouds, road wear, sea and sun are procedural approximations. The showcase covers km 80–81 of the 2025 Cape Town Cycle Tour, rounded to the nearest GPX samples.

## Ride

Open Launch44.cmd on the PC. Use a trusted network. The host accepts a single viewer on TCP 9199. Unreal signalling and motion stay on loopback at 9198 and 9197. For a PC demo type D and press Enter once Unreal connects. For Android install Switchback-Horizon44.apk alongside Pass and the 4.0 preview, open Ride and enter the displayed address and code. Select Load showcase and check your trainer settings before starting. Use Start demo without a trainer. Q and Enter stops the host. Use Launch44.cmd --eco for 720p with reduced shadow range or --ultra for fixed 1080p. Adaptive 1080p is the default. It adjusts internal render scale between 70 and 100 percent over three-second windows. The older Launch.cmd remains for installations with the 4.0 build.

Light and weather cycles are optional. Choose a starting condition and a period on the connected Ride panel. Fixed holds the selected setting. A change during a ride blends over six seconds. Pausing stops the cycle. Audio is synthesised in the companion when ride sounds are enabled. The freehub is triggered by coasting telemetry.

The separate Android app has independent settings and history. The PC renders while the companion handles the training session. Optional ambience uses Web Audio during streamed rides. A working graphics preview does not validate trainer behaviour.

## Rebuild from the repository root

Use the same Windows Unreal, Java, Android and Node prerequisites as Pass. Stop the Horizon host first. The overlay is staged in out/Horizon44. Generated files in out are disposable and are never the source of edits.

    powershell -ExecutionPolicy Bypass -File unreal/horizon/build.ps1
    powershell -ExecutionPolicy Bypass -File out/H44Runtime/apk.ps1
    node unreal/horizon/ui.cjs

To rebuild just the companion, run node unreal/horizon/prepare.cjs --client before the APK step. The host uses the staged companion under out/h44-client and the matching executable in out/Horizon/Saved/StagedBuilds.

## Test and capture

    node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/horizon/staged.test.cjs
    powershell -ExecutionPolicy Bypass -File unreal/horizon/check.ps1 -Sweep
    powershell -ExecutionPolicy Bypass -File unreal/horizon/check.ps1
    powershell -ExecutionPolicy Bypass -File unreal/horizon/check.ps1 -Endurance
    powershell -ExecutionPolicy Bypass -File unreal/horizon/check.ps1 -Record

Run checks individually after packaging. Wait for the renderer to close between runs. Each check starts a loopback host, uses Chrome and keeps its temporary code in the ignored host.log. Sweep loads all 128 m terrain sections of the full Cape route, advancing as each mesh is installed. It uses 720p. The normal run checks simulated interruption, viewer reconnection, a one-kilometre aerial tour and a nine-second group ride. The 95-second endurance check drives the light and weather clocks through dusk and rain, with audio and multiple cameras. The recording includes audio from the simulated ride only. Metrics are local Chrome presentation callbacks. Recording and PNG encoding have additional overhead.

Outputs are in out/h44-review/after. To compare, copy review.html into out/h44-review as index.html, add matching 4.0 stills under before, and transcode after/ride.webm to Horizon44.mp4. The Peloton view takes group-road.png and group-air.png in each version's folder. Use chase and high chase frames from the corresponding rides. Their riders and timestamps vary.
