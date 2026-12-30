## Production hosting

See [DEPLOYMENT.md](DEPLOYMENT.md) for Vercel, Railway and SQLite. Use Node 24. Online validated lap records are server-side. Personal bests stay on this browser.

# Apex Velocity · Race build
Use Node 24. Run `npm ci`, `npm run build`, then `npm start`. Visit http://127.0.0.1:2567. Quick Race opens Race Configuration before starting. New profiles start with five laps, 19 AI opponents, Professional difficulty, clear skies and afternoon lighting. Circuits configures single player. Start time trial is optional. Records are local. See [controls](CONTROLS.md), [catalog](CIRCUIT_CATALOG.md), [rooms](MULTIPLAYER_SETUP.md) and [current status](IMPLEMENTATION_STATUS.md). Earlier notes below describe the graphics milestone.

## Quick Race

Select a circuit and distance, weather and time, rivals and grid position, gearbox and starting compound, rules and assists. Scroll to the summary and press **Start Race** to save this setup locally and load the grid. Back discards edits. Restore Defaults changes the form until you start. Select zero opponents for solo racing. The separate time trial remains available.

Full Grand Prix follows the selected layout. Custom races accept 1–100 laps. Random rolls once at race start. Dynamic follows a repeatable 210-second rain and clearing cycle. Tyre recommendations are advisory. Track limits add five seconds for an excursion lasting over one second with penalties enabled. The simulator uses a simplified whole-car threshold and exempts the divided pit area.

Online rooms reserve two human places and cap the grid at 20. Hosts set shared conditions before the countdown. Both builds need protocol av-race-10. Use a local server for tests. After building and starting, set GAME_URL to the local origin and run node tests/quick.mjs, node tests/online.mjs, node tests/authority.mjs and node tests/pit.mjs.

# Apex Velocity
_Beyond the Limit._

Phase 1 is a single-player 3D time trial on the fictional 1.42 km Ridge Circuit. Drive the AV–01 through seven ordered checkpoints and cross the line forward to set a lap. The clock starts on throttle. Restart resets the session best.

## Run locally
Install Node.js 24 with npm. From the repository root run

    npm ci
    npm run dev

Open the local URL printed by Vite. No API key, environment variables, server account or database are required. For a static production deployment run npm run build and serve apps/client/dist at an HTTPS site root. Preview locally with npx vite preview apps/client. Opening index.html directly from disk is unsupported.

## Controls
Use W/S to accelerate and brake, A/D to steer, or the arrow keys. Tap steering through faster turns and brake before the bends. C changes camera. P or Escape pauses. Choose manual gears in Settings to shift down with Q or up with E. On touchscreens hold the pedals and steering together, preferably in landscape. Use the pause menu for restart, settings and fullscreen where supported.

## Compatibility and tests
WebGPU is attempted first on supported contexts. WebGL 2 is required otherwise. Append ?webgl to force fallback. Low reduces resolution and disables shadows. High enables dynamic shadows and caps pixel density at 1.5. Coarse pointers start on Low.

Run npm test for simulation checks, npm run build for TypeScript and bundling, then npm run smoke with Google Chrome installed. Playwright starts a temporary preview server and saves screenshots under tests/results. See IMPLEMENTATION_STATUS.md for limits.

## Asset pipeline
Run blender --background --factory-startup --python tools/blender/blockout.py from the project root. This creates assets/models/AV01.glb for scale checks only. Import via Blender's glTF importer. Use metres, Z up, nose along negative Y, ground at zero and the origin between axles. Apply scale, use metallic-roughness PBR and keep Wheel_FL, Wheel_FR, Wheel_RL and Wheel_RR origins at hubs. Roll around local X and steer the front hubs around vertical. Verify axes on Babylon import before replacing the procedural runtime model. Credit every external asset in ASSET_LICENSES.md.

## AV–01 graphics branch
Use the graphics-overhaul checkout and run npm ci, npm run dev. Settings cycles through Day, Sunset, Heavy rain and Night. These change presentation only. Use Settings from Pause to change conditions without restarting. Low, Medium, High, Ultra and Cinematic adjust internal resolution and shadow budget. Coarse pointers start on Low with a smaller car and 1K asphalt maps. Desktop starts on High. The initial asset selection stays fixed until reload. Prefer landscape on small displays.

Rebuild the runtime models with Blender 4.3.2 using the command below from the repository root. The older blockout script above is retained for historical scale checks only.

    blender -b --factory-startup --python-exit-code 1 -P tools/blender/av01.py

Commit both GLBs and their generated manifest together. The exporter converts design coordinates to Blender using (x, -forward, height). The Babylon loader converts glTF to left-handed scene space. Keep the mesh group prefixes in packages/game-engine/vehicle.ts. Run npm test to check exported triangles, normals, UVs, clearcoat and node names. See ASSET_LICENSES.md for environment map sources and tree generation. The scripts require no network access once the source assets are present.

## Garage wheel service
Choose Crew drill to watch a repeating, five-second wheel-nut check on the garage lift. Back or Esc exits the drill. The four skinned operator instances share a Blender clip. The browser synchronizes the lift, reach, torque check, withdrawal and release. The socket travel is authored for AV–01 hub positions. This is a garage animation study. Racing has no pit entry, tyre swap, stop strategy or safety clearance logic yet.

Regenerate the original crew mesh and animation with

    blender -b --factory-startup --python-exit-code 1 -P tools/blender/operator.py

The first and last frames use the retracted pose. At full extension the socket reaches 708 mm forward and 460 mm above the floor. The two lift pads add 100 mm to the 360 mm axle height. Preserve the glTF skin and Tool translation channel. Re-run tests/service.test.ts after retargeting. For a higher-fidelity replacement, use an original or licensed clothed character with redistribution rights. A starting point for custom tailoring and rigging is Julien Kaspar’s CC BY 4.0 base mesh at https://studio.blender.org/training/realistic-human-research/use-of-base-meshes/. Credit the artist, link the license and record modifications if used. Model the uniform, safety equipment and tools, retarget and bake the arm constraints at 30 fps, and export the same clip duration and local forward axis. Check contact in the garage before integration.

## 2.0 Phase 1

Open Garage, drag to orbit the live AV–01, select a finish and save. Player Profile stores a local guest name and shows the current circuit best. Quick Race allows a team and livery override before Start Race. Fuel consumption is opt-in offline. See APEX_VELOCITY_2_ROADMAP.md for scope.
