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
