# Ride coach

## Plan on the companion

1. Set your FTP under **Rider**. Check the bike, wind and road settings. Pair the trainer before making a plan for a trainer session.
2. Select your route in **Ride**. Open **Ride coach · Plan by time**, or go to **Today → Plan my route by time** for the current route.
3. Set a time budget of 5–720 minutes or choose **Whole route**. Pick **Personal**, **Easier** or **Custom** power. Choose **Preview my ride**.
4. Read the estimated distance, climbing, highlighted profile and quarter-time checks. The hill callout looks for a five-minute interval with substantial ascent. Use **Select first … km** to change the selected course to the estimated section. The preview alone leaves the course unchanged.
5. For optional in-ride cues use **Free ride** with **Terrain**, preview again and check **Show pacing cues on my next ride**. The cue appears next to the gap clock. Settings changes invalidate the plan. A race, ERG session, assessment or quick test cannot receive active coaching.
6. Choose **Save & end** whenever you are done. Under **Log → Ride coach · Effort review**, inspect power, heart rate and terrain splits. Choose **Preview remaining route** after an early stop, or reopen the original course and use **Continue from …**. Each ride is logged separately.

## How to interpret a plan

The Personal estimate uses up to eight of the newest qualifying local KICKR rides in the last 42 days. A ride must last at least half the time budget, bounded to 10–60 minutes. The whole-route option uses a 30-minute minimum. The coach excludes demos, imports, ERG response tests, incomplete sample recovery, missing power, more than one telemetry pause, and sessions where stale power accounts for over 1% of ride time.

The estimate takes the median of each ride's average power divided by its saved FTP, limits it to 45–65% and multiplies by today's saved FTP. With fewer than three qualifying rides the starting estimate is 60%. Easier reduces the target by 15%. Custom accepts 30–650 W. The planner uses a 30 W floor. These are editable simulation assumptions. They cannot establish fitness, readiness, safe exertion or a sustainable duration. The coach highlights sessions longer than the recent history and offers a shorter preview.

The forecast uses the active RoadLab model where available and the existing solo pacing simulation elsewhere. A binary search finds distance at the chosen time from the simulated arrival times. Gains sum the positive elevation changes including the fractional interval at the endpoint. The five-minute comparison samples every 30 seconds with a 15 m ascent threshold. Stops, drafting, variable output and setup differences can alter your actual time.

Selecting a section rounds down to a track sample and retains GPS, timing arrays, direction and distance offset. This requires at least two intervals of road. Clear attached video before trimming. A new forecast starts from rest on the selected section. **Choose a section → Reset** restores the original route. The optional reminder uses active time and a ±10% power band. It cannot stop a ride, shift, set a power cap or send trainer commands.

## After an effort

The review reads saved samples on demand. It counts coasting in average watts and excludes zero cadence from pedalling averages. Uphill and downhill splits use grades of at least +2% and at most −2%. Heart-rate coverage is the share of active sample time with a positive reading. A split needs 75% coverage to display a mean. A missing reading stays blank.

For rides of at least 12 minutes without flagged power interruptions, the coach compares one-minute windows in the first and last thirds. Each minute needs 90% HR and pedalling coverage, average power of at least 40 W and a power standard deviation at most 15% of the mean. The comparison pairs minutes without reuse, within 8 rpm and the larger of 8 W or 5% of early power. It reports the median later-minus-earlier HR difference only when at least three pairs qualify. This is a descriptive comparison. Environmental conditions and sensor quality can affect it.

For rides recorded with the coach, continuation matches a local route profile, direction and geometry fingerprint. The latest matching local KICKR attempt must have covered at least 100 m. The button rounds down so the same road sample may appear on both rides. For an unsaved GPX, **Preview remaining route** can use the course snapshot held with the log. A saved section may be the only road available in that snapshot. Opted-in diagnostics include only planned watts, seconds and distance under `summary.coach`. No route name or position is added to the diagnostics by the coach.

## Staging and checks

Run `node unreal/coach/stage.cjs <client-directory>` on a newly staged companion after RoadLab. The module also exports the staging function. Like the companion, the JS is loaded locally. There is no service or account.

- `node --test unreal/coach/coach.test.cjs` covers personalization, irregular time grids, climbing, reversed sections, continuation, sensor coverage, matched minutes and fractional bins.
- `node unreal/coach/check.cjs <client-directory>` uses an isolated Chrome context with a simulated KICKR. It checks pacing plans, saves, diagnostics privacy, continuation, and identical control requests and virtual distance with and without coaching.
