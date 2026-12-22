# Genesis 7.5 · Studio 06

A Blender study for the next generation of Switchback athletes and bicycles. The [Apex 9.0 desktop preview](../apex/README.md) uses a reduced version of the rider with the [Peloton companion](../peloton/README.md).

The **Veyra Strata** is an original road bike built in metres. It includes a shaped carbon frame, two 52 mm rims, 24 spokes per wheel, disc brakes, a 12-sprocket cassette, paired chainrings, a linked chain, cockpit, saddle and bottles. The static GLB feeds a local Three.js viewer. Select a camera and paint colour, or drag and zoom freely.

The **Apex rider** uses MakeHuman geometry and skin weights consolidated into 17 independently posed deformation bones. A two-link solve places knees and elbows between moving hips, fixed grips and pedal-driven ankles. One seated revolution occupies frames 1–20 at 30 fps and closes at frame 21. The cranks, pedal platforms, chain, jockey wheels, cassette and wheels share a 52/13 gear. This is a visual rig. It does not calculate muscle force or simulate chain dynamics.

The kit uses rest-space material masks on the body mesh. Fingers and accessories use a fixed fit. Future work includes animated braking, fabric simulation, joint hierarchy, optimisation and integration with cadence packets. No real-time performance is inferred from the offline renders.

## Weight transfer · 7.5

Use **Transfer.html** to switch between rigs at the same point in the climb. Select **Right stroke**, toggle **Joints**, and switch to 7.4. Both arm chains are visible through the torso. Orange marks the rider's right and mint marks the left. The height plot is the right shoulder height minus the left in world space. Elbow angles measure the interior angle between the upper arm and forearm. Bike roll is the signed rotation around the forward axis.

The pedal phase and seated-to-standing transition drive chest rotation, pelvic yaw and shoulder glide. A soft reach limit leaves the elbows room to bend. Each shoulder blade deforms the underlying body, jersey and trim together. The forearm shape keys follow reach and stroke. This is an authored animation. The rig values describe poses and cannot measure force or diagnose bike fit.

Keep the 7.4 scene for comparison. With the same prerequisites as below run from the project root.

```powershell
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- rider human expression texture transfer sequence
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/portraits.py -- transfer previous sequence
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/human_test.py -- transfer
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/joints.py
node unreal/genesis/transfer.cjs
```

The output folder is out/genesis/transfer. Substitute proof for sequence to check three poses, then use portraits.py -- transfer sequence to render the saved 7.5 scene. The video repeats four pedal revolutions three times. The offline viewer uses paired images, with joint positions projected from each scene through the same camera track.

## Second skin · 7.4

The offline comparison player **Surface.html** pairs five still studies and 80 matching frames. Drag the divider while playing, or use the version buttons to inspect an entire frame. Use **Magnify** to see the temple, skin or seams up close. **Surface.mp4** plays the new shot three times at normal speed.

Build 7.3 below first. Keep its unmodified Genesis.blend and take_0001.png through take_0080.png for the comparison. From the root, run the following with the same prerequisites.

```powershell
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- rider human expression texture sequence
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/human_test.py -- texture
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/portraits.py -- texture previous
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/portraits.py -- texture
node unreal/genesis/surface.cjs
```

All new renders and the editable scene go to out/genesis/texture. Pass the FFmpeg path as the first argument to surface.cjs if needed. The two fabric maps are packed inside the scene. Independent displacement modifiers vary the folds based on the shoulder-to-hand span sampled during rig creation. Arm edits require rebuilding those keys. The knit uses undeformed coordinates. The 8,160 tapered hair strands are attached to the helmet mount. Hair and cloth dynamics remain future work.

## Between breaths · 7.3

The portrait uses the 7.2.1 rider and contact constraints. The expression pass adds animated eyelids, lashes, cheek and brow tension, lower lip and jaw motion, and eye rotations about the two globe centres. Upper teeth sit behind the lips. A procedural clear coat follows the skin over the cheekbones, forehead and nose. The camera follows the helmet through four crank revolutions. The visor is hidden for the study.

Use the same prerequisites as 7.2. Run from the repository root with Blender 4.5, FFmpeg, Chrome and playwright-core available. The output directory is out/genesis/expression.

```powershell
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- rider human expression sequence
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/human_test.py -- expression
node unreal/genesis/breath.cjs
```

