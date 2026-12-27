# Precision 6.9 · Android companion for Apex

Install Switchback-Precision.apk over Peloton 6.8. The package ID remains local.switchback.atlas68 and the version code advances to 69. Keep the installed app and its local history. The same Apex 9.0 phone host supplies the video. Android normally blocks an in-place downgrade.

## First comparison ride

1. Check Rider weight, bike plus kit weight, posture, FTP and terrain difficulty. Keep the previous crank estimate for your baseline. Choose solo, calm and the same equipment between runs.
2. Ride a comfortable constant ERG interval for at least a minute at a steady cadence. End and save. Open Log and expand Trainer accuracy & signal. Look for gaps and delayed updates before interpreting the average signed and absolute differences. Positive bias means reported watts exceeded the accepted target. The comparison excludes the first five seconds after a changed target, zero cadence and power held beyond 1.5 seconds. At least ten eligible seconds are required.
3. Repeat a familiar Terrain segment in gear 12. A 7% road at 50% difficulty requests a 3.5% slope. Gear 13 adds 0.34 percentage points. Full road grade still drives the virtual physics. The trainer request is limited to -6% through +8%. Terrain has no wattage cap. Wind and drafting affect virtual motion. The FTMS simulation command retains its existing zero wind and fixed coefficients.
4. To compare power assumptions, select Rider → Position & resistance → Power basis for virtual speed. Hub uses Bluetooth watts directly at the wheel. Crank multiplies those watts by 0.965. The setting takes effect next trainer ride. It does not calibrate the trainer. The two options leave ERG, terrain commands, recorded power, course estimates, demos and AI unchanged. Both choices are modelling assumptions.

The ERG report measures tracking using the same trainer for command and feedback. Independent wattage accuracy requires a separate calibrated reference meter. A separate cadence sensor takes priority when fresh. The optional Wi-Fi readout remains display only. Packet rate uses Bluetooth power arrival times. The age shown includes Android delivery delay. There is no increase to the trainer broadcast frequency.

## Data

Active time is split at received readings and one-second boundaries. Each power value applies until the next one. Events arriving behind the integrated clock apply from the next unconsumed instant and count as delayed. Very late packets (over one second) are rejected. Gaps above 2.5 seconds or ride timer stalls over 1.5 seconds pause the session and request a reset. Up to the watchdog threshold some time can use a held value. The report counts held time above 1.5 seconds. Cadence and watts are rounded to whole units per bin. Power analysis uses complete seconds. Summary work includes the final partial second. The elapsed clock only advances on ticks. Pausing may omit the fraction since the last tick.

New trainer CSV rows use interval start seconds and add duration_s, accepted_erg_w and accepted_grade_pct. Command fields are blank for unknown or changing targets. TCX timestamps and distance use interval ends. Speed, grade, heart rate and optional comparison meter are snapshots. Ascent on routes sums positive profile changes over the distance covered. Exported and historical data from older sessions is left intact.

## Development

Run unreal/precision/build.ps1 from the existing Windows checkout with the staged Peloton 6.8 client, PelotonRuntime, SwitchbackSDK, Chrome and Playwright Core. The patcher checks each anchor. The build reuses out/precision-client and the existing Android signing key. The replay tests exercise the client through mocked Android calls without connecting to a trainer.

Run unreal/clean-local.ps1 to preview compiler output cleanup and pass -Apply to remove the listed files. Finish all builds and close renderers first. This removes debug symbols, shared precompiled headers and loose executable duplicates only when a packaged copy has the same hash. A subsequent build can require a recompile or relink. Keep the staged runtime and source folders.
