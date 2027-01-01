## Pre-race configuration · feature branch

Quick Race now waits for Start Race. The setup form restores the saved distance, layout, grid, forecast, time, starting compound and skill. Gearbox, rules, steering assist and automatic limiter use shared driver preferences. The player can override tyre advice. The race uses the selected AI skill and distance, with wet-weather strategy and existing tyre wear physics. Updated the tower to handle projection across the start seam.

The av-race-10 server resolves random weather once, broadcasts time and weather, and uses elapsed simulation time for dynamic rain. Leaderboard groups include time of day. Shared rules remain host-only and lock at countdown. The legacy Circuits path and optional time trial remain available.

Local Node 24 build and TypeScript passed, with the existing Vite large chunk warning. 181 tests passed. Grid geometry checks covered all catalog entries with 20 slots. Dry Ridge AI laps measured 46.708 s Beginner and 35.833 s Legendary. Chrome exercised Back, default 20-car launch, P7/10 at Monaco in heavy rain at night, 10 laps, manual gears and Full Wet tyres, reload persistence, and touch-emulated solo start after restoring defaults. Two Monza clients synced Light Rain at Night, Intermediate tyres and 10 laps across reconnect. The independent authoritative race completed in 86.108 and 87.975 s. Soft pit service and VSC banner checks passed.

Limitations include stylized deterministic weather without radar or standing water, illustrative track-limit rules and emulated mobile coverage. No independent fuel, traction control, ABS or general racing-line controls exist. Only supported assists are offered. No production deployment was requested for this branch.

## Race distance configuration

Circuits → choose a track → Number of Laps. The earlier Quick Race shortcut used the last started solo distance. The old small setup selector omitted several distances, Quick Race skipped it, and online validation capped laps at 50. Multiplayer hosts now set 1–100 laps before the countdown. Changes reset readiness. Race distance informs late-stint AI tyre planning without scaling wear. No fuel simulation exists. Full Grand Prix uses scheduled counts by layout, with a fictional 100-lap Ridge event.

Local production build and TypeScript passed. 177 automated tests passed including a 10-lap Ridge AI run. Chrome tests covered 3, 10, custom 100, Spa 44, and emulated mobile Monaco 78, invalid custom input, saved distance, keyboard, touch and Soft pit service. Two clients synced 53 → 100 → 10 and reconnected at 10. Server tests completed 3 laps in 228.450 and 230.217 seconds and 1 lap in 86.092 and 88.100 seconds. Non-host changes, invalid 101 and post-start edits were rejected. No physical phone, full-length GP or public rollout tested for this change.

## Deployment preparation

Vercel frontend and Railway service files are in the root. SQLite migration retains previous times and records guest classifications. No public deployment has been performed. See DEPLOYMENT.md.

Local checks passed with Node 24.22.3. Clean dependency install, TypeScript and Vite builds, 176 tests, Chrome WebGPU and touch WebGL 2 smoke, two-origin password room invitation, reconnect, VSC, steering, wheel matrices, audio, Intermediate pit and collision reset passed. Production environment HTTP probes accepted the configured origin, rejected a foreign origin and returned health. Two authoritative finishes at 86.025 and 87.958 seconds persisted. The example HTTPS build contained no hardcoded HTTP loopback or steering diagnostics. Vercel configuration passed a local Draft 7 check. Railway schema fetch returned 403. Docker, provider routing, public TLS, real phones, live databases, backups, sustained load and shutdown during hosted races remain unverified.

## Steering revision | av-race-9

Use matching client and server versions. Server bounds rack lock, Ackermann and rate options. Per-wheel roll and rack angles travel in authoritative snapshots. Manual reset now retries while valid if traffic occupied every candidate. Two browser recovery attempts timed out before this change. The updated wall test passed reset, ghost, right turn and acceleration.

