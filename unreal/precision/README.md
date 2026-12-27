# Precision 7.3 · Ride diagnostics for Apex

Install Switchback-Field.apk over Peloton 6.8 or Precision 6.9–7.2. The package ID remains local.switchback.atlas68 and the version code advances to 73. Keep the installed app and its local history. The same Apex 9.0 phone host supplies the video. Android normally blocks an in-place downgrade. Classic remains the default and can be reselected inside this build.

## Capture a ride

1. Open **2 - Phone host** in Switchback Apex 9.0 for Unreal video. Keep the host open. Connect the phone over the same local network as usual.
2. Pair the KICKR, then choose **Sensors → Heart rate**. Select the strap. Check live watts and bpm before starting. Heart rate is optional and never controls resistance.
3. Select your route and normal riding mode. Keep **Record ride diagnostics locally** checked. This records real trainer sessions only. The setting persists. Turn it off to keep ordinary ride logging without the additional trace.
4. **Mark moment** places a timestamp in the trace. Use it if something feels off. **Save & end** works at any point. Wait for **Saving ride…** to change to **Export ride diagnostics** in the log. Stop & discard pauses first and needs a second confirmation within six seconds.
5. Export to Downloads and open the .trace.json file with **Import ride, GPX or CSV** in the desktop lab. The ordinary CSV, TCX and portable ride file remain separate.

The file includes rider settings, power, cadence, heart rate if paired, virtual distance, gradient, gear, commands, acknowledgments, interruptions, markers and available stream measurements. It omits GPS coordinates, pairing codes, device names and rider name. It contains personal data. Keep it private. There is no automatic diagnostic upload.

The first two event fields are milliseconds since recording started and the current active simulation clock. The latter advances on ride ticks. BLE delivery age estimates the difference between notification arrival and handling. Negative BLE fields indicate missing values. Auxiliary channels 0, 1 and 2 are heart rate, cadence and power. The terrain command encodes 2000 plus hundredths of a percent. ERG uses watts. Acknowledgment delay measures command confirmation, not mechanical response. Stream round trips are smoothed. Reported speed is virtual. A single trainer cannot independently establish power accuracy.

The recorder flushes events in small chunks. Ride recovery checkpoints occur at five active seconds, then every 30 seconds and on pause with completed samples. Reopening after interruption restores the last committed checkpoint to the log. Uncommitted samples can be lost. The event budget is 11 million JSON characters. A failed or limited trace is flagged on export. The one-second log continues separately. Removing a ride removes its diagnostic chunks.

## Free ride physics

Under Rider, choose Free ride physics. Precision runs by default on eligible demos. Select **Precision · demo and trainer** to opt in for paired free rides. **Previous model** disables it. Settings take effect at the next ride. Look for **Precision road** in the live guidance line. Paired rides also show the temperature and humidity in Log under Trainer accuracy & signal.

The rider and pace partner share the lab's air density and midpoint integration functions. The ride retains its bike, posture, rolling losses, wind, shelter, drivetrain power basis and speed limits. Distance integrates average speed across steps of at most 50 ms. Elevation comes from the route height profile, including synthetic routes. Enter representative outdoor temperature and humidity. The model assumes constant weather and estimates pressure from elevation. An incorrect elevation datum will bias air density.

Workouts, assessments, quick tests, races and active Dynamics controls keep their previous motion models. Existing ERG and slope calculations are unchanged. A new speed changes when the rider reaches each part of the route. The planning estimate still uses the earlier model. Lab drag fits are never applied automatically. Trainer verification is pending.

## Measure ERG response

After warming up, pair the trainer, pedal steadily and open Ride → ERG response. Choose two comfortable targets 20–40 W apart, starting at 50 W or more and within both your ERG cap and 150 W. The default sequence is 70, 100, 70, 100 and 70 W. Each block lasts 20 seconds. Keep the same physical gear and cadence. The test uses fixed targets, ends automatically and saves to Log. It leaves FTP, calibration and Terrain preferences untouched.

Expand ERG response in the saved ride. Each transition starts at the app request. Confirmation measures the time until the app sees acceptance. Settling time is the start of the first three-second run of readings within ±5 W or ±5% of target, whichever is larger, during the first 15 seconds. Overshoot is the largest excursion beyond target in the direction of change. Late bias is mean reported power minus target over seconds 10–15. Means for rising and falling responses require two settled transitions in that direction.

The analysis checks the previous five seconds for stable power, rejects missing or delayed confirmations and checks for sample gaps above 1.5 seconds. Cadence must stay at least 40 rpm and within 7 rpm of its pre-step mean. Low reporting rates limit timing resolution. Pedalling, trainer smoothing and the Bluetooth path all affect the outcome. This measures reported response, not absolute power accuracy or a physical calibration.

Export response CSV in Log gives the individual Bluetooth power readings with cadence and request and confirmation times relative to the first request. It excludes readings arriving behind the recorded timeline, and keeps up to 5,000 readings. It lives locally beside the ride and is removed with it. Ordinary CSV and portable ride exports contain the per-second data only. The importer accepts the 12- and 20-column telemetry formats as well as older recordings.

## Terrain comparison

