# Switchback

An offline indoor cycling app for Android. Ride a GPX course, build intervals, or create a route from a short description. Use the demo without hardware, or connect a KICKR over Bluetooth FTMS.

![Landscape demo of the forest route](docs/demo.png)

## First ride

1. Set body and bike mass, height, position, FTP and preferred cadence under **Rider**. The defaults are examples. Check your ERG cap and save.
2. Try **Routes → Quick test** in demo mode. Each section is 50 or 100 metres. The fixed test goes from 70 W on the flat to 52 W downhill and 88 W uphill.
3. Wake the trainer, close other controllers and tap **Pair KICKR**. The app looks for names containing KICKR. Allow Nearby Devices, or location on Android 11 and earlier. Confirm the trainer and check that both power and cadence respond while pedalling.
4. Check the same short test with the trainer. A check mark means the trainer accepted a command. Compare the actual watts with the target and check resistance release on pause before longer sessions.

**Experimental hardware support.** Bluetooth connection and idle telemetry have been observed on a CORE 2. Live terrain response, resistance release and phone-specific video behaviour still need physical testing. Stop pedalling if the load feels unexpected. The app requests a reset on pause and when leaving the ride. It cannot guarantee that a disconnected trainer receives it. Keep the app in the foreground. Do not shift the bike physically on a single cog.

## Click V2 · experimental native Android support

Open **Click V2 → Find Clicks** and wake both controllers. Android connects to the first matching left and right advertisements. The app reads battery and firmware during connection. Check the highlighted keys and last press in the panel before starting a ride. Try a demo in Terrain mode with the trainer disconnected. The KICKR pairs separately.

| Key | Default |
| --- | --- |
| − / + | Easier / harder by one gear in Terrain or 5 W in ERG |
| A | Pause. Use the screen to resume. |
| B | Hide the extra readout |
| ← or ↓ or Y | Previous readout |
| → or ↑ or Z | Next readout |

All ten keys can be reassigned in **Button settings**. Quick tests have fixed targets. Held buttons act once. Near-simultaneous opposite shifts cancel within 85 ms. Relayed copies are ignored, so connect both halves for all ten buttons. L and R show connection status during rides. They do not guarantee ongoing input. A controller disconnect leaves the ride and touchscreen controls available. The app attempts one foreground reconnect. If needed, end your ride and use Find Clicks again.

The desktop hardware investigation observed press and release events on both Click V2 halves with firmware 1.1.0. The Android implementation still needs testing with the controllers and trainer together. Behaviour can depend on firmware and session state. This app uses standard BLE service discovery and the controller's ordinary greeting and button reports. It does not change firmware or handle protected sessions.

## Riding

- **ERG** sets a target in watts. Routes add 6 W per gradient point to the base. Workouts follow timed steps. Targets are bounded by 50 W and the rider cap, which defaults to 200 W and can be set from 90 to 300 W.
- **Terrain** uses the indoor bike simulation command. The trainer grade combines route gradient times the hill feel setting and 0.5 percentage points per on-screen gear above or below neutral gear 12. It is limited to −6% through +8%. These 24 load adjustments approximate shifting. The ERG power cap does not apply. Race Mode is unsupported.
- **Virtual speed** integrates measured power, mass, gradient, rolling resistance, a position-based aerodynamic estimate and wind. Wind and posture affect virtual speed. The trainer simulation uses fixed aerodynamic and rolling coefficients with zero wind. Distance, estimated finish time and elevation are approximations.
- **Create** recognises distance, duration, metres of ascent, scenery, climb count and some terrain phrases locally. Try “30 minutes on the coast, two climbs near the end” or “45 km forest ride, 600 m climbing, flat final 5 km”. Review the result before starting. A time request estimates a distance and rides to the finish.
- **GPX** accepts tracks and routes up to 8 MB and 1,000 km. The app samples about every 20 m and smooths elevation. If elevations are missing the route is flat. The map shows the trace, while the stylised road limits turn curvature and draws illustrative scenery. Pick a section or reverse it before saving. Generated and imported routes need **Save route** to persist.
- **Ride with video** lets you attach a continuous, locally available video matching the selected route. Try H.264 MP4. Enter start and end times in seconds. Use GPX timing only for tracks recorded with the video. Otherwise playback assumes constant recording speed. Playback speed is bounded and corrects drift by seeking. The video stays on the device and must be selected again after a restart.
- **Workouts** offers presets and a custom interval editor. Each line contains minutes followed by percent FTP. For example, `3 85` means three minutes at 85% FTP.
- **Ride log** separates demo and KICKR summaries. It stores per-second estimates, power zones, best efforts, work in kJ and TCX exports. TCX describes active indoor time with virtual distance. Calories are left at zero. The fastest completed KICKR ride on the same route supplies a distance comparison. Interrupted rides have a local recovery checkpoint every 30 seconds.

## Build on Windows

Install Node.js 22 or newer, Chrome for tests, JDK 17, Android SDK platform 35 and Android build tools 35.0.0. Set JAVA_HOME and ANDROID_HOME. A current Android System WebView is recommended. The manifest targets Android 15 and requires Android 8 or later.

```powershell
npm.cmd ci
npm.cmd test
powershell.exe -NoProfile -ExecutionPolicy Bypass -File build.ps1
```

The build produces Switchback.apk, runs Java frame tests and verifies its signature. The first build generates a local signing key and a password file in %LOCALAPPDATA%\SwitchbackSDK. Keep both private and back them up securely. Updates must use the same signing key. For an optional personal offline route run `node src/personal.cjs path/to/ride.gpx` before building. That embeds the track in the APK, so keep that APK private.

The public checkout includes no personal GPX, ride recordings, credentials, signing material or video footage. The app requests no Internet permission. Data lives in WebView local storage and IndexedDB. Clearing app storage or uninstalling removes saved data. Export important rides before removing the app.

## Code and tests

- ClickPair.java manages controller connections. ClickInput.java decodes button reports and filters relays. assets/clicks.js handles mappings and the input tester.
- Ride.java implements the Android host, Bluetooth state machine, notifications, file selection and export.
- assets/app.js handles route parsing, ride control and the simulation loop. assets/studio.js covers profile, physics, media and recording.
- src/world.js builds the 3D road with Three.js. assets/road.js provides a 2D fallback. The Three.js licence is in assets/three-LICENSE.txt.
- test.cjs, advanced.cjs and clicks.cjs exercise the browser UI using a simulated Android bridge. The optional video timing check expects a playable 18-second clip at out/sync.mp4. TestFrames.java checks the byte layout. These tests do not exercise a physical trainer.
