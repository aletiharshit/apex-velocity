# Pit scene validation follow-up

Replace the reused kneeling poses with dedicated stabilizer and marshal clips. Author grounded footwork, hand constraints, wing repair and radio assets. Check simultaneous stalls, hand contact and camera clearance on hardware at different aspect ratios.

# Service and timing follow-up

1. Capture motion for jack approach, carrying, clearance, wing swap, stabilizers and controller. Add hand constraints, dedicated equipment, fabric maps and mobile LOD.
2. Replace longitudinal release checks with occupancy and predicted swept paths. Validate simultaneous shared stalls and synchronize multiple full crew rigs.
3. Implement passing-line time intervals, penalties in offline final ordering, out laps and position arrows. Add account identity, driver statistics, season points and anti-abuse review before public ranking.
4. Validate the VSC reference against circuit-specific timing loops and add debris detection and voice instructions.

# Pit network follow-up

Replace provisional right-side offsets with licensed venue-specific splines, including left entries, wrap-around timing and independent elevation. Validate each against circuit diagrams and test at race speed. Extend beyond five shared stalls, add garage equipment, remote service rigs, stationary vehicle protection and merge gap decisions. Check HUD legibility at phone resolutions.

# Tyre and retirement follow-up

Manual entry, independent tyre wear, telemetry, timed installation, coast-down and spectator selection are integrated. Next validate full entry and exit from racing speed on every layout, tune stint lengths against race data, test physical phones and controllers, add team-specific stalls and complete crew rigs, then expand fuel, gearbox, cooling and fire failure models.

# Race control milestone
Validate contact stability at pit merges and crowded walls, long Safety Car queues, blocked-lane recovery, classification with penalties and adverse weather. Add calibrated component meshes and failures, regional flag lights, recovery and human animations, tyre and debris effects, richer traffic prediction and device profiling.

# Current race milestones
- Review Quick Race, assisted service, tyre model and guest rooms. Preserve optional solo timing.
- Validate per-circuit pit routes and create separated garages, assigned boxes, staging and exit traffic logic.
- Author jack operators and tyre handlers in Blender with constrained hands and wheels, then mirror animation on rivals. Add audio and wet strategy.
- Expand results, regulations and endurance AI. Profile on physical phones and test online load before deployment.

# Apex Velocity • Beyond the Limit.
1. Foundation — inspect Git, bootstrap TypeScript/Vite/React, build a closed spline and deterministic car dynamics, then connect Babylon, input, lap validation and HUD. Gate review on simulation tests, production build and browser driving checks.
2. Graphics — replace procedural assets with GLB, tune PBR maps, IBL, atmosphere, LOD, instancing and five scalable presets.
3. Simulation — tyre slip, suspension, thermal and fuel models, assists, ERS/DRS, AI grid, qualifying, flags and results.
4. Weather — synchronized rain, drainage, wet grip, visibility and daylight.
5. Pit stops — lane rules, strategy, crew animation, service timing and safe release.
6. Multiplayer — authoritative Node/Colyseus, validated inputs, prediction, reconciliation, reconnection, accounts and PostgreSQL. Test multiple clients.
7. Content — licensed circuits, liveries, career, championships, replay, leaderboards and spatial audio.
8. Release — device profiling, accessible controls, browser QA, PWA offline practice, security and deployment.
Keep each milestone playable. Add tests alongside each new system.

## Graphics branch checkpoint
See VISUAL_PLAN.md and IMPLEMENTATION_STATUS.md. The AV–01 GLB, environmental art, lighting, visual weather, garage cameras, crew torque drill and initial scaling pass are reviewable. Remaining phase 2 work includes hard-surface finishing, terrain, atmospheric and reflection work, asset compression and profiling. The garage drill does not close phase 5.

## 2.0 Phase 1

Follow APEX_VELOCITY_2_ROADMAP.md for the separate development branch. Next benchmark Ridge with a locked camera, identical opponents and warm cache before changing the material pipeline.