172 Node tests passed, including Monaco and Marina Bay simulation coverage, reverse, hairpin, split surfaces, post-service steering and automatic recovery. TypeScript, Vite build and diff checks passed. Chrome passed the between-frame key regression, both wheel rigs, WebGPU keyboard, WebGL 2 simulated multitouch, Intermediate pit stop with virtual analog input, and two-client movement and reconnect. The authority run verified steering and independent wheel speeds on both cars, with serviced finishes at 86.01 and 87.98 seconds. Browser smoke and online tests preceded the final recovery retry patch. The recovery test and rig checks ran against the final build.

See VEHICLE_HANDLING.md for before and after measurements. Physical phones, gyroscopes, dedicated steering wheels, real controllers, virtual wheel gestures and actual fixed-refresh hardware remain unverified. No latency benchmark or full suspension simulation is claimed.

## Service visuals and audio cleanup

The portal curtain and floor now have single blended surfaces, camera clearance fading and approach culling. No fullscreen flash appeared in the sampled frames. The original intermittent flash was not reproduced or conclusively diagnosed. The mixer now has master, racing, collisions and pit stop gains, mute and reset. Music, speech, uploads and interface audio are removed. The previous mixer notes below are historical.

The service and apron rigs now separate upright stride, working posture and equipment reach. Reviewed Ridge captures in tests/results including portal, Prepare, Remove, Fit, pit-race, Clear lane and released. Return staff are upright. Crowding and approximate hand contacts remain visible. No guarantee of foot locking or collision-free paths. Wing exchange, dedicated carry motion capture and full repair verification remain open.

Passed 162 Node tests, TypeScript, Vite build (large bundle warning), keyboard WebGPU and touch emulation WebGL 2 smoke, day, sunset, rain and night captures, desktop Soft and touch Intermediate service with pit gain probes and rejoin, four mixer gains and mute, engine response and pause. Manual recovery after a wall hit passed with ghost and resumed throttle. The first sparse analyser missed the impact. Continuous audio capture measured a 0.0967 peak on the collision channel. Two-browser reconnect and authoritative serviced finishes at 86.75 and 88.57 seconds passed on rerun following timeouts during builds. Multi-lap visual soak, broadcast view, all presets and physical phones remain unverified.

## Handling and sound | av-race-8

The old loose-surface resistance consumed most low-speed traction. Four blended contacts now drive grip, resistance and wear. Steering uses separate input sources, speed-dependent lock and matching wheel angles. See VEHICLE_HANDLING.md and AUDIO_SYSTEM.md for tuning and limitations.

Verified 162 simulation tests, TypeScript, production build, WebGPU keyboard, WebGL 2 simulated multitouch, two-browser online reconnect and two authoritative serviced laps. Four seconds from rest on flat test sections gave 46.27 km/h sand, 56.44 gravel and 79.90 grass. All three runs rejoined asphalt. Browser probes verified engine pitch rising with acceleration, pause silence, 12 mixer gains and pit channel activity through Soft removal and fit.

Audio is synthesized pending licensed recordings. Music export failed, so the mixer supports session-local music without a bundled track. Physical phones, tilt, gamepads and subjective sound quality still need review. Slip and surface classification are approximations. Surface particles use bounded CPU pools.

# Yellow service gates and recoverable contact · av-race-7

Use matching client and server builds. Enter the brighter numbered gate under power or bypass on its left. Five garage assignments repeat by grid slot. Each has 19 animated apron staff, two new Blender rigs, team materials, garage equipment and a shared close-up service pool. Alignment is assisted upon entry. Selection, approach, removal, fit, clearance and release run on the live race clock. The crew returns before release. Clean hold is 7.8 seconds including approach and clearance, with 4 seconds extra for wing repair. The updated pit, animation, contact and race control documents supersede earlier historical notes below.

Recovery defaults to automatic. Manual and strict modes are available. R is the backup after an impact. Server and standalone recovery retain wear, damage and lap progression. Numerical containment, no-drive detection, route-aware placement and a three-second traffic ghost protect recoverable cars. Zero tread still ends the race.

## Verification

