# Ride with video

Select a route, direction and section, then open **Ride → Ride with video**. Attach a local, seekable video of that road in the same direction. A short stretch works. The companion follows virtual distance and returns to Unreal or standalone scenery in the gaps. Local footage replaces the riding view during filmed stretches. It does not generate new camera angles or put the animated riders into filmed frames.

Use **Whole route** for a continuous recording of the entire selected section. Set the in and out times in seconds. **Use GPX timestamps** follows the original route clock between those bounds when the route has timestamps. Uncheck it for a constant recording speed.

## Match a camera track

1. Choose **Landmarks → Match a camera GPX** on a route with GPS coordinates. Use the GPX recorded with your video. The route and camera files may have different start and finish points.
2. Set **First point** to the video time of the first GPS sample. If the camera started 12 seconds after GPS, enter −12. If GPS started 12 seconds after the camera, enter 12.
3. Choose **Align from GPX**. Review the coverage strip and landmarks. Orange and pale green show filmed sections. Dark stretches use scenery. Check alignment near switchbacks, overlapping roads and bridges. Edit individual points as needed.
4. **Save timing** keeps one set of landmarks in local browser storage. After restarting, reattach the same video to the same section. The app checks route identity, video duration, size and last-modified time. Changing routes or sections clears the attachment. **Forget saved timing** removes the saved copy.

The matching step uses a 3D spatial index of the companion’s sampled route. It rejects distant points, conflicting headings and ambiguous matches. Discontinuous track segments, time gaps over 12 seconds, large jumps and long stops can split coverage. A candidate stretch needs at least three points and 20 m of forward progress. GPS noise, switchbacks, route simplification and camera clock drift can still produce errors. Use an unedited, continuous recording for automatic alignment. Input limits are 8 MB and 80,000 timestamped points.

## Manual timing or CSV

Open **Find landmarks in the video**, pause on a frame, enter its distance in metres from the selected start and click **Mark frame**. Each clip needs two or more points. Enter additional points where recording speed changed. A new clip can start at the same distance to skip a stop, or farther along to skip an unfilmed stretch.

Alternatively, enter or import a CSV of up to 300 kB and 10,000 intervals. The header is optional. The clip number defaults to 1.

```csv
distance_m,video_s,clip
0,4,1
150,26,1
410,50,1
410,82,2
640,108,2
890,110,3
1300,150,3
```

At 410 m the picture jumps from 50 s to 82 s. From 640 m to 890 m the renderer fills in. The video resumes at 110 s. Times and distances must increase within each clip. Only one local video file is attached per ride.

## Playback and verification

The video stays on the device. Timing is computed locally. Playback is muted and bounded to 0.25×–3.5×. Small deviations adjust playback speed. Large errors trigger a seek. Very slow motion, fast descents and sparse video keyframes can produce jumps. The original live PC stream continues beneath the footage when linked. Stream loss still invokes the usual pause logic. A phone handling two concurrent decoders may struggle. Standalone rides use a single decoder during playback.

The patch runs after the other companion patches via `require('./unreal/footage/stage.cjs')(dir)`, where `dir` contains the fresh staged assets directory.

```powershell
node --test unreal/footage/timing.test.cjs unreal/footage/match.test.cjs
# Set FFMPEG to the executable if it is not on PATH.
node unreal/footage/check.cjs out/your-staged-client
```

The browser check generates a small silent test MP4 in memory. It covers automatic GPX matching, marking, CSV import, invalid input, saved timing, a paused seek, media playback, standalone fallback and a simulated PC layer. It does not verify Android hardware decoding or a live WebRTC connection.
