# Atlas 5.1 · Cape Peninsula preview

## Riding

Open Host on the PC and wait for Unreal. Type D and press Enter. On Ride, select a Cape section and click Load showcase. If prompted, pair with the address and code shown in Host. Wait for Live PC video and choose Start Unreal demo. The first session defaults to Chapman’s Peak, km 80–81.

During a streamed ride, use Camera to cycle through Chase, First person, High chase, Side and Orbit. The last two are PC views. The rider editor saves to this installation's profile. Dimensions affect simulated speed. Visual proportions are bounded to keep hands and feet within reach. An orbit shot can hide nearby rivals when they block the lens.

For Android, install Switchback-Atlas.apk alongside Horizon. Use a trusted home network. Open Host without opening a PC viewer. In Ride, pair with the displayed address and code. The host accepts one viewer on TCP 9399 and keeps Unreal signalling and motion on loopback ports 9398 and 9397. The companion sends the route, ride telemetry and rider dimensions to that PC. Q and Enter closes Host. Check profile and trainer limits before trying hardware. Android and KICKR operation in this version still need physical testing.

## Rebuild

Use the Windows Unreal 5.9 and Android tools from the Horizon project. Source overlays reuse Horizon lighting and scenery. The desktop grid is optional. Run the following from the repository root. The terrain compiler uses NumPy and Rasterio and may download missing public tiles.

    python unreal/atlas/terrain.py
    powershell -ExecutionPolicy Bypass -File unreal/atlas/build.ps1
    powershell -ExecutionPolicy Bypass -File out/AtlasRuntime/apk.ps1
    node --test engine.test.cjs race.test.cjs pacing.test.cjs unreal/*.test.cjs unreal/atlas/staged.test.cjs
    node unreal/atlas/ui.cjs

Run check.ps1 separately with -Sweep for the accelerated terrain traversal, -Record for video or no arguments for the desktop tests. The sweep loads each mesh and advances, skipping elapsed riding time. Run showcase.cjs --hd --districts --quick with the host output redirected to unreal/atlas/host.log for gallery captures. Keep logs private. Copy gallery.html to out/atlas-review/index.html and transcode the recorded ride.webm to Atlas.mp4 there.

## Data and limits

The 3,549 × 6,223 grid combines the existing [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) with [ESA WorldCover 2021](https://doi.org/10.5281/zenodo.7254221). See the repository README for credit and licence details. Elevation is interpolated from approximately 30 m source samples. The approximately 10 m land-cover cells guide the environment. Roads follow the bundled third-party GPX. The city blocks, vegetation, riders and equipment are procedural. The [stadium](https://www.cape-town-heritage.co.za/landmark/cape-town-stadium.html) and [lighthouse](https://www.cape-town-heritage.co.za/heritage-site/green-point-lighthouse.html) are approximate models at published coordinates. The gallery is a selection of stills. Satellite photography, surveyed building footprints, MetaHumans and photo-based likenesses are outside this first preview.