- Node 24 ran 150 passing tests, including all registered circuit approach simulations, portal offset, bypass, cancellation, five compounds, shared occupancy, clearance, DNF and recovery. Ridge and Buddh tests pin the car after wall contact in both transmission modes. TypeScript, Vite and git diff --check passed. Vite warns about large chunks.
- Chrome Ridge Quick Race drove the moving portal using minimap-based virtual gamepad input. Soft desktop and Intermediate 844×390 touch selection both reached four fresh readings and rejoined under power. Screenshots in tests/results include portal, Prepare, Remove, Fit, Clear lane, released and rejoined. Chrome tests/crash.mjs checked wall contact, recovery and driving again. STUCK=1 uses manual eighth gear and partial throttle to provoke automatic recovery. The VSC banner test passed. WebGPU keyboard and WebGL 2 touch smoke passed.
- Two browser clients joined and reconnected. Two authoritative clients completed separate serviced laps in 86.22 and 88.23 seconds with zero contacts. tests/recovery-online.mjs verified a shared reset, ghost and resumption while ignoring supplied position, ghost and lap. No public-host latency or real phone certification.
- Visual limits include foot slip, occasional crowding, estimated hand contact, shared team slots, simplified distant service, approximate wing work and no full replacement mesh. The planar solver cannot roll over. Physical device performance and all-circuit visual coverage remain unverified.

## Earlier milestones

# Pit service and race-control polish

Only the pit workflow, its presentation and the race-control banner changed. All 140 Node tests passed, including handoff paths, both wheel asset budgets, service, DNF, VSC and penalties. TypeScript and Vite passed with a large chunk warning. Chrome drove Ridge with all five compounds using minimap feedback, confirmed fresh tyre health and continued past the merge. The Hard run restored cockpit and the mobile Intermediate run tapped the compound and confirmation controls. Chrome also captured an isolated stranded-car VSC and the compact timing state. Two authoritative drivers completed serviced laps with separate compounds. The two-browser room test passed reconnect. See ANIMATION_SYSTEM.md for temporary assets and remaining contact limitations. No physical phone, professional motion capture or audio fidelity sign-off.

# Stationary service and timing · av-race-6

This revision supersedes the booking and assisted entry instructions below. Humans steer and stop at their stall. Only AI and the Safety Car use planning and assisted navigation. Confirm or cancel in the live selector. Race timing continues. The client renders a timing tower, a VSC delta and a shared animated service crew. The server saves eligible human race laps to SQLite.

Node passed 138/138 including 34 station approaches with confirmation and departure, AI routing, unsafe and cancelled selections, two simultaneous stalls, VSC sector delta and persistent lap filtering. TypeScript and production build passed with a large chunk warning. Chrome passed WebGPU keyboard, emulated WebGL 2 touch, DNF and spectator tests. tests/pit.mjs used an emulated analog controller with HUD feedback on Ridge. Captures in tests/results include branch, selection-box, Remove, Fit, pit-race, merge and rejoined JPGs. tests/authority.mjs finished at 81.52 and 83.44 seconds with different compounds and no hits. tests/online.mjs passed two Chrome contexts including reconnect. No physical device benchmark, comprehensive hand contact validation or public global ranking deployment.

Limitations are listed in ANIMATION_SYSTEM.md, LEADERBOARD_SYSTEM.md and PIT_STOP_SYSTEM.md. Online rooms are ephemeral. The lap database is persistent.

# Connected pit routes · av-race-5

Use matching server and client versions. See TRACK_SYSTEM.md and PIT_STOP_SYSTEM.md. The new branch replaces the earlier apron. Steering assistance and AI use vehicle inputs. Service requires a stopped car. Generated routes are playable approximations without verified venue-specific pit surveys.

96 Node tests passed before adding the catalog AI regression. Unassisted controller tests started at each of 34 branch junctions and drove through installation and exit without wall hits. Ridge separately passed a two-lap no-service drive-through, divider impact and Safety Car procedure. A second run of AI starting at 62% wear completed service and exit without hits on all 33 imported tracks. Chrome passed assisted Ridge service, keyboard WebGPU and emulated touch WebGL 2. tests/authority.mjs recorded 78.47 and 79.64 seconds with one service each and zero hits. TypeScript and production build passed with the large chunk warning. No real phone or per-venue visual acceptance pass yet.

