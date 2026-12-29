# Switchback

A personal indoor cycling studio for Android and desktop. Create a route, ride a GPX track or follow a structured workout. Use the demo without hardware or connect a trainer over Bluetooth FTMS.

## Reality 10.6 · Geographic Identity

![The Muizenberg approach in 10.5 and 10.6, with a view along the Cape route below](docs/identity106.jpg)

[Ride through Muizenberg](unreal/identity/README.md) on the Cape Town Cycle Tour. In **1 - PC demo**, choose **Ride → Muizenberg station → Rider’s eye → Start 500 m demo**. Watch for the clock tower on the left and Het Posthuys on the right. Two more short rides pass Boshof Gates and the Cenotaph.

The PC renderer uses mapped building footprints, building uses and roof tags across regions. Missing details are estimated from location, elevation and shape. The four Cape landmarks are original models at mapped sites. The [Android trainer and recording workflow](unreal/precision/README.md) is unchanged.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [sources and verification](unreal/identity/README.md#verification).

## Reality 10.5 · Living Streets

![A junction in Atmosphere 10.4 on the left and Living Streets 10.5 on the right, above a ride along the promenade at golden hour](docs/streets105.jpg)

[Ride a 500 m section](unreal/streets/README.md) at **30.778 km** on the Cape Town Cycle Tour. Pick **Living streets** and **Rider’s eye** in the PC demo. Look for cars waiting behind the barriers on side roads, or try **Café strip** and **Sunset ride** for two different neighbourhoods.

The renderer uses mapped roads and the actual pavement it builds to place walkers, runners, terraces and event traffic. Cars stay off the cycling line. Quiet mode leaves the new street activity out. The [Android trainer and recording workflow](unreal/precision/README.md) stays the same.

The street scenes are simulated. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Sources and checks](unreal/streets/README.md#verification).

## Reality 10.4 · Atmosphere

![Chapman’s Peak at golden hour in 10.3 on the left and 10.4 on the right, above a daylight ride at kilometre 30](docs/atmosphere104.jpg)

[Try the same road in changing light](unreal/atmosphere/README.md). In the PC demo, pick **Chapman’s Peak**, **Rider’s eye** and **Day to dusk**. Halfway through the 500 m section the sun reaches golden hour. Pause and the light holds its place. You can also try this on a section of an imported GPX.

The Windows renderer samples a moving cloud volume for the sky, surface shading and ocean reflections. Swell fades into the shallows, and haze follows the change in elevation between you and distant ridges. The existing Android companion still handles the KICKR, sensors and [ride diagnostics](unreal/precision/README.md).

The images show simulated scenery from the local Unreal stream. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Terrain and asset credits](unreal/atmosphere/README.md#sources).

## Reality 10.3 · Living Landscapes

![The Atlantic promenade in 10.2 and 10.3, followed by the chase camera six kilometres into the Cape Town Cycle Tour](docs/landscapes103.jpg)

[Ride through Living Landscapes](unreal/landscapes/README.md) with six short demo sections or your own GPX. The top row shows the same stretch of the Cape Town Cycle Tour in 10.2 on the left and 10.3 on the right. The lower frame follows a rider through the trees.

Blender-built branches and palm fronds cast moving shadows. The terrain now shares slope and colour between neighbouring faces. Windows, balconies and shopfronts follow mapped buildings where footprints are available. Individual trees and architectural details are illustrative. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Surface and foliage credits](unreal/landscapes/README.md#sources).

The Windows host keeps the existing Android connection and ride controls. For a trainer session, the phone can [record a diagnostic trace](unreal/precision/README.md) for local review in Ride Lab.

## Reality 10.2 · Roadside

![Stelvio with Tarmac on the left and Roadside on the right, above a low camera view along the sandstone at Chapman’s Peak](docs/roadside102.jpg)

[Ride a short section](unreal/roadside/README.md) of your own GPX in the Windows demo. Choose a starting kilometre and check the exact section before riding. The new left and right verge cameras bring the road edge into view.

Cape Town gets bevelled kerbs, drainage channels and scanned paving. Out of town, terrain and land cover guide the placement of vegetation, stone walls and barriers. On tight mountain hairpins the inside of the road narrows to keep neighbouring sections apart. The upper pair shows the same point on Stelvio in Tarmac and Roadside. The lower frame shows Chapman’s Peak at sunset.

These are simulated scenes. The placement of individual plants and road features is illustrative. Local builds and personal tracks stay on the rider’s PC.

## Reality 10.1 · Tarmac

![The same Cape Town curve in Meridian and Tarmac, with a fork camera view of Chapman’s Peak below](docs/tarmac101.jpg)

[Try Tarmac](unreal/tarmac/README.md) on three short sections of Cape Town, Chapman’s Peak and Passo dello Stelvio. The Windows renderer blends scanned asphalt and gravel across the route, with worn paint, repairs, a crowned road profile and reflections in rain. The new fork camera sits 37 cm above the rider line. The Meridian Android companion still works with the new host.

The top row compares Meridian on the left with Tarmac on the right. The surface details are illustrative. Personal GPX files, terrain downloads and packaged builds stay local.

## Meridian 10.0 · Four roads

![Switchback’s live Unreal stream at Chapman’s Peak, Pass Umbrail, Passo dello Stelvio and Col du Tourmalet](docs/meridian10.jpg)

The [Meridian preview](unreal/meridian/README.md) brings the Cape Town Cycle Tour, a Swiss descent and two mountain climbs into the same ride setup. On **Ride**, open **Mountain passes** for Stelvio or Tourmalet. Use **Explore the route** to jump to a high point or a change in the surrounding landscape.

- **World** — Build local relief and satellite colour for an imported GPX. Add mapped streets and buildings where available. [Align a local video](unreal/footage/README.md) with a second GPX or mark positions by hand. Unfilmed gaps return to the active scenery.
- **Simulation** — [Preview bends and road surfaces](unreal/roadlab/README.md) in a solo demo. Select the trainer option explicitly to try the new motion model on hardware. The KICKR still supplies recorded watts.
- **Training** — [Plan by available time](unreal/coach/README.md), take optional pacing cues and continue a route after an early stop. Meridian Lab reads the same private diagnostics export as the field build.

These are simulated roads with estimated elevations. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Terrain and colour use Copernicus DEM and [ESA WorldCover](https://esa-worldcover.org/en/data-access). The preview still needs a physical KICKR and Android field test.

## Precision 7.3 · Ride diagnostics

[Capture a trainer ride](unreal/precision/README.md) and inspect it in [Precision Lab](unreal/lab/README.md). Mark a moment while riding, save early if needed and export one private diagnostics file from Log. The new recorder leaves trainer commands unchanged.

## Precision 7.2 · Road physics

[Free ride physics](unreal/precision/README.md) brings momentum, elevation-dependent air density and weather settings to solo routes and pace partners. Try it in a demo or opt in for trainer rides under Rider. The Apex 9.0 host stays the same.

## Precision Lab 7.3

Try **Drag test · synthetic** to fit aerodynamic drag on the opening section of a ride and check speed predictions on the remaining section.

[Build the offline desktop lab](unreal/lab/README.md) to compare gearing and road loads, replay GPX and power data, and test the trainer logic across 2,000 simulated ERG sessions. The lab is experimental.

## Precision 6.11 · Trainer response for Apex

Measure reported ERG response over five 20-second blocks. The [test guide](unreal/precision/README.md) explains confirmation time, settling, overshoot, cadence checks and exporting the Bluetooth trace from Log.

Try the new 300 m Terrain comparison under Ride → Quick test. Classic keeps the existing response. Dynamics models cadence-dependent gear changes and translates wind, shelter and surface effects into gradual trainer load changes. The [comparison guide](unreal/precision/README.md) explains assumptions and limits.

The [precision build and comparison ride](unreal/precision/README.md) cover time-weighted Bluetooth power and cadence, ERG tracking, signal gaps and the choice of hub or crank power for simulated speed. The Windows host remains Apex 9.0.

## Apex 9.0 · The Genesis rider in Unreal

![The new player riding the Cape Peninsula](docs/apex90.jpg)

The [Apex desktop preview](unreal/apex/README.md) brings the Blender rider into the live Unreal ride. The player's cranks follow the incoming cadence. The renderer blends between seated and standing motion using road grade and cadence. Bikes, wheel choices, kit colours and the existing race modes remain available.

[Ride guide](unreal/apex/Ride%20guide.txt) · [Build and verification](unreal/apex/README.md) · [Peloton companion](unreal/peloton/README.md)

Try the PC demo in chase or side view. Use the classic rider shortcut for the earlier model. The Android companion still runs the workout and Bluetooth controls. The new desktop player uses a fixed body shape and a simplified race kit. The full-resolution portraits below are offline Blender studies.

## Genesis 7.5 · Weight transfer

![Rear three-quarter view of the rider climbing](docs/genesis75.jpg)

The [offline Blender study](unreal/genesis/README.md) follows a rider out of the saddle. Switch between the previous and current motion and turn on **Joints** to compare elbow bend and shoulder movement while the hands stay on the bars.

## Genesis 7.4 · Second skin

![Shoulder folds and twin seams on the climbing rider](docs/genesis74.jpg)

The [Blender studio](unreal/genesis/README.md) adds individual hair strands, more variation in the skin and folds that change with each arm's reach. Compare it with 7.3 by dragging a divider across matching close-ups or the climbing animation. This is an offline study.

## Genesis 7.3 · Between breaths

![Apex rider concentrating during a standing effort](docs/genesis73.jpg)

A [Blender portrait study](unreal/genesis/README.md) follows the rider through a blink, a standing effort and a glance to the side. The offline player shows the five animation curves alongside the shot. Select **Eyes lead** and advance one frame at a time to see the head follow the gaze.

## Genesis 7.2.1 · The athlete

![Apex rider under the helmet](docs/genesis72.jpg)

The [Blender athlete study](unreal/genesis/README.md) follows a seated rider rising for a climb and returning to the saddle. Follow the glance, the counterbalancing lean and the change in knee motion over four revolutions. The offline viewer lets you pause at each stage or inspect the face, grip and kit. Select **Before fitting** on Portrait or Jersey to compare the original 7.2 posture, chin strap and sleeve with the revised fit when both original stills are included.

![Detailed glove fit, rear jersey pockets and reflective accents](docs/genesis72-kit.jpg)

This is an offline asset study.

## Genesis 7.1 · Motion study

![Original ankle at left and updated sock and shoe fit at right](docs/genesis-ankle.jpg)

Compare the original fit (left) with a continuous ankle profile (right). The new studio loops show a seated 90 rpm effort and a standing 72 rpm climb. Scrub a full crank revolution in the [motion study](unreal/genesis/README.md) to inspect shoe pitch and bike lean.

## Genesis studio preview · Veyra Strata

![Apex rider on an orange Veyra Strata in the Blender studio](docs/genesis-rider.jpg)

Explore the first Genesis bicycle in a standalone showroom with five finishes and six camera views. The editable Blender scene pairs a weighted human mesh with a 90 rpm seated motion study, an animated 52/13 drivetrain and level pedal platforms.

![Veyra drivetrain, cassette, chain and derailleurs](docs/genesis-drive.jpg)

[Studio build, credits and limitations](unreal/genesis/README.md) · [Viewing guide](unreal/genesis/Studio%20guide.txt).

## Peloton 6.8 preview · Race Lab

Eight rivals form four teams. Watch breakaway riders trade turns, teams chase opposing moves and lead-out riders spend their reserves for a sprinter. Open Race Radio during a ride to follow efforts and gaps.

![Race Lab paired simulations and overhead replay](docs/peloton68.png)

**Run both races** compares the same opening section against teams and independent rivals. Hold your power, bike and weather fixed, then jump to an attack or sprint train to see what changed.

[Race Lab and build instructions](unreal/peloton/README.md) · [Ride guide](unreal/peloton/Ride%20guide.txt)

## Tempest 6.7 preview · Storm lab

Ride through a shower, watch the road dry and see the next rain band coming. Choose a storm number to repeat the same conditions on your own GPX. Crosswinds shift the shelter behind each rider, while gusts and wet roads affect the time trial, pacing plan and live race.

<img src="docs/tempest67.png" width="390" alt="Compass Circuit with three rain bands, gusts, wetness and wind direction">

On Compass Circuit, try storm 1 at 70% intensity with 20 km/h wind from the east. At 200 W the default setup takes **22.6 seconds longer** than in steady wind on dry roads. The pacing plan recovers 6.7 seconds at the same average power in this simulation.

[Storm model and build](unreal/tempest/README.md) · [Ride guide](unreal/tempest/Ride%20guide.txt)

## Breeze 6.6 preview · Wind lab

Set a wind direction and follow it around a GPX route. The exposure map shows where a headwind becomes a crosswind or a tailwind. Compare 27 bike builds in the same conditions, then plan your effort at a chosen average power. In a live ride, each rival feels the wind at their own place on the course.

Try the fictional Compass Circuit at 200 W with a 20 km/h wind from the east. The default setup predicts **eight seconds saved** over steady power in this simulation. Switch to west and see which sections deserve the extra watts. The suggested targets leave trainer control unchanged.

<img src="docs/breeze66.png" width="350" alt="Compass Circuit wind map and five pacing splits at 200 watts">

[Wind model, limits and build instructions](unreal/breeze/README.md) · [Ride guide](unreal/breeze/Ride%20guide.txt)

## Works 6.5 preview · Race workshop

![A custom Veyra frame with Aria wheels and Moor handlebars, build code 123](docs/works65.png)

Mix three frames, three wheelsets and three handlebars. **Find the fastest build** compares all 27 on the current route at a fixed power. Save three favourites, or share a three-digit code with a friend. Each digit selects one component in the order shown in the garage.

The desktop workshop imports GPX files locally. Adjust wind, power, rider mass and position to compare predicted times and see where each bike gains ground. Export a PNG with the bike and its code. The standalone HTML edition includes the simulation and stills and runs without a trainer or the Unreal host.

[Build the workshop](unreal/works/README.md) · [Ride guide and credits](unreal/works/Ride%20guide.txt)

## Forge 6.4 preview · Bike lab

![Veyra Slipstream with deep rims and dropped seatstays on the Umbrail descent](docs/forge64.jpg)

Choose one of three original frame and wheel packages in **Ride → Bike garage**. Compare drag at different speeds and yaw angles, then estimate solo times for your route. The game uses a simplified two-dimensional airflow simulation scaled to an assumed drag budget. These figures describe the game model. No physical bikes were measured.

**Build terrain from this route** lets a paired Windows PC turn GPX bounds into an offline terrain pack. Unreal uses the elevation grid and eight land-cover classes to place scenery. New regions require an internet connection and the Python map tools on the PC.

[Model, limitations and build instructions](unreal/forge/README.md) · [Ride guide](unreal/forge/Ride%20guide.txt)

## Odyssey 6.3 preview · World Roads

![The bunch descending Via Pass Umbrail in the Swiss Alps](docs/umbrail63.jpg)

Ride a GPX outside Cape Town. The Windows renderer follows its bends and elevation, uses surrounding heights from a matching offline terrain pack, and generates hills when coverage is missing. Three fictional tracks exercise hairpins, rolling hills and a forest descent. Riders look into turns and steer through them.

The optional Swiss example follows 7.06 km of Via Pass Umbrail. Its road comes from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. The elevation profile uses smoothed Copernicus DEM surface heights. Roadside details are illustrative. The example requires locally generated map files.

[Build World Roads](unreal/odyssey/README.md) · [Ride guide and credits](unreal/odyssey/Ride%20guide.txt)

## Vélum 6.2 preview · Sea Point sprint

![Eight rivals riding towards the crowd on the Sea Point promenade in Switchback](docs/velum62.jpg)

Race the last 600 metres of the Sea Point showcase against eight simulated riders. Give your rivals names and tactics, watch an attack unfold from the broadcast camera, then open **Log → Race replay** to see where the bunch split and who caught the break. Drafting affects virtual speed. The replay uses locally saved ride data.

For a quieter ride, try the sunset descent at Chapman’s Peak. The road follows the Cape course profile. The buildings, crowds and scenery are an artistic interpretation.

![A rider descending Chapman’s Peak at sunset in the Unreal preview](docs/chapman62.jpg)

The optional Windows renderer uses Unreal Engine 5.9. A separate Android companion handles Bluetooth, ride physics and recording, and receives the video over a trusted local network. You can also run the demo with a PC browser and no trainer. Each Android edition keeps its own settings and history.

[Build the preview](unreal/pulse/README.md) · [Ride guide](unreal/pulse/Ride%20guide.txt) · [Original Pass architecture](unreal/README.md)

## Standalone 2.0.1

![Club race on the Cape Peninsula](docs/race.png)

The 2.0.1 update synchronises the camera, race field, pace partner and personal ghost between simulation ticks. Lane and spacing corrections are visual only.

## Explore version 2.0

**Today → Try race demo** launches a 1.8 km simulated race. This shortcut is hidden while a trainer is paired. For a regular session choose a course under **Ride**, select a ride format and check Terrain or ERG before starting.

- **Ride format** offers Free ride plus Social, Club, Challenge and Elite fields. Eight simulated riders have individual mass, power, tactics and energy for surges. The field scales to your FTP. Riders still on course are ranked by distance when you finish. Drafting affects virtual speed only.
- **Today → Field trips** previews three fictional roads on measured Cape Peninsula terrain. Use **Next** to cycle through them. Move the slider to inspect a point, switch between road and aerial views, rotate or zoom, and use **Tour** to travel automatically. **Start here** trims the route without starting the trainer. Use **Choose a section → Reset** to restore the full course.
- **Draw your own course** lets you pan, zoom and place points. Preview and save the course under Ride. These paths can cross cliffs, buildings or water. Their elevation is smoothed and constrained to ±10%. Use them indoors only.
- **Finish time calculator** estimates solo progress from your profile and steady watts, or solves for a target time. It excludes stops and drafting. Enable the time gap for an on-screen comparison. The result never sets power on your trainer. The virtual speed model allows low-speed restarts on steep roads.
- **Climb splits and ghosts** compare completed climbs and your previous best complete trainer ride on the same course. A translucent cyclist shows that ride's recorded position when nearby. Choose a jersey and frame colour in Rider.
- **Log → Replay** plays back your recorded rider on courses saved with 2.0. Change camera, scrub or play at 1× to 64×. Other racers and local video are omitted. Quick checks and timed workouts have no 3D replay.
- **Log → Ride file** exports a private `.ride.json`. Copy it to another device, then use **Log → Transfer a ride between devices**. Metrics are recalculated from samples. Trainer rides count towards totals. Location and sensor data can be included. Settings, race order, laps, plans and video stay on the original device. Only import files you trust.

![Cape Peninsula terrain preview](docs/terrain.png)

## Terrain and attribution

The Cape pack is a 756 × 1,325 grid at approximately 47 m spacing. The aerial view uses a coarser mesh and a shaded land-cover texture. GPX elevations set gradients, GPS bearings guide turns and the geographic model provides the distant backdrop. Local cuttings, towns, trees and barriers are illustrative. Uncovered routes use generated scenery. Allow for inaccuracies at steep slopes and shoreline edges. Never use these maps for outdoor navigation.

- [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) · produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- [WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221) · © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Classes were consolidated, resampled and recoloured for the map and renderer.

### Create an additional region

The optional PC utility was tested with Python 3.12, NumPy and Rasterio. It downloads whole public Copernicus and WorldCover tiles, potentially hundreds of megabytes. Requests expose regional tile identifiers. GPX points and files stay local. The app uses no network for maps.

```powershell
python -m pip install numpy rasterio
python src/atlas.py --gpx "ride.gpx" --name "My region" --output out/world.json
```

Open **Ride → Offline terrain packs → Import region** and choose the JSON. One extra region is remembered alongside the built-in pack. All GPX points must fit in one region. The compiler accepts tracks with padded bounds below two degrees per axis within ±80° latitude. Missing source tiles can prevent compilation. Import the GPX separately. To regenerate the default map run `python src/atlas.py --output assets/cape.js` without a GPX.

## Seeing the gradient

Choose **Ride → Summit sampler · 400 m → Terrain → Start demo** with the trainer disconnected. The road climbs to 10%, crests and descends at up to 10%. Try chase view to see the rider rise out of the saddle under cadence and tuck on faster descents. Press C on desktop or tap Camera to change views. A steadier horizon and deeper roadside cuttings make slope changes more visible. This 3D update leaves trainer commands and speed calculations unchanged.

| +10% climb | −10% descent |
| --- | --- |
| ![Standing on the pedals](docs/climb.png) | ![Descending in a tuck](docs/descent.png) |

## Training and riding

- **Today** shows the previous seven days, a weekly goal, milestones and a suggested session. Complete a spotlight course in stages of up to about 15 km. Only finished trainer stages advance that progress.
- **Train** includes nine FTP-based routines, a custom editor, ZWO import, a self-paced assessment and a capped ramp. Choose an eight-week plan for endurance, climbing or speed with two to five sessions per week. Suggestions use local rules and recent load. These are estimates. Assessments never update your FTP automatically.
- **Describe a workout** accepts short, explicit instructions. Try “5 min at 55%, 4 x 2 min at 90% with 1 min at 50%, 3 min at 50%”. Watts are converted to a fraction of your current FTP. Include a duration and intensity for each step. ZWO supports steady efforts, warm-ups, cooldowns, ramps and interval repeats. Check the preview before starting.
- **Ride** adds six courses, animated cyclists, three camera views, light, mist, rain and optional audio. A pace partner rides at your chosen power. Following within 12 m can reduce simulated drag. The 2D fallback omits the partner. Mark laps manually and follow your position on the mini-map for GPX courses.
- **Log** lets you inspect second-by-second power, cadence, speed, grade and optional sensors. Export TCX for activities or CSV for analysis. Normalised power uses 30-second rolling averages and fourth powers. Load is active hours × 100 × (normalised power / FTP)². Short rides under 30 seconds have no load estimate. Demo records stay out of weekly totals and records.
- **Sensors** on Android pairs optional Bluetooth heart rate, crank cadence and a separate comparison power meter. Stale external cadence falls back to trainer cadence. Trainer power remains the recording source.

## First ride

1. Set body and bike mass, height, position, FTP and preferred cadence under **Rider**. The defaults are examples. Check your ERG cap and save.
2. Try **Today → Bike check → Quick test** in demo mode. Each section is 50 or 100 metres. The fixed test goes from 70 W on the flat to 52 W downhill and 88 W uphill.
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
- **Terrain** uses the indoor bike simulation command. The trainer grade combines route gradient times the hill feel setting with progressive load steps above or below neutral gear 12. It is limited to −6% through +8%. These 24 load adjustments approximate shifting. The ERG power cap does not apply. Race Mode is unsupported.
- **Virtual speed** integrates measured power, mass, gradient, rolling resistance, a position-based aerodynamic estimate and wind. Wind and posture affect virtual speed. The trainer simulation uses fixed aerodynamic and rolling coefficients with zero wind. Distance, estimated finish time and elevation are approximations.
- **Create** recognises distance, duration, metres of ascent, scenery, climb count and some terrain phrases locally. Try “30 minutes on the coast, two climbs near the end” or “45 km forest ride, 600 m climbing, flat final 5 km”. Review the result before starting. A time request estimates a distance and rides to the finish.
- **GPX** accepts tracks and routes up to 8 MB and 1,000 km. The app samples about every 20 m and smooths elevation. If elevations are missing the route is flat. The map shows the trace, while the stylised road limits turn curvature and draws illustrative scenery. Pick a section or reverse it before saving. Generated and imported routes need **Save route** to persist.
- **Ride with video** lets you attach a continuous, locally available video matching the selected route. Try H.264 MP4. Enter start and end times in seconds. Use GPX timing only for tracks recorded with the video. Otherwise playback assumes constant recording speed. Playback speed is bounded and corrects drift by seeking. The video stays on the device and must be selected again after a restart.
- **Workouts** offers presets and a custom interval editor. Each line contains minutes followed by percent FTP. For example, `3 85` means three minutes at 85% FTP.
- **Ride log** separates demo and KICKR summaries. It stores per-second estimates, power zones, best efforts, work in kJ and TCX exports. TCX describes active indoor time with virtual distance. Calories are left at zero. The fastest completed KICKR ride on the same route supplies a distance comparison. Interrupted rides have a local recovery checkpoint every 30 seconds.

## Editions and privacy

- **Switchback.apk** is the default offline Android app. It has no Internet permission.
- **Switchback-LAN.apk** adds Internet permission for an experimental read-only local power connection. Installing this variant replaces the regular app with the same package and local data. Pair the same trainer over Bluetooth, then enter its private IPv4 address and direct-connect port in Wi-Fi power. The default port is 36866. The implementation follows [community DIRCON notes](https://github.com/elfrances/wahoo-fitness-tnp). It only updates displayed watts while fresh. It does not switch on Race Mode or change resistance, recording, or signal checks. Backgrounding closes the socket.
- **Switchback.html** opens locally in a desktop browser. Use Chrome with Web Bluetooth for experimental trainer control. Choose the trainer in the system picker. Press F for fullscreen, Space for pause or resume, ↑ and ↓ to shift, C for camera and L for lap. Clicks and auxiliary sensors are Android features. Storage is separate for each browser and can depend on the file path. There is no cloud sync.

## Build on Windows

Install Node.js 22 or newer, Chrome for tests, JDK 17, Android SDK platform 35 and Android build tools 35.0.0. Set JAVA_HOME and ANDROID_HOME. A current Android System WebView is recommended. The manifest targets Android 15 and requires Android 8 or later.

```powershell
npm.cmd ci
npm.cmd test
powershell.exe -NoProfile -ExecutionPolicy Bypass -File build.ps1
```

The build produces both signed APKs and the standalone HTML, runs Java frame tests and verifies both signatures. For desktop alone, run `npm.cmd run bundle` then `node src/desktop.cjs`. The first build generates a local signing key and a password file in %LOCALAPPDATA%\SwitchbackSDK. Keep both private and back them up securely. Updates must use the same signing key. For an optional personal offline route run `node src/personal.cjs path/to/ride.gpx` before building. That embeds the track in all three outputs. Keep those copies private.

The public checkout includes no personal GPX, ride recordings, credentials, signing material or video footage. Data lives in WebView local storage and IndexedDB. Clearing app storage or uninstalling removes saved data. Export important rides before removing the app.

## Code and tests

- ClickPair.java manages controller connections. ClickInput.java decodes button reports and filters relays. assets/clicks.js handles mappings and the input tester.
- Ride.java implements the Android host, Bluetooth state machine, notifications, file selection and export.
- assets/app.js handles route parsing, ride control and the simulation loop. assets/studio.js covers profile, physics, media and recording.
- src/world.js builds the 3D road with Three.js. assets/road.js provides a 2D fallback. The Three.js licence is in assets/three-LICENSE.txt.
- assets/engine.js provides deterministic ride and training calculations. assets/release.js connects the home dashboard, trainer data, training library and analytics. src/cyclist.js animates riders.
- Node unit tests cover physics, racing, pacing, long simulations, metrics, plans and workout parsing. Eight Chrome suites exercise the UI, the simulated Android bridge and the portable file with a mock Bluetooth trainer. The optional video timing check expects a playable 18-second clip at out/sync.mp4. TestFrames.java and TestDirect.java exercise the protocol parsers. These tests use no physical devices.

### Hardware verification still needed

Check the 50 m ERG segments and pause first. Then try a short flat Terrain session and single shifts in each direction. Compare live cadence and power with the trainer. Check Click reconnects, sensor dropout and recovery separately. Validate optional desktop or LAN connections only after the Bluetooth baseline works.
