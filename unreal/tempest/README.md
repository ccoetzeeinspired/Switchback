# Tempest 6.7 preview

[Ride guide and credits](Ride%20guide.txt) · [Breeze physics](../breeze/README.md)

Use **Storm & pacing** on a distance route. Select Directional and Rain & gusts. Storm Lab starts on Compass Circuit with the storm enabled. To repeat a comparison use the same course, starting point, base wind, intensity and storm number. The three-digit build code describes the bike alone.

### How it works

* The storm number seeds a pattern of showers, gusts and wind direction changes along the road. The first shower starts at the beginning of the course. Every rider samples the same pattern by distance. A new route section starts the pattern again. There is no live weather service.
* The map shows where wind, rain and road wetness change. Rain forecast lists approximate bands sampled every 10 m on typical courses. Select a band to move the cursor. During a ride the HUD shows the next transition within 600 m. Rain percentages indicate simulated intensity.
* Gusts add to the base wind up to a combined 60 km/h. The additional rolling coefficient is 0.0012 times modelled wetness. Wet patches extend beyond showers. The sky switches between existing rain and clear presets during storm rides. There is no continuous surface drying shader. Disabling storm mode restores manual sky controls.
* Crosswinds shift the simulated wake downwind as a function of apparent wind angle and gap. Both lateral separation and yaw reduce shelter. Competitors follow the existing racing lines. Steering, active echelon tactics and wet braking are outside this model.
* The dry comparison runs at constant power with the same bike and steady base wind. Plan effort separately estimates the effect of varying power within the storm. Neither comparison includes drafting, fatigue or corner braking. These are game estimates. Trainer control stays independent of weather and pacing targets.

### Local build

Stage [Breeze](../breeze/README.md), including both Wind Lab HTML files. Tempest reuses the packaged PC renderer and hard-links available preset films on the same volume. Only one host can run at once. Android uses a separate package.

```powershell
node unreal/tempest/prepare.cjs
node --test unreal/tempest/*.test.cjs
node unreal/tempest/verify.cjs
./out/TempestRuntime/apk.ps1
./unreal/tempest/Launch.cmd
```

Browser checks use Chrome and Playwright Core. Find the portable Switchback Storm Lab.html under out/tempest-review. To record the ride, use the [Forge workflow](../forge/README.md) with the Tempest host log, then run `node unreal/tempest/showcase.cjs --hd --video --circuit` and `node unreal/tempest/film.cjs`. The latter writes sampled HUD subtitles for the FFmpeg ass filter. Local host logs contain pairing details and should stay private.