# Tyres, voluntary pits and retirement · av-race-4

See TYRE_SYSTEM.md, PIT_STOP_SYSTEM.md and VEHICLE_FAILURE_SYSTEM.md. Shared wear, telemetry, optional steering assistance, unplanned service, terminal failure, DNF statistics and spectating are integrated. Deploy matching client and server versions.

TypeScript and Vite passed with a large bundle warning. Node passed 93/93 including Ridge manual entry and 33 additional approaches starting inside the entry markings. Chrome passed tests/dnf.mjs and tests/pit.mjs. Two Colyseus clients passed tests/dnf-online.mjs with host suspension failure at 8.308 s, coast, reconnect, rejected pit and driving attempts and continuing peer. tests/authority.mjs recorded two finishes with one service each at 75.60 and 80.85 s. Zero-health checks were simulation tests for all four corners. No claim of physical mobile validation, production hosting or universal circuit exit testing.

# Competitive racing milestone · protocol av-race-3
Use the same rebuilt client and server. Restart older servers before hosting. See AI_DRIVER_SYSTEM.md, PHYSICS_MODEL.md, COLLISION_SYSTEM.md, DAMAGE_SYSTEM.md, RACE_CONTROL.md and PERFORMANCE_REPORT.md. Older ghost-only notes are historical.

The shared controller now has predictive speed planning, traffic offsets and configurable skill. Contact and damage, local impact sparks and stereo sound, server-enforced host settings, basic flags, driven Safety Car, VSC and stationary red hold are integrated. Recovery is timed. These are simplified game procedures. High-density contact, accurate aero damage, fuel and energy, detached components, advanced accident effects, material audio, marshal operations, regulatory restart classification, reliable pass adjudication and full visual replication remain unfinished.

55 Node tests passed. Strict TypeScript and Vite built successfully with a large-chunk warning. Chrome WebGPU keyboard and forced WebGL 2 touch emulation passed after two earlier 30 s automation timeouts. tests/browser.mjs now allows 90 s. A two-browser Monza room drove and reconnected. Two protocol clients finished after service. tests/incident-online.mjs compared the same deployment sequence, pose and damage after a wall strike across two clients. tests/incident-browser.mjs captured the settings and deployment HUD in tests/results. The vehicle was outside that camera frame. Ridge simulation tested queue, pit return and green. No all-circuit pack or full online restart certification. No public hosting.

# Race and service review · circuits-racing
Current state overrides historical notes below. Build and run both halves together with Node 24. See MULTIPLAYER_SETUP.md and CONTROLS.md. WebGPU or WebGL 2 required.

- Guest garage opens without a gate. Quick Race, five red lights, laps, AI positions, local finish and restart. Circuits configures single player, including weather and grid. Optional unlimited time trial. Manual and automatic gearboxes share torque physics.
- 34 layouts including Ridge. The generator finds a straight and paints a roughly 144 m service apron inside existing runoff. Entry requires a confirmed request at the beginning of that straight, forward heading and speed below 39 m/s. Propulsion and brake remain active on an assisted guide path. Automatic limiting, one shared service bay and simple following holds. Five seconds for speeding. The model assumes longitudinal distance along the centreline. This is an approximation of pit geometry, with no physical divider.
- Five compounds, simplified temperature, wear, rain grip, impact damage and repair affect grip. Service locks motion for 3.4 s plus 4 s for optional repair. Four existing skinned operators, moving pads, separate wheel sets and a service camera. Wheel motion is scripted relative to hubs. Wheels stage at the start of service and the outgoing set is hidden at release. Missing grounded carrier hand contact, dedicated jack, wing, stabilizer and release roles, visible repair and audio. Opponents use simplified visuals without full crew animation.
- Guest Colyseus rooms, invitations, lobby, chat, readiness, authoritative car steps, timing and results. Clients submit strategy requests. The server checks eligibility and advances service and tyre state. Ghost racing. AI can request service for wear, weather or damage. No persistent online records or production hosting.
- Validation: 47 Node tests passed, including Ridge traffic hold, repair, AI pit and full lap. TypeScript and production build passed with large bundle warning. Chrome WebGPU keyboard and WebGL 2 emulated touch smoke passed. Chrome Quick Race on Ridge entered service and exited on Soft. Two Chrome sessions raced at Monza and reconnected. Two protocol clients completed Ridge with different requested compounds, one stop each and zero wall contacts. Screenshots in tests/results. No physical device, sustained load or all-layout pit clearance certification.
- Next: survey and separate lanes and garages, test manual entry, validate merge traffic and box allocation, constrain hands and tools in Blender, render remote stops. Add detailed classifications, fuel, live weather, race regulations, podium, career and championship. Offline finish ranks by crossing order with time penalties shown in elapsed time. Current assists are fixed. Do not call this production ready.

