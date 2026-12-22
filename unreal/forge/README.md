# Forge 6.4 · Bike lab and regional terrain

[Ride guide](Ride%20guide.txt) · [Map inputs and prerequisites](../odyssey/README.md)

Three original frame and wheel packages are available in the garage. Their names and regional design stories are fictional. The PC lab uses the same SVGs, motion model, section data and power integration as the companion. Only the Unreal view includes the full 3D frame geometry. A standalone comparison uses a 75 kg rider with a 9 kg reference bike and 200 W. The route comparison in the app uses 70% of the rider's FTP, bounded to the model range.

## Where the numbers come from

The solver reads the down tube depth and width, wheel bore and tyre dimensions from the Unreal specification in frames.cjs. It models one stationary elliptical section each for the down tube and rim with tyre. It measures streamwise momentum exchange on a D2Q9 lattice using bounce-back walls and an imposed inlet. Each section runs at 0, 5, 10, 15 and 20 degrees. The model uses a nominal 3 mm cell, 1,150 iterations and averages the last 40%. The low lattice Reynolds number, short domain, discretisation and simplified shapes limit the result. This is a relative design experiment. Wheel rotation, spokes, rider interaction, turbulent transition and full three-dimensional flow are outside its scope.

At zero yaw, Rill is the baseline for the assumed 0.030 m² frame and 0.020 m² wheel drag budgets. The section drag ratios scale these budgets. The difference from the baseline is added to the game's existing posture and body-size CdA. Intermediate angles use linear interpolation. Air density is 1.225 kg/m³. At fixed tunnel speed the readout uses drag times speed. Speed changes dynamic pressure, with no separate Reynolds-number sweep. The animated streamlines are illustrative. Riding uses zero yaw with the existing headwind and drafting model. The tunnel sliders affect only the comparison. Mass and rolling resistance are explicit game assumptions independent of the airflow calculation.

For the 75 kg, 175 cm hoods reference at 40 km/h, the estimates are 283.6 W for Veyra, 277.1 W for Altivo and 285.7 W for Rill. Altivo also had the lowest section forces at 2 mm spacing in a longer zero-yaw check. The absolute forces varied with resolution. Treat the watt values as simulation outputs, never physical measurements.

## Terrain builder

Before riding, the paired client can request a terrain pack for the current track. The PC checks bounds and available storage, reuses cached tiles, runs src/atlas.py and sends the packed grid back to the client. Python needs numpy and rasterio. The paired PC already receives the route for rendering. The tile providers receive requests for whole regional tiles. Coverage is limited to less than two degrees per side and ±80° latitude. New tiles can be large. Cancel an active build by disconnecting the viewer. Terrain heights affect scenery while GPX heights set road grade. Water, forest, agricultural land, rock, snow and settlements follow WorldCover classes. Individual buildings and trees are generated.

## Build on Windows

Use the 6.3 tools and local data, including the optional Umbrail files for that example. Run from the repository root. The host uses ports 10097–10099. Use a trusted LAN and keep pairing logs private.

```powershell
New-Item -ItemType Directory -Force out/Atlas64/Saved
Copy-Item out/Atlas63/Saved/*.bin,out/Atlas63/Saved/earth.rgb out/Atlas64/Saved
node unreal/forge/solve.cjs
./unreal/forge/build.ps1
./out/ForgeRuntime/apk.ps1
node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/pulse/*.test.cjs unreal/odyssey/*.test.cjs unreal/forge/*.test.cjs
node unreal/forge/verify.cjs
node unreal/forge/studio.cjs
./unreal/forge/Launch.cmd
```

The film panels expect umbrail, summit and forest MP4 and JPG files in out/forge-review. As with Odyssey these local captures require a running Unreal host. The APK, bundled map outputs and videos stay local.