Replace sequence with proof to render four preview frames. The viewer needs the full sequence. Pass an FFmpeg executable path to breath.cjs if needed. Breath.html embeds all 80 images and the five rig channels. Breath.mp4 repeats the 24 fps shot three times. The source scene is Genesis.blend.

The percentages show shape key values. Head turn is yaw in the studio and eye turn is yaw relative to the helmet. Breathing and expressions are authored for this specific animation. They are independent of power or trainer data.

## Human study · 7.2

Use the same prerequisites as below. Once setup.ps1 and assets.ps1 have completed and $bl points at Blender, run the following from the project root. The scripts save to out/genesis/human. Pass the executable path as the first argument to athlete.cjs if FFmpeg is outside PATH.

```powershell
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- rider human sequence
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/human_test.py
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/portraits.py
node unreal/genesis/athlete.cjs
```

If the saved 7.1 motion/Rider.blend is available, run previous.py in Blender before athlete.cjs to include the five optional comparison renders. The earlier model wears its visor in all views.

For optional fit comparisons, place the original 7.2 Eyes.png and Jersey.png in out/genesis/human as beforeEyes.png and beforeJersey.png before running athlete.cjs. Choose Before fitting on Portrait or Jersey to toggle between the poses.

Open Athlete.html offline. Details has six close-ups. In motion plays the four-turn loop at 72 rpm, with a timeline, stage selection and slow playback. Ride.mp4 repeats the sequence three times. Genesis.blend includes the study cameras and pose markers. Toggle the Prism objects to see the eyes.

The animation blends two riding positions with moving targets for both pedals and both hands. The chest rises over the four revolutions, the head checks to the side and leg shape keys follow crank phase. The jersey uses a skinned shell plus separately weighted tailoring. Gloves are a fixed grip, with finger segments deformed from the original MakeHuman weights. Eyebrows and short beard strands follow the head. Skin colour and pores are evaluated in rest coordinates.

This is an authored cycling study. The lens-free portrait uses a fixed facial expression. The jersey has no dynamic cloth simulation, and the motion does not model individual muscle forces. The comparison with a real athlete is qualitative. The Blender scene has not been integrated in the live simulator.

## Motion study

The shoe camera follows the right pedal spindle at 90 rpm. Each foot now blends into the last over the lower shin and rotates with its own platform. The standing scene uses 72 rpm, a forward hip position and a rolling frame pivot on the tyre contact line. Its hand and foot targets follow the bicycle. These are two discrete loops with authored pitch curves.

The Blender validator measures the evaluated mesh in pedal coordinates at 100, 120 and 145 mm above each spindle. It checks both sides on all 21 poses, including closure, platform contact, grips and wheel phase. The minimum width check guards against the original ankle collapse. It does not guarantee collision-free movement between samples.

## Reproduce locally

Run from the project root on Windows with Node dependencies installed. The portable Blender setup verifies the official archive checksum. The asset script checks the hashes of five CC0 data files. The builder writes under the ignored out/genesis folder. Copy any edited scenes before rebuilding.

```powershell
./unreal/genesis/setup.ps1
./unreal/genesis/assets.ps1
$bl="$env:LOCALAPPDATA\SwitchbackSDK\blender-4.5.15-windows-x64\blender.exe"
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- profile detail three hq
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- rider study motion ankle full hq
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/studio.py -- rider climb study motion portrait back hq
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/validate.py
& $bl -b --factory-startup --python-exit-code 1 -P unreal/genesis/export.py
node unreal/genesis/viewer.cjs
./unreal/genesis/film.ps1
node unreal/genesis/motion.cjs
```

Use FFmpeg with libass and libx264 for the silent 13-second film. Pass its path using -FFmpeg if needed. Chrome is used for viewer tests. Omit motion and hq for faster still previews. Use cpu to force software rendering. The GLB and Strata showroom contain the bicycle only. Motion study.html in out/genesis/motion embeds the three rendered image sequences. For the optional Compare view, run compare.py in Blender before building the HTML with the original Studio 01 Rider.blend in out/genesis. The original scene can be built from commit 5d0c9ad.

## Sources

* [Blender 4.5 LTS](https://download.blender.org/release/Blender4.5/) runs locally as a separate application.
* [MakeHuman data](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) includes base.obj, the default rig and weights, caucasian-male-young and universal-male-young-maxmuscle-averageweight targets. These assets are [CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md). Only the body group is used.
* [Three.js](https://github.com/mrdoob/three.js/blob/r160/LICENSE) powers the showroom. The standalone file includes the MIT notice.