# Graphics review • graphics-overhaul
The active branch builds on a1d7f28. Original planar dynamics, lap rules and track centreline remain unchanged. No multiplayer, pit lane or race strategy system was present. See VISUAL_PLAN.md and README.md for stages and reproduction.

### Implemented and observable
- Blender 4.3.2 generated AV01-hero.glb (53,208 triangles) and AV01-mobile.glb (27,600). Counts include both tyre meshes. Continuous section-based shells, separate aero elements, halo, brake ducts and wheel hardware replace the old spheres and slabs. Clearcoat and woven shading, live steering display, rotation, steering and limited chassis pitch and roll. Swept profiles are artistic and unvalidated by CFD. Collision remains the independent projected track boundary.
- Original Ridge layout with mapped road, runoff, ground, guardrail profiles, chainlink texture, boards, garages, lighting towers, stands, layered hills and two crossed tree views rendered from a licensed mesh. Static vegetation uses spatially grouped thin instances. Terrain is a backdrop. The road remains flat, and the repetitive kerbs, buildings, fences and sparse infield need work.
- HDR image-based lighting for studio, daylight and sunset, ACES, directional PCF shadows, undertray contact shading and distance fog. A planar reflection experiment caused a shader failure and was removed. Wet reflections use the sky. No screen-space reflections, baked GI, cascades, SSAO, volumetric clouds or physically based scattering.
- Day, Sunset, Heavy rain and Night are manually selected visual presets. Rain uses GPU particles where supported with a CPU fallback, lower visibility, lower roughness, clearcoat and grooved tyres. Night uses an approximate moving light pool. No wet grip, drainage, puddles, spray, droplet simulation or time progression. Dry lap times remain comparable only within the original simulation assumptions.
- Garage, orbiting car preview, smoothed chase yaw, kerb and acceleration response and in-wheel cockpit telemetry. No replay or broadcast system. Chase obstruction can still occur near barriers.
- The Crew drill is a separate five-second garage wheel-nut inspection with four skinned operators, a six-bone rig per operator, baked arm motion and synchronized hydraulic pads. Stylized suits and rigid skin regions remain visible. No tyres are swapped. No in-race service, jack operators, wing repair, physical torque measurement or pit-stop timing is claimed.
- Low to Cinematic change render resolution and shadow budgets. Low through High can reduce internal resolution when sustained frame times exceed 37 ms. Two model budgets and asphalt texture sets are selected at load from pointer capability. This is not runtime distance LOD. The models and maps total about 21.4 MB on disk. The main bundle remains large, approximately 6.5 MB minified. Draco, KTX2, worker streaming and sustained device profiling remain open.

### Visual review
Against the original local Phase 1 screenshots the front wing, wheels and air intakes are distinct, the halo clears the horizon, and road cracks, tree silhouettes, metallic paint highlights and readable braking boards are visible. The cockpit removes duplicate telemetry. The visible drawbacks include uniform trees, simple grandstands, flat terrain, a bright sky in heavy rain and stylized crew. No reference images were attached. No claim of photorealistic parity.

