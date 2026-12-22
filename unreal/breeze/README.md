# Breeze 6.6 preview · Wind lab

[Ride guide and credits](Ride%20guide.txt) · [Works garage](../works/README.md) · [Forge model](../forge/README.md)

Start with Compass Circuit, a fictional 5.29 km GPX loop. Select 20 km/h **from E**, scrub the route, then change to W. Airflow arrows point downwind. Colour shows which component dominates at each point. On the standard desktop preset, 200 W from the rider and a 20 km/h easterly give a predicted 12m 06s with the suggested pacing, about eight seconds quicker than holding 200 W throughout. Changing the rider or build changes the result.

### How the simulation works

* Direction is measured clockwise from north. Wind is uniform over the whole route. Each rider samples their own position using a tangent spanning up to 12 metres either side on the resampled GPS line. Routes without coordinates assume a northbound heading. Turning off directional wind restores the rider profile's constant headwind.
* The model projects apparent airflow onto the road. Drag along the road is 0.6125 × CdA × longitudinal airspeed × apparent airspeed magnitude in SI units. The fictional tunnel lookup uses absolute yaw up to 20 degrees. The model omits lateral steering forces, gusts, shelter and crosswind-specific drafting. It has no weather feed.
* The planner tries different power distributions across 5–12 distance splits, simulating each with the same half-second steps as the solo prediction. It keeps a faster candidate only within 0.02 W of the requested time-weighted average, otherwise it returns steady power. Displayed watts are rounded. A lower time at equal average power can require more effort. The plan is advisory and the wind affects virtual speed. Trainer commands are unchanged.

### Local build

Start with the staged [Works build](../works/README.md) including its client, runtime and packaged Unreal renderer. Keep the renderer in place. Use one host at a time. The Android preview has its own package and history.

```powershell
node unreal/breeze/prepare.cjs
node unreal/breeze/studio.cjs
node --test unreal/breeze/*.test.cjs
./out/BreezeRuntime/apk.ps1
./unreal/breeze/Launch.cmd
```

The studio links existing Works MP4s and JPGs on the same volume. With the three stills present, run `node unreal/breeze/portable.cjs`, then `node unreal/breeze/verify.cjs` with Playwright Core and Chrome installed. The single-file Wind Lab embeds stills and processes GPX locally.

For an optional ride clip, use the [Forge capture workflow](../forge/README.md) with the Breeze host log and `node unreal/breeze/showcase.cjs --hd --video --circuit`. Run `node unreal/breeze/film.cjs` to turn the sampled HUD into an ASS subtitle file beside the WebM in out/breeze-review/after. Encode with FFmpeg using the ass filter. Keep host logs private.
