# Switchback Pass • 3.0.0 RC1

Windows Unreal 5.9 host and a separate Android viewer built from the Switchback ride app. The phone owns distance, speed, recording, Bluetooth and trainer commands. Unreal follows the projected GPX centreline and elevation samples (up to 15,000) with a procedural fallback for routes without coordinates. In the Cape Peninsula it reads the bundled Copernicus and ESA WorldCover pack. Roadside detail, buildings, road width and the cut through the terrain are artistic approximations. The renderer streams a local section around the camera. Terrain transitions, intersections, tight turns and overpasses can have visible seams. A club race includes eight virtual rivals. Visible cyclists animate using the race simulation's position and cadence. The selected jersey, pacer and ghost also work in Unreal. Workouts remain standalone.

## Try the demo first

1. On a trusted home network, open Start Switchback.cmd. Wait for Unreal to connect. The packaged Windows renderer runs offscreen. To reduce bandwidth launch with `"Start Switchback.cmd" --720p` instead of the default 1080p. Keep the console open.
2. Open the companion APK or open ../out/pass/assets/index.html in Chrome on the PC. Only one viewer can connect at a time. Type D and Enter on the ready host to request a one-time local demo launch. The upgraded Pass APK installs over Pass alphas.
3. Under Ride, enter the displayed IPv4 address and 8-digit code in the Switchback Pass panel. Tap Connect to PC and wait for the ready message.
4. For the private Cape Town route choose Explore Chapman’s Peak under the preview. Use Road view, Fly over, Orbit (Rotate) and Tour to explore. Start here selects the remaining section. Choose Club race and Golden hour and press Start demo. Mist, rain and lighting are visual effects only. The frame counter measures video callbacks and round trip measures motion acknowledgement time, excluding video latency. For a short test leave the trainer disconnected and use Quick test, 3 × 50 m. Check live video and the transitions through 0%, −3% and +3%. Test disconnect by closing the host during a demo. Resume explicitly to use standalone graphics.
5. End the ride before closing the host. Q then Enter stops the signalling service. Unreal exits after about 12 seconds without a heartbeat. Wait for shutdown before starting again.

Android package local.switchback.pass has its own storage. Review your rider settings before pairing hardware and close any other trainer apps. Hardware, Android WebView and room-to-room networking still need validation. Camera during a ride cycles raised road, first-person and elevated views.

## Network and recovery

Use a trusted private LAN only. The code and motion/profile messages use plain WebSocket on TCP 8999. WebRTC carries the video directly. No public signalling, port forwarding or cloud relay is needed. Engine signalling on TCP 8998 and motion on UDP 8997 are loopback only. The host receives map geometry on preview and ride. Projected coordinates and elevation remain locally in out/PassAtlas/Saved/track.bin until overwritten. Restart after eight wrong codes. Windows firewall or guest Wi-Fi isolation can prevent a phone from connecting even when the desktop demo works.

The viewer checks frame callbacks and motion acknowledgements. A stale link pauses an active streamed ride and invokes the existing trainer reset path. Trainer control requires a fresh native session on each start or resume. Stale commands are rejected. Reset confirmation depends on the phone and Bluetooth still operating. A reset request alone does not confirm resistance was released. Frozen content inside otherwise valid new frames is not detected.

## Rebuild from the repository root

Use npm ci, npm run bundle, and create an empty assets/personal.js if no private route pack exists. Run unreal/package.ps1 with Visual Studio C++ tools and the installed UE 5.9 engine (override SWITCHBACK_ENGINE with the Engine directory). This generates the palette material and a Windows Development package in out/PassRelease. For editor iteration run unreal/build-atlas.ps1 then node unreal/host.cjs --ride --editor. Run unreal/companion.ps1 using the existing local SwitchbackSDK and personal signing key. This stages web assets under out/pass without modifying the standalone release.

Run `node --test engine.test.cjs pacing.test.cjs race.test.cjs unreal/*.test.cjs` for route, motion, physics, race, pacing and trainer guard tests.

For a loopback integration test, run node unreal/host.cjs --ride > unreal/host.log in cmd.exe, wait for Unreal, then run node unreal/probe.cjs from another terminal. Requires Chrome. The probe reads the fresh pairing code from the log, tests the actual stream, stops the video track, drops motion acknowledgements with a mock Android bridge, and writes screenshots to out/pass. For 1080p add --hd to both commands. With the private course installed, node unreal/endurance.cjs --capture tests a race, 33 course positions and continuous preview. It records video to out/pass/race.webm. Keep generated builds and logs private because they can contain course data or live pairing codes.
