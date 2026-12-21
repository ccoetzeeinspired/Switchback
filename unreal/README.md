# Switchback Pass • 3.0.0 alpha 1

Windows Unreal 5.9 host and a separate Android viewer built from the Switchback ride app. The phone owns distance, speed, recording, Bluetooth and trainer commands. Unreal renders a stylised coastal pass with procedural bends, using the route's elevation samples (up to 5,500). There is no geographic reconstruction or other riders in this prototype. Workouts remain standalone.

## Try the demo first

1. On a trusted home network, open Start Switchback.cmd. Wait for Unreal to connect. The engine runs offscreen. Keep the console open.
2. Open the companion APK or open ../out/pass/assets/index.html in Chrome on the PC. Only one viewer can connect at a time.
3. Under Ride, enter the displayed IPv4 address and 8-digit code in Unreal · PC link. Tap Connect to PC and wait for the ready message.
4. Leave the trainer disconnected and use Quick test, 3 × 50 m. Check live video and the transitions through 0%, −3% and +3%. Test disconnect by closing the host during a demo. Resume explicitly to use standalone graphics.
5. End the ride before closing the host. Q then Enter stops the signalling service. Unreal exits after about 12 seconds without a heartbeat. Wait for shutdown before starting again.

Android package local.switchback.pass has its own storage. Review your rider settings before pairing hardware and close any other trainer apps. Hardware, Android WebView and room-to-room networking still need validation. Camera controls for the standalone renderer do not change the Unreal camera.

## Network and recovery

Use a trusted private LAN only. The code and motion/profile messages use plain WebSocket on TCP 8899. WebRTC carries the video directly. No public signalling, port forwarding or cloud relay is needed. Engine signalling on TCP 8898 and motion on UDP 8897 are loopback only. A temporary height profile remains under Saved/track.bin. Restart after eight wrong codes. Windows firewall or guest Wi-Fi isolation can prevent a phone from connecting even when the desktop demo works.

The viewer checks frame callbacks and motion acknowledgements. A stale link pauses an active streamed ride and invokes the existing trainer reset path. This depends on the phone and Bluetooth still operating. Frozen content inside otherwise valid new frames is not detected.

## Rebuild from the repository root

Use npm ci, npm run bundle, and create an empty assets/personal.js if no private route pack exists. Run unreal/build.ps1 with Visual Studio C++ tools and the installed UE 5.9 engine (override SWITCHBACK_ENGINE with the Engine directory). Run unreal/companion.ps1 using the existing local SwitchbackSDK and personal signing key. This stages web assets under out/pass without modifying the standalone release.

For a loopback integration test, run node unreal/host.cjs --ride > unreal/host.log in cmd.exe, wait for Unreal, then run node unreal/probe.cjs from another terminal. Requires Chrome. The probe reads the fresh pairing code from the log, tests the actual stream, stops the video track, drops motion acknowledgements with a mock Android bridge, and writes screenshots to out/pass. Do not share logs containing live codes.
