# Genesis · Studio 01

A Blender study for the next generation of Switchback athletes and bicycles. The PC and Android ride runtime remains [Peloton 6.8](../peloton/README.md).

The **Veyra Strata** is an original road bike built in metres. It includes a shaped carbon frame, two 52 mm rims, 24 spokes per wheel, disc brakes, a 12-sprocket cassette, paired chainrings, a linked chain, cockpit, saddle and bottles. The static GLB feeds a local Three.js viewer. Select a camera and paint colour, or drag and zoom freely.

The **Apex rider** uses MakeHuman geometry and skin weights consolidated into 17 independently posed deformation bones. A two-link solve places knees and elbows between moving hips, fixed grips and pedal-driven ankles. One seated revolution occupies frames 1–20 at 30 fps and closes at frame 21. The cranks, pedal platforms, chain, jockey wheels, cassette and wheels share a 52/13 gear. This is a visual rig. It does not calculate muscle force or simulate chain dynamics.

The kit uses rest-space material masks on the body mesh. Fingers and accessories use a fixed fit. Further work includes grips, cloth, hair, skin, standing transitions, joint hierarchy, optimisation and integration with cadence packets. No real-time performance is inferred from the offline renders.

## Reproduce locally

Run from the project root on Windows with Node dependencies installed. The portable Blender setup verifies the official archive checksum. The asset script checks the hashes of five CC0 data files. The builder writes under the ignored out/genesis folder. Copy any edited scenes before rebuilding.

```powershell
./unreal/genesis/setup.ps1
./unreal/genesis/assets.ps1
$bl="$env:LOCALAPPDATA\SwitchbackSDK\blender-4.5.15-windows-x64\blender.exe"
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- profile detail three hq
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- rider motion full portrait back hq
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/validate.py
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/export.py
node unreal/genesis/viewer.cjs
./unreal/genesis/film.ps1
```

Use FFmpeg with libass and libx264 for the silent 12-second film. Pass its path using -FFmpeg if needed. Chrome is used for viewer tests. Omit motion and hq for faster still previews. Use cpu to force software rendering. The GLB and the self-contained HTML contain the bicycle only.

## Sources

* [Blender 4.5 LTS](https://download.blender.org/release/Blender4.5/) runs locally as a separate application.
* [MakeHuman data](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) includes base.obj, the default rig and weights, caucasian-male-young and universal-male-young-maxmuscle-averageweight targets. These assets are [CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md). Only the body group is used.
* [Three.js](https://github.com/mrdoob/three.js/blob/r160/LICENSE) powers the showroom. The standalone file includes the MIT notice.
