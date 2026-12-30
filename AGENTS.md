For race changes, keep server and client on the same protocol. Run tests/pit.mjs, tests/online.mjs and tests/authority.mjs with GAME_URL set to the built server origin. Preserve optional time trial and independent garage drill. Test coupled tyre motion against both GLB budgets.

# Apex Velocity
Read ROADMAP.md and IMPLEMENTATION_STATUS.md before editing. Keep Phase 1 runnable as a single-player time trial. Work from the repository root with Node 24 and npm ci. Run npm test, npm run build and npm run smoke after gameplay changes. Review tests/results screenshots and record actual coverage and limitations.

- apps/client owns React UI, input and frame scheduling. Clear inputs on blur and pause.
- packages/vehicle-physics owns the fixed 120 Hz simulation in metres, seconds, radians and kilograms. Keep browser globals out of it.
- packages/track-system owns the closed centreline. Keep mesh offsets, projected bounds and ordered gates consistent.
- packages/game-engine owns Babylon rendering. Preserve both graphics backends and the low mode. Use original or documented licensed assets.
- Add server, shared, networking, weather, AI and rules packages when their roadmap phases need them. Avoid placeholder services and inactive controls.
- Preserve the black, racing red, silver and white identity. Update status, tests and asset credits with each milestone.

For graphics changes, preserve the named pivots and manifest contracts in tools/blender. Rebuild both AV–01 GLBs together. Recheck screenshots for halo clearance, hub alignment, legible timing and mobile control overlap. Keep the garage service state separate from race physics until a validated pit lane and service box exist.

2.0 work stays on feature/apex-velocity-2.0. Use loopback GAME_URL and AV_RECORDS=:memory: for regression sessions. See APEX_VELOCITY_2_ROADMAP.md.