Pair the trainer. Under Ride → Quick test, scroll past the fixed ERG tests to Terrain comparison. Ride Classic and Ride Dynamics each start a 300 m ride in calm air. Each leg is 100 m. Both use the same flat, −3% and +3% sequence with shifting enabled. Compare at the same cadence in gear 12, then repeat with a shift on the flat. Neither test changes your preferences. Terrain has no wattage cap. End the ride if the load feels wrong.

For a regular route choose Rider → Position & resistance → Terrain response → Dynamics, then select Terrain in Ride. ERG, assessments, demos and the original quick tests keep the previous controls. The Dynamics setting applies to the next real Terrain ride.

## What changes

The Dynamics speed solver balances wheel work against changes in kinetic energy and road resistance using midpoint speed at steps up to 50 ms. It retains the original acceleration and speed limits, which can discard energy at the limits. The existing rider mass, equipment, rolling resistance, wind, draft and posture settings supply the forces.

The experimental trainer controller requests an equivalent gradient through FTMS. The KICKR still applies its own simulation. Gear 12 uses the scaled hill unchanged in still air on the reference tyres. The model estimates a 5.5 m rollout per crank turn at neutral and a 6.5% ratio step. It uses cadence up to 115 rpm. The rolling and positive climbing torque terms scale with the ratio and aerodynamic torque with its cube, with soft compression in the outer gears. These are model assumptions, not measured gear ratios or electronic gear commands.

Only the difference from calm air and baseline rolling resistance is added for wind, draft, equipment and wet roads. This correction is limited to ±1.5 percentage points. Hill feel scales road grade alone. The final request is bounded to −6% through +8%. The first request is within −1% to +0.6%. Changes are spaced at least 250 ms apart and limited to +1.8 or −3.2 percentage points per second, at most +0.6 or −1 per update. These limits apply to app requests. Trainer response depends on hardware and Bluetooth.

The ride log shows command count, mean and approximate 95th percentile of Android command confirmation latency, including queue retries and callback processing. This excludes handlebar input delay and mechanical settling. Dynamics adds shift count and time spent requesting slopes beyond the limits. The comparison is simulated and awaits physical testing.

Dynamics CSV exports add end-of-bin controller snapshots for gear, relative ratio, scaled hill, gear and environmental corrections, bounded target, ramped request and clipping flag. The accepted column separately requires a stable acknowledgement throughout the interval. An empty accepted value during a transition is expected.

## First comparison ride

1. Check Rider weight, bike plus kit weight, posture, FTP and terrain difficulty. Keep the previous crank estimate for your baseline. Choose solo, calm and the same equipment between runs.
2. Ride a comfortable constant ERG interval for at least a minute at a steady cadence. End and save. Open Log and expand Trainer accuracy & signal. Look for gaps and delayed updates before interpreting the average signed and absolute differences. Positive bias means reported watts exceeded the accepted target. The comparison excludes the first five seconds after a changed target, zero cadence and power held beyond 1.5 seconds. At least ten eligible seconds are required.
3. In Classic, repeat a familiar Terrain segment in gear 12. A 7% road at 50% difficulty requests a 3.5% slope. Gear 13 adds 0.34 percentage points. Full road grade still drives the virtual physics. The FTMS simulation command retains its existing zero wind and fixed coefficients.
4. To compare power assumptions, select Rider → Position & resistance → Power basis for virtual speed. Hub uses Bluetooth watts directly at the wheel. Crank multiplies those watts by 0.965. The setting takes effect next trainer ride. It does not calibrate the trainer. The two options leave ERG, terrain commands, recorded power, course estimates, demos and AI unchanged. Both choices are modelling assumptions.

The ERG report measures tracking using the same trainer for command and feedback. Independent wattage accuracy requires a separate calibrated reference meter. A separate cadence sensor takes priority when fresh. The optional Wi-Fi readout remains display only. Packet rate uses Bluetooth power arrival times. The age shown includes Android delivery delay. There is no increase to the trainer broadcast frequency.

## Data

Active time is split at received readings and one-second boundaries. Each power value applies until the next one. Events arriving behind the integrated clock apply from the next unconsumed instant and count as delayed. Very late packets (over one second) are rejected. Gaps above 2.5 seconds or ride timer stalls over 1.5 seconds pause the session and request a reset. Up to the watchdog threshold some time can use a held value. The report counts held time above 1.5 seconds. Cadence and watts are rounded to whole units per bin. Power analysis uses complete seconds. Summary work includes the final partial second. The elapsed clock only advances on ticks. Pausing may omit the fraction since the last tick.

New trainer CSV rows use interval start seconds and add duration_s, accepted_erg_w and accepted_grade_pct. Command fields are blank for unknown or changing targets. TCX timestamps and distance use interval ends. Speed, grade, heart rate and optional comparison meter are snapshots. Ascent on routes sums positive profile changes over the distance covered. Exported and historical data from older sessions is left intact.

## Development

Run unreal/precision/build.ps1 from the existing Windows checkout with the staged Peloton 6.8 client, PelotonRuntime, SwitchbackSDK, Chrome and Playwright Core. The patcher checks each anchor. The build reuses out/precision-client and the existing Android signing key. The replay tests exercise the client through mocked Android calls without connecting to a trainer.

Run unreal/clean-local.ps1 to preview compiler output cleanup and pass -Apply to remove the listed files. Finish all builds and close renderers first. This removes debug symbols, shared precompiled headers and loose executable duplicates only when a packaged copy has the same hash. A subsequent build can require a recompile or relink. Keep the staged runtime and source folders.
