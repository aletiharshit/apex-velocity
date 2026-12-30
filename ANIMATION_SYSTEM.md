## Wheel articulation

Each suspension node carries a hub and independent local X rolling child. Only front hubs steer on Y. The GLB mirrors X, so the hub and cockpit signs are applied in model space. The yoke follows central rack times the selected ratio, clamped to half a revolution either way. Suspension travel uses a small load offset and jack droop. Moving tie rods, articulated wishbones and tracked driver hands remain unavailable.

With GAME_URL set to the built origin, node tests/wheel-rig.mjs loads both actual GLB budgets in Chrome. Left, right and centred world transforms matched the road angles within 0.00001 radians. Both yoke directions, axle placement, rolling values and parenting passed.

# Pit choreography

Run Blender 4.3.2 from the repository root with each of these arguments.

    blender -b -P tools/blender/operator.py
    blender -b -P tools/blender/operator.py -- --handler

The second export produces Handler.glb and handler.json. The runtime loads Torque and Grip rigs and seeks paused clips from service time. Wheel gun reach and handler elbows use baked arm solutions. Wheel travel and handler root offsets use a common smooth curve. Measured from the end of the 2.2 second approach, removal spans 0.72–1.42 s, arrival 1.52–2.22 s. Extra repair time holds the raised pose. Wheel hierarchies exchange active sets on completion. The front and rear trolley arms, rollers and moving saddles use runtime geometry. The automatic service camera follows a smooth timed arc from front to side, focuses on the front wheel, then passes to a rear angle. It overrides both chase and cockpit views temporarily. Disable Service camera to retain the driving view. The two trolley operators withdraw sideways before the green lamps. Web Audio synthesizes jack, handling, paired gun, idle, nearby engine and release cues. No spoken crew recordings are included.

## Waiting and approach

    blender -b -P tools/blender/operator.py -- --standby --gun
    blender -b -P tools/blender/operator.py -- --standby --handler

These generate ReadyOperator and ReadyHandler. Their first second blends from kneeling to standing, the second is a stride cycle, and the remaining frames drive breathing, equipment and helmet motion. Each of the five cyclic garage assignments has 19 actors including two wing roles. The rigs share GLB geometry. Each team gets its own fabric colour. Animation sampling drops to 6 Hz past 43 m and the crew is culled past 94 m. The garage and transparent gate are culled at 210 m. Portal glints are small animated meshes.

The local stop has priority for the detailed pool, then the nearest remote stop within 65 m. Other concurrent crews use the lighter rig. Local replacement sockets account for the mirrored GLB root. The return path for staff and removed wheels runs during the final 2.2 s hold before release. The removed set stays in world space during release for 850 ms. Active operators sample the thirteen-joint Ready rigs. A separate animation group applies tool and arm curves from the seven-bone source actions. Return travel samples stride by distance instead of holding the work pose. The transition between rigs, return walk, elbow reach and jack positions are approximate. Crowding can cause clipping and feet can slip. The wing roles kneel and reach during repair but no wing mesh is exchanged. Remote tyre details are simplified. Further work needs original or licensed multi-actor motion capture, planted-foot and hand constraints, finger poses, trolley pushing and pullback, dedicated signal and wing swap clips and rigged spare parts. These are temporary assets, with no photorealism sign-off.

## 2.0 Phase 1

The garage viewer orbits the live car and leaves rig transforms intact. The Remove screenshot shows replacement wheels and crew, with approximate arm contact. Professional hand IK, gait and wing exchanges still need dedicated validation.
