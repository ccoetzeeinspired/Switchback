# Project Horizon

An experimental Windows Unreal renderer and Switchback Android companion. The GPX and elevation data drive the ride. Cliffs, vegetation, clouds, road wear, sea and sun are procedural approximations. The showcase covers km 80–81 of the 2025 Cape Town Cycle Tour, rounded to the nearest GPX samples.

## Ride

Open Launch.cmd on the PC. Use a trusted network. The host accepts a single viewer on TCP 9099. Unreal signalling and motion stay on loopback at 9098 and 9097. For a PC demo type D and press Enter once Unreal connects. For Android install Switchback-Horizon.apk alongside Pass, open Ride and enter the displayed address and code. Select Load showcase and check your trainer settings before starting. Use Start demo without a trainer. Q and Enter stops the host. Use Launch.cmd --720p for a lower resolution.

The separate Android app has independent settings and history. The PC renders while the companion handles the training session. Optional ambience uses Web Audio during streamed rides. A working graphics preview does not validate trainer behaviour.

## Rebuild from the repository root

Use the same Windows Unreal, Java, Android and Node prerequisites as Pass. Stop the Horizon host first. The overlay is staged in out/Horizon. Generated files in out are disposable and are never the source of edits.

    powershell -ExecutionPolicy Bypass -File unreal/horizon/build.ps1
    powershell -ExecutionPolicy Bypass -File out/HorizonRuntime/apk.ps1
    node unreal/horizon/ui.cjs

To rebuild just the companion, run node unreal/horizon/prepare.cjs --client before the APK step. The host uses the staged companion under out/horizon-client and the matching executable in out/Horizon/Saved/StagedBuilds.

## Capture

For local tests start node out/HorizonRuntime/host.cjs --ride --hd and redirect stdout to unreal/horizon/host.log. This log includes the temporary pairing code. Keep it private. With no other viewer connected run these separately.

    node unreal/horizon/showcase.cjs --hd --button
    node unreal/horizon/showcase.cjs --hd --tour
    node unreal/horizon/showcase.cjs --hd --video --start=80300

Results appear under out/horizon-review/after. Use --base --hd --tour against Pass with its own unreal/host.log to capture the before folder. Copy review.html into out/horizon-review as index.html and transcode after/ride.webm to Horizon.mp4 there. Compare the unrecorded club ride and aerial tour separately. PNG encoding and recording can slow the viewer. FPS measures Chrome video presentation callbacks on the local machine, independent of Android performance or Wi-Fi latency.
