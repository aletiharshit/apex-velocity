# Phase 1 • Playable time trial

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