### Next priorities
1. Profile memory, boot time and frame pacing on phones. Split loaders and transcode maps before increasing art budgets. Preserve WebGL 2.
2. Refine hard-surface fit, normals and cockpit materials in Blender. Add wheel travel and articulated wishbones alongside physics. Author wet grip and drainage before using weather competitively.
3. Build pit lane geometry, speed limits and box detection. Add dedicated jack, tyre, gun and release roles, grounded hand constraints, separate replacement wheels and safety interlocks. Record a full service only after the car enters and exits under player control.

### Final validation
- npm test passed 9 of 9, including both car GLBs, the operator skin and animation, torque sequence, and unchanged full-lap driving test.
- npm run build passed strict TypeScript and the Vite production build. Vite warned about bundle size.
- npm run smoke passed desktop Chrome WebGPU and forced WebGL 2 touch emulation, including camera, acceleration, restart, daylight, sunset, rain and night. The desktop check ran the garage drill through release. A separate 1440 by 900 capture checked the first bend. No physical phone, sustained FPS, thermals, Safari, Firefox or actual pit stop verified.

---

## Historical baseline at a1d7f28 • Phase 1 • Playable time trial

## Delivered
React/Vite client, Babylon.js WebGPU initialization with WebGL 2 fallback, original AV–01 procedural car and closed spline Ridge Circuit. PBR materials, directional and sky lighting, High mode car shadows, Low mode resolution reduction. Chase and cockpit views, keyboard and touch input, automatic and manual eight-speed gearing, HUD with RPM, speed, gear, current and best lap, checkpoint count and minimap. Pause, restart, fullscreen control where available, and session graphics settings.

## Simulation scope
Fixed 120 Hz assisted bicycle model with a power curve, speed-sensitive steering, downforce-dependent grip, drag, braking, runoff and a combined force limit. Projected lateral bounds approximate barrier contacts and redirect the car along the course. Ordered forward crossings validate seven intermediate gates and the finish. The timing clock uses simulated time. This is a flat, simplified model without tyre slip simulation, rigid-body impacts, Havok, damage, suspension dynamics or measured vehicle calibration.

## Verification
- npm test passed 5/5. Acceleration, shifting, braking, wall recovery, invalid crossings, full lap with test steering and combined braking/turning.
- npm run build passed strict TypeScript and Vite production bundling.
- npm run smoke passed Chrome desktop WebGPU and forced WebGL 2 with emulated touch. Started, accelerated, switched cameras, paused and restarted. Checked menu and driving screenshots. The full lap test runs in Node.
- Physical mobile devices, other browsers, fullscreen transitions, sustained frame rates and Blender export remain unverified.

## Known limits and next tasks
The main JS bundle is about 6.2 MB minified (1.38 MB gzip). Initial shader compilation may stall. Frame gaps above 250 ms are capped, so time can slow under severe load. Chase view can intersect barriers near impacts. No persistent records or competitive timing enforcement. Procedural bodywork, grandstands and landscape are temporary. The optional Blender script is a separate scale blockout.

Next profile real phones and split the bundle, improve chase obstruction handling, replace assets with optimized GLBs and tune handling against telemetry. Audio, AI, weather, pit stops, networking, accounts, PWA and public deployment remain pending. See ROADMAP.md.

## Reference pass on circuits-racing
See VISUAL_QUALITY_REPORT.md and references/compare.html for original and rendered frames, outstanding assets and scope. Updated both AV-01 budgets, helmet animation, camera, Ridge facilities, vegetation, lighting and wheel mist. Previous triangle and operator bone counts are historical. No simulation or protocol changes in this pass.

Validation passed 47 Node tests, TypeScript, Vite production build, Chrome WebGPU keyboard and WebGL 2 touch emulation, plus tests/pit.mjs. The 6.75 MB main bundle remains a loading risk. Multiplayer was not retested during this graphics pass.

## Apex Velocity 2.0 • Phase 1 feature branch

Implemented live garage camera and paint preview, three team pairs, local guest profile, persistent Quick Race selections, shared session launch for circuit and Quick Race, stable randomized starts on restart, optional distance-based offline fuel. The existing AV–01 is the only selectable chassis. Teams are visual pairings with a named teammate. Online uses saved paint as a default and retains server rules. No migration required.

