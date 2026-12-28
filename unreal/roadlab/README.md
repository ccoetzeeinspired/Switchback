# Route physics for the companion

Open **Rider → Free ride physics** and choose **Corners + surface**. A fresh installation selects the demo-only option. The trainer option is a separate choice. Existing saved physics preferences carry over. **Asphalt** is the neutral road surface. Choose one surface for the entire route. Air temperature and humidity refer to the simulated route.

On **Ride**, select a route with GPS points and allow the solo estimate to settle. **Preview bends** appears when the model predicts meaningful braking. The list shows up to six corners in route order, prioritised by estimated braking energy. Tap a bend to move the preview to its approach. This leaves the selected route, start line and trainer untouched. During a ride, the guidance line can indicate an upcoming left or right bend and virtual braking. The log includes time and estimated energy dissipated under virtual braking. These are simulator outputs, unsuitable for outdoor cornering advice.

### Scope

* Solo routes and virtual pace partners share the course physics when enabled. **Finish time calculator**, the route ETA and **Ride coach** use the same force model and corner limits. Forecasts exclude drafting, rider fatigue, stops and a partner's behaviour. The route ETA assumes 65% of FTP in Terrain mode or the grade-adjusted ERG target. Live efforts can differ. The separate wind strategies, bike comparison tools and race opponents retain their existing models.
* On hardware, choose **Corners + surface · demo and trainer** and Classic controls to opt in. Existing model options are still available. Workouts, checks, races and active Dynamics keep their prior motion paths. The model never writes a Bluetooth command or changes recorded watts. A different virtual speed changes when the route reaches the next grade and can affect the existing grade-based controls.
* Diagnostics record the selected surface in `config.air`, totals in `summary.roadStats`, and a `brake` event when braking begins. The event fields are route distance in metres, approximate approach speed and modelled bend speed in km/h.

### Method and limits

The model reuses the production signed wind forces, frame and wheel drag, shelter, rolling losses and air density. The speed solver balances crank or hub work against the road load at the midpoint of each step. It resamples slope and elevation along the moving path. Live motion integrates in steps up to 50 ms, forecasts up to 125 ms. The inverse time calculator searches whole watts and pauses periodically to keep the UI responsive. Route or profile changes cancel a stale prediction.

The 7.3 baseline rolling coefficient is adjusted by −0.001 for smooth tarmac, +0.0015 for chip seal or +0.004 for packed gravel. Equipment and rain remain additive. Rotating mass starts at 1.25 kg equivalent and includes 72% of the selected wheel mass difference against the reference build. These are adjustable model assumptions, not measurements of specific tyres or wheels.

For evenly sampled routes the difference in adjacent compass headings gives local curvature. The model skips unusable points, implausible gaps and routes coarser than 40 m per sample. Absent coordinates leave the rolling, airflow and slope models active. The dry corner target uses 3.2 m/s² lateral acceleration. The storm model scales that budget with local wetness. A backward pass uses a nominal 1.95 m/s² deceleration to anticipate each turn, including adjacent turns. Reduced grip on rough surfaces lowers both budgets. GPS noise, simplified hairpins and coarse sampling can change these estimates. The model has no measured road banking, oncoming traffic or sight-line data.

### Integration and tests

Call `require('./unreal/roadlab/stage.cjs')(dir)` once on a fresh 7.3 staging directory before the coach stage. The patcher verifies unique hooks before writing. The model runs locally and uses the route already loaded by the companion. No network access, local profile export or extra imagery is required.

Run `node --test unreal/roadlab/model.test.cjs unreal/roadlab/ride.test.cjs`. The Chrome replay uses a temporary copy of the staged 7.3 client. It skips if the local client is absent. With the optional local Cape profile, it compares the full-course live integrator against the preview at 200 W in still air and a seeded storm. This checks numerical consistency only. Hardware ride verification remains outstanding.
