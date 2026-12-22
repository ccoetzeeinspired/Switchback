# Switchback Apex 9.0

A Windows Unreal ride preview for a single rider. The existing Peloton Android companion can continue handling the trainer, Click controls, workout logic and video playback. The desktop demo uses simulated data. See the [ride guide](Ride%20guide.txt).

## Milestones

- The remaining Genesis 7.x work brings the [Blender athlete](../genesis/README.md) into a repeatable export. Two 20-sample cycles cover a seated rider and an out-of-saddle climb. They share the same vertex order, material roles and triangle table. The export removes frame roll and converts the lateral axis to match Unreal.
- The 8.x renderer interpolates the two cycles at the player's crank phase. It uses the existing smoothed grade and cadence response to vary standing effort. Wheel speed still follows virtual road distance. The three frame families, rims, cockpits and kit colours remain selectable.
- Apex 9.0 connects this rider to the local PC demo, phone host, existing course and race systems. The classic shortcut selects the prior rider. The original 6.8 host stays separate.

This is an animated player model. Opponents keep the lighter procedural geometry. The baked rider uses one body size, fixed hand placement on the hoods and vertex colours. It omits the studio hair fibres, high resolution fabric displacement, independent gaze and drop-bar tuck. Profile mass and equipment still affect the simulation. This preview uses the existing ride cameras. Choose chase, side or orbit to see the player.

## Local verification

The 9.0 asset contains 39,267 vertices, 72,718 triangles and 40 poses in 19,877,860 bytes. The 1080p desktop demo ran through the packaged Unreal renderer and WebRTC viewer, switching between chase, side, orbit and wheel views. In a 26.75 second recording the browser observed 57.0 video callbacks per second, 8 dropped frames out of 1,533 and a longest callback interval of 242 ms. The classic comparison observed 59.3 callbacks per second and 3 drops out of 1,589. These measurements cover the complete recording path on one PC. The phone link and hardware still need on-bike testing.

## Windows build

Start with a local [Works 6.5](../works) packaged Development build under out/Atlas65, the [Peloton 6.8](../peloton) host and client, and the [Genesis](../genesis) MakeHuman inputs. Match the installed engine to the staged content. The scripts default to UE 5.9 and use SWITCHBACK_ENGINE when set. Use Blender 4.5, Node, Chrome, Playwright Core and FFmpeg. Run from the repository root.

```powershell
./unreal/apex/bake.ps1 -Blender $bl
./unreal/apex/build.ps1
node unreal/apex/prepare.cjs
node --test unreal/apex/athlete.test.cjs unreal/apex/host.test.cjs
./unreal/apex/desktop.ps1
./unreal/apex/Launch.cmd
```

The renderer build stages a copy of the existing cooked Windows runtime and compiles the game module against the same engine. Close any active Apex host before rebuilding. Assets and binaries are local. Keep the project directory in place for the launchers. Do not publish host logs, codes or personal route history.

## Motion file

The little-endian SB90 file has a four-byte magic, three uint32 counts (vertices, indices, samples per cycle), one RGB plus role byte per vertex, and uint32 triangle indices. The seated and standing streams each contain 20 poses. Each vertex stores three signed 16-bit positions in tenths of a millimetre and three signed normal components scaled by 32767. pack.cjs sorts the triangle records and requires identical topology. athlete.test.cjs checks all poses, including the transition from sample 19 to zero. Runtime header, length and index checks allow a fallback when the asset is missing or structurally invalid.

## Ride capture

With no other host running, use `node unreal/apex/capture.cjs --ffmpeg=PATH` for a local WebRTC recording of the Cape Town route. Pass --classic for the previous model. The film uses a scripted cadence interval, camera switches and synthetic race audio. Captures and metrics go under out/apex-review. No Bluetooth trainer is needed.

## Road clearance

Apex builds one spatial index for the selected course, shared across terrain tiles. It samples the rendered two-metre road chords with at most two metres between samples. The extra metre of margin covers the space between samples. Mapped buildings are excluded if their walls or roof fan approach within seven metres of the centreline. Generated homes use a 5.5 m buffer around their oriented bounds including eaves. Nearby buildings may disappear, even across grade-separated roads. No route coordinates or gradients are changed.

After building and preparing the client, run `node unreal/apex/audit.cjs` with Chrome, Playwright Core, Python, NumPy and Shapely 2 available. The audit loads the full bundled Cape course in the packaged renderer on a dedicated loopback port and saves three chase views around the first kilometre crossing. It compares logged exclusions to independent segment distances for all mapped walls. Local test output goes under out/road-audit-*. The desktop host uses PassClear.exe so the original Pass.exe can stay in place.

This check covers mapped buildings on that course. It does not validate surveyed positions, terrain, bridge decks, roadside objects, or every user GPX.

On the 108.869 km Cape fixture, the audit covered 54,434 road segments, 13,579 buildings and 114,391 walls. All 65 buildings with a wall inside the seven-metre buffer were among the 84 exclusions. The 485 m, 508 m and 529 m chase captures showed clear asphalt through the former crossing.