Local results with in-memory backend
- 184 Node tests passed including hairpin, sand and gravel return, simulated pinning on Ridge and Buddh, load and exhaustion. Production TypeScript and Vite build passed with chunk size warning.
- Chrome WebGPU keyboard and WebGL 2 touch smoke passed after correcting text casing. Desktop and emulated touch passed Quick Race, garage/profile persistence and drive. Monaco P7/10 manual heavy rain at night and full wets verified on desktop. Steering tap and both directions passed.
- Manual recovery after wall impact passed including collision audio, ghost, steering and acceleration. Optional STUCK=1 browser run timed out waiting for ghost twice. The car moved under throttle instead of remaining trapped. Automatic recovery verified in controlled simulation only. Next test needs a repeatable obstacle fixture independent of frame rate.
- Ridge Soft service, audible bus samples at removal and installation, exit and rejoin passed. VSC full and compact banner passed. Two protocol clients finished one lap with stops at race times 86.067 and 88.025 seconds. Separate Monza browser clients agreed on ten laps, light rain and night and rejoined successfully.
- Screenshots are local under tests/results. No physical phone, races against production, or BrowserGP driving benchmark. See PERFORMANCE_REPORT.md. No release claim for phases 2–10.

## 2.0 • Ridge rendering pass and collision regression

- Recovery confirmed in local Chrome after a real wall impact and controlled sustained immobilization. Automatic trials registered 195 and 201 pinned ticks, then ghost, steering, acceleration and LAP 1/3. Normal manual recovery also passed. No shipping physics changes.
- Ridge adds relief geometry, a grandstand atlas, trackside structures, rubber deposits and selective wet reflections. Both AV–01 detail levels share the new runtime finish, livery and shadow work. No Blender re-export or change to model hierarchy.
- Local Node suite 184/184. WebGPU keyboard and WebGL touch smoke passed. The wheel test needed a longer startup allowance and minified bundle. Both rigs passed left/right/neutral, roll and parent checks. On a slow capture host tests/pit.mjs missed a short HUD stage, then timed out loading alongside another test. Isolated PIT_METER_ONLY=1 passed Soft service, phase audio, release and rejoin. This mode still asserts every required phase but skips intermediate screenshot delays. Local two-client authority run finished at 86.033 and 88.000 s with pit stops. Separate browser clients synchronized Monza 10 laps at night in light rain and reconnected.
- Remaining work includes physical phone verification, moving wet-grid profiling, professional car geometry, scanned terrain, scene-wide shadows and animation polish. No production deployment.

## 2.0 Phase 2 • 20-car rendering

Distant AV01s share four batches. Close, ghosted and servicing cars keep
their articulated rigs. Both car budgets gain carbon aero details and
straight circuits gain a supported bridge extension and inspection rail.
Road queries reject distant segment blocks before exact contact checks.

Production build passed with a large chunk warning. 185 automated tests
passed. Local checks passed for WebGPU keyboard, WebGL 2 touch, both wheel
rigs, Soft service and exit, online rooms and the two-client authority race.
See PERFORMANCE_REPORT.md for dry and wet Ridge measurements. Moving
performance remains below 30 FPS on this host. Physical phones, full-lap
performance and every venue have not been benchmarked in this pass.

## Phase 2 • fixed-resolution performance follow-up

Offline rivals now reuse simulation objects. Ranking counts finishers once
per tick. Interior tyre classification uses a conservative bound from the
existing centre projection. Near an edge all wheels retain separate lookups.
The same tyre loads, slip, wear and 120 Hz stepping remain in use. Fixed
garage equipment is batched and distant idle animation work staggered.

186 tests passed, including wheel-state and force comparison against the
unconditional projection path. Local builds passed with a large chunk warning.
WebGPU keyboard, WebGL 2 touch emulation, both wheel rigs, Soft pit exit and
the two-client authority race passed. Browser reconnection timed out twice
before the startup fix. Reclaiming the seat during loading and preloading the
last room circuit passed the subsequent Monza two-browser reload test with
the original server timeout. The lobby still validates the circuit version.

