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
