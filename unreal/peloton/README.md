# Peloton 6.8 preview

[Ride guide](Ride%20guide.txt) · [Weather and drafting model](../tempest/README.md)

### Try the experiment

In Race Lab, choose 600 m, 1.5 km or 3 km. Select a rival level and run both races. You ride at the selected lab power on the opening section of the course. Each race starts from rest. The finish comes earlier if the route is shorter. Set your bike, route, weather and power below the replay.

Teams adds four pairs to the existing field. Independent runs the previous tactics on the same course. Both fields still attack, chase and draft. Only the rivals change strategy. The rider has no team or automatic power changes. Times are model estimates. Unfinished riders at 30 simulated minutes receive a DNF.

| Team | Riders | Role |
| --- | --- | --- |
| Jetstream | Nico and Luca | Lead-out and sprint |
| Meridian | Zoe and Iman | Longer sprint preparation |
| Altura | Thandi and Ari | Climbing and attacking |
| Wildfire | Mia and Kai | Breakaway efforts |

Use the time slider or jump to a move. The overhead diagram straightens the road and rescales it around the active group. Each frame samples the simulation roughly once a second. Riders disappear from the diagram at the line and keep their times in the table.

### Ride behaviour

Ride a distance route with rivals enabled. Tap Race Radio to inspect the teams, efforts and gaps. The AI issues power and wheel-following requests. The normal race physics, energy budget, passing rules and collision checks still apply. Riders may rotate pulls in a break, chase a rival team's move, save a sprinter or recover. Crosswind riders seek the downwind side of a wheel within their available road space. Echelon indicates steering intent. The energy gauge tracks the remaining attack reserve in the game model.

### Local build

Stage the [Tempest build](../tempest/README.md) including both Storm Lab HTML files. The Android package is separate and the PC host shares the existing renderer. Use a single host at a time.

```powershell
node unreal/peloton/prepare.cjs
node --test unreal/peloton/*.test.cjs
node unreal/peloton/verify.cjs
./out/PelotonRuntime/apk.ps1
./unreal/peloton/Launch.cmd
```

Browser tests use Chrome and Playwright Core. The standalone Switchback Race Lab.html under out/peloton-review uses local stills and runs offline. For a full 600 m demo recording, follow the [Forge workflow](../forge/README.md) with the Peloton host log and `node unreal/peloton/showcase.cjs --hd --video --final`. Run `node unreal/peloton/film.cjs` to produce telemetry subtitles for FFmpeg. Keep local host logs private.

Open out/peloton-review/replay.html with Sprint.mp4 and race-data.js beside it to watch the recorded race with a synced leaderboard. The video shows the demo rider. The board tracks all eight rivals from the same recording.
