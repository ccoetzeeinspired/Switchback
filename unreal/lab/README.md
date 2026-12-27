# Precision Lab 7.3

Run `node unreal/lab/build.cjs` from the project root. Open **Switchback Lab.html** locally. The standalone page contains the model and the same RideMeter, RideDynamics and ResponseCheck sources used by Precision. It makes no Bluetooth, PC link or network requests. Source links open externally on demand. No Android or Unreal rebuild is required.

1. Start with **40 km time trial** and select **Pin baseline**. Change CdA or wind and press Enter. Compare elapsed time and both traces at the same second.
2. Try **Rolling pass**. Switch the metric to trainer grade, crank torque or rollout. Grade scale affects the parallel controller preview. Speed follows the physical route.
3. Compare **ERG steps** with different latency, brake response and flywheel inertia. **Signal interruptions** forces three four-second blackouts. Inspect the response table for rejected steps.
4. **Run 2,000 trials** uses fixed settings independent of the current editor. Each 100-second simulated session varies signal quality, lag, response, inertia, saturation and drift. Passing checks bounds, pause handling and finite output. No test measures real trainer accuracy.

## Review a trainer ride

Import the **Export ride diagnostics** .trace.json file from Precision 7.3. The recorded timeline opens without rerunning physics. Use the metric selector to inspect watts, heart rate, cadence, grade, virtual speed, accepted commands, packet counts and available PC stream statistics. Mark and pause buttons jump to the corresponding active second. A pause removes wall time from this chart. Original timestamps remain in the exported JSON. HR coverage measures time with a recent valid reading.

## Test predictions

Choose **Drag test · synthetic**, then **Test CdA** below the graph. The example uses the same simulator with a planted CdA of 0.37 m² and small speed noise. It checks whether the method can recover a known input. Only independently measured rides can test field agreement.

On road CSVs of at least three minutes, the lab searches 0.15–0.70 m² in steps of 0.01. It scores the opening 60% (up to 10 minutes), skipping the first 10 seconds and requiring 60 samples at ≥20 km/h, ≥60 W and within ±3% grade. It scores the rest of the ride separately, including climbs and descents. It requires 60 matched later samples, rejects boundary results and offers comparison only if later mean absolute error falls by more than 0.01 km/h. Comparing replaces the pinned baseline with the current run. The shaded chart region marks the later segment.

Treat CdA as a scenario input. Wind, braking, drafting, slope, tyre losses and power measurement location can all change the apparent best fit. Only use a fresh ride for independent validation after tuning. Signed error equals predicted minus recorded. The P95 column uses the nearest rank of absolute errors.

## Replay

- Import one GPX track segment with elevations, 100 m to 500 km. Local planar distances are resampled every 10 m, with grade across a 30 m window. Turns use approximate heading changes. GPS jitter, bridges, steep slopes and poor elevation data can bias the result.
- Use a Switchback ride CSV or numeric columns `seconds,power_w,grade_pct,speed_mps` starting near zero at 1 Hz. Time starts at the first observation. The first speed initializes the run and is excluded from scoring. Road speed observations expire after one second. Measured power bypasses rider limits. Samples hold forward including one second after the last observation. Compare the dashed speed trace and mean absolute error. Use matching terrain and weather settings. A Switchback virtual speed trace tests consistency only. Independent outdoor speed data is needed to assess field agreement.
- Import a Precision 6.11 response CSV to replay its target sequence against a simulated brake for up to 100 seconds. Target times use request_ms when available, otherwise the first packet of each block. Only fresh simulated packets enter the comparison. The simulated acknowledgement is separate from the original confirmation. Recorded watts hold for less than 1.5 s. A new simulated step table describes the model only.
- The export is a numeric analysis table at 1 Hz on roads and 4 Hz for ERG. It uses seconds, metres, km/h, W, N, Nm, m/s², kJ for remaining W′, degrees for yaw and percent for grade and efficiency. It is separate from the import formats.
- With an existing local Precision client, Chrome and playwright-core, append `--cape` to embed the local Tour elevation profile. This optional local build excludes coordinates. Keep the generated HTML private. The Tour uses elevation alone, so corner braking is limited to GPX and synthetic bends.

## Model boundaries

The road solver advances at 250 ms using midpoint force balance, rotating equivalent mass and a launch acceleration limit. Gravity, rolling and signed aerodynamic drag follow the framework in [Martin et al.](https://pubmed.ncbi.nlm.nih.gov/28121252/). At 77.7 kg, 0.30 m², Crr 0.004, air density 1.22601 kg/m³ and 2% loss, the steady calculation checks 34.83 km/h against 200 W from [Gribble](https://www.gribble.org/cycling/power_v_speed.html). This checks one operating point.

The tyre model uses [drum data](https://www.bicyclerollingresistance.com/specials/crr-load-test) as a reference for the nominal coefficient. Pressure, load, width, surface, chainline and shelter adjustments are exploratory. The four rider profiles use a simplified paceline without collision physics. The [differential W′ model](https://pmc.ncbi.nlm.nih.gov/articles/PMC7552657/) limits work above critical power and permits recovery below it. It omits nutrition, thermal stress and prolonged fatigue. Estimated metabolic energy assumes 23% efficiency.

The 50 ms ERG model couples a cadence-seeking rider to a first-order brake with reflected inertia. Command delay is configurable. Packet noise, dropouts and sensor drift affect the simulated meter. Brake state continues through outages. The simulated rider resumes automatically on signal return. No BLE transport is involved. Mechanical ratios map approximately to the nearest virtual step for the road controller preview. No control commands leave the page.

## Checks

Run `node --test unreal/lab/lab.test.cjs unreal/lab/validation.test.cjs`. For browser checks install playwright-core with Chrome available, build the page, then run `node unreal/lab/check.cjs`. The browser test covers local imports, chart baselines, every preset, narrow layout, CSV download and the benchmark suite.