Stable 30 FPS is unresolved. See PERFORMANCE_REPORT.md for mixed fixed-size
results, slow frames and hardware. No physical phone or sustained full-grid
lap performance certification. No new external assets.

## Phase 2 • moving-grid pass

GPU batches share pit apron skeletal poses. The active service rig and
120 Hz vehicle updates remain intact. Cars reuse post-step surface data
only at the same coordinates and segment hint. A new test checks cache
misses after coordinate and index changes.

187 automated tests passed. Local checks passed for WebGPU keyboard,
WebGL 2 touch emulation, wheel pivots on both budgets, Soft pit release
and rejoin, two-browser room sync and reconnection, and two authority
clients completing a race. The countdown warmup was then checked with
another Soft pit run and moving WebGL 2 and WebGPU grids. Production
build passed with the existing large chunk warning. The 30–60 FPS goal
remains open, particularly in rain and on WebGPU. See PERFORMANCE_REPORT.md.

## 2.0 Phase 2.1 • partial stabilization

Seven persistent graphics choices include Automatic. Two slow windows
step down and five fast windows step up with a 4.5 s cooldown. Settings
control resolution, shadows, Ridge mirror size and cadence, spectator rows,
tree cell distance, rain, spray and distant idle cadence. Near service
choreography is unchanged. Distant grid instances use current-camera
culling before matrix work. Rivals share the dynamic livery. Unchanged
fleet colours and baked crew buffers skip uploads. No new assets, network
changes or simulation tweaks.

190/190 automated tests passed. Production build passed with a chunk-size
warning. Desktop WebGPU and emulated touch WebGL 2 browser smoke, both
wheel rigs, Soft tyre service with audio meter and rejoin, online, authority
and grid profiling passed. Reviewed grid, release and touch cockpit captures.
These checks do not cover every layout, physical phone or service animation.
Five-minute tests in PERFORMANCE_REPORT.md show variable frame pacing.
Phase 2.1 stays open. No production release.

## 2.0 • combined Phase 3 and 4 gameplay pass

The shared 120 Hz car now computes aligned wakes, axle aero, fuel mass,
per-wheel thermal grip, brake work, cooling, fade and energy recovery.
The 4 MJ store has a 4 MJ deployment budget each lap and 120 kW peak.
Hold O, the ERS touch control or pad button 11 to deploy under throttle
above 14 m/s outside the pits. Controls are remappable. Braking replenishes
charge. The server accepts the deployment command and computes the result.
Four hub-mounted carbon rotors use temperature-driven emission on full rigs.

Garage and Quick Race save seven AV–01 adjustments per circuit with six
presets. Fuel consumption is optional in Quick Race. Select 70–120% of
planned fuel and expand the ERS strip to toggle saving. Online uses fixed
balanced setup and fuel off. There is no refuelling. The strip shows
brakes, damage, tyre life and a 30-second forecast using the race weather
curve. Wetness equals rain in this model. Life extrapolates measured wear.
Pit loss assumes 58 m/s bypass pace, the pit limit and nominal service
time, excluding traffic and player choice time. AI manages temperature,
range, deployment and forecast compound choice. Existing service animation,
audio, tyre failure, steering rack, shift logic and release sequence remain.

Limitations include approximate aero, spring/load and differential models,
no independent suspension solver or new motion capture, no stochastic
weather uncertainty or water drainage and no validated hardware rig,
physical phone, rotor glow visibility or frame-by-frame repair handoff.
No change to graphics defaults or production configuration.

196 tests passed including six engineering tests. Production build passed
with Vite's large-chunk warning. Browser smoke, wheel-rig, Soft service
audio/release/rejoin, online and authority scripts passed against local
builds. Both authority clients observed ERS on only the requesting car,
and finished after one stop each. tests/engineering.mjs verified garage
persistence, fuel controls and charge use in Chrome via keyboard, emulated
multitouch and simulated Gamepad API. Ridge standing-start Medium laps
from Beginner to Legendary were 46.550, 42.450, 38.533, 36.942 and
35.692 s with zero hits. These are game times, not real-world calibration.
