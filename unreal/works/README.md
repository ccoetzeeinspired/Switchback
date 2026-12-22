# Works 6.5 · Race workshop

[Ride guide and map credits](Ride%20guide.txt) · [Forge physics and setup](../forge/README.md)

Mix three frames, three wheelsets and three handlebars. The three digits in the garage identify the frame, wheels and bars, each numbered from 1 to 3. Codes contain no GPS or personal data. Three local slots store independent builds. Live rides use the selected parts in the speed integration, the Unreal renderer and the saved log. The 200-byte host packet keeps the jersey in the low byte and carries the combination index above it. Use the matching PC host and companion.

The garage runs each combination through the solo pacing engine on the current course. The desktop lab also accepts a local GPX, displays an elevation profile and compares cumulative and sector times against the best other bike in the shortlist. It uses the companion GPX parser. Missing elevations produce a flat course. The film previews use fixed builds. The illustration follows the selected parts.

## Model limits

[Forge](../forge/README.md) describes the simplified section model. Works assigns 0.025 m² to the reference frame, 0.020 m² to the wheels and 0.005 m² to the bars. Representative top sections are 48 × 17, 25 × 25 and 32 × 28 mm. The lookup scales each drag contribution independently. Mass and rolling coefficients are game assumptions. Body position stays under rider control. The solver omits interactions between components and rider, and course forecasts omit braking, traffic and drafting. Small time differences describe the model only.

## Build

Start from the 6.4 tools and generated local maps, including the optional Umbrail inputs for the four-region test. Ports are 10197–10199. The Android preview installs as local.switchback.atlas65. Keep host logs private.

```powershell
New-Item -ItemType Directory -Force out/Atlas65/Saved
Copy-Item out/Atlas64/Saved/*.bin,out/Atlas64/Saved/earth.rgb out/Atlas65/Saved
node unreal/works/bars.cjs
./unreal/works/build.ps1
./out/WorksRuntime/apk.ps1
node unreal/works/studio.cjs
node unreal/works/ui.cjs
node --test unreal/works/*.test.cjs
./unreal/works/Launch.cmd
```

For local media use the [Forge capture workflow](../forge/README.md) with unreal/works/showcase.cjs and its own host log. Switches are --umbrail, --summit and --forest. Encode the captures in out/works-review as H.264 MP4 and extract one JPG for each with the same basename. Run `node unreal/works/ui.cjs --films`, `node unreal/works/portable.cjs` and `node --test unreal/works/portable.test.cjs`. The portable HTML embeds the stills and runs locally without the renderer. It excludes film files and app pairing.
