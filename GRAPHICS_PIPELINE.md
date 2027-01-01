## Service presentation revision

Service gates now use one alpha-blended sheet per surface with depth testing, no depth writes and explicit ordering. The previous double-sided thin boxes blended multiple faces. After final camera placement, forward clearance and lateral distance attenuate the entire gate. The trigger remains in track coordinates. The original full-screen flash was not captured, so attribution to the portal is unconfirmed.

## 2.0 Phase 1

The Home component supplies temporary azimuth and zoom only for the garage. The existing Babylon scene and paint palette remain shared. Leaving the viewer restores the normal menu camera.

## 2.0 • Ridge graphics and recovery

Ridge uses a shaded 17-column asphalt ribbon with opaque tyre deposits, relief terrain rings, a seeded alpha-tested spectator atlas across stepped rows, and additional pit building and stand geometry. The controls, circuit centreline and surface physics are unchanged. On wet Ridge, medium and above on fine pointers can use a lazy 512 px planar mirror with blur. The render list includes the local car, sky and opaque scenery at creation. Other cars and animated pit staff are not individually tracked. Elevated layouts, coarse pointers and low settings keep HDR reflections. Wetness changes substrate colour, roughness, normal strength and coat. Cloud cover changes fill and shadow density. This is a real-time approximation without ray tracing, volumetric clouds or full-scene indirect illumination.

Medium refreshes the wet mirror every other frame. Adaptive mode drops the mirror after a 90-frame average over 37 ms. It can return below 21 ms at base render scale. High presets retain per-frame updates.

## 2.0 grid rendering

Rivals enter detailed range at 15 m and leave beyond 20 m. A shared pose
continues across both thresholds. Three spare rigs can be retained for reuse.
Ghost and service states always use full rigs. Other distant cars share four
thin-instance batches derived from the loaded chassis, static trim, turning
wheels and compound bands. Each frame uploads only transforms and colours
to reusable buffers. The distant model simplifies tread, driver, flap and
suspension detail. Full rigs retain authored animation. Watch for visible
changes at the distance boundary and higher costs during mass recoveries.

## Grid follow-up

Stationary circuit meshes cache world transforms before dynamic crew and
incident objects are created. Fixed equipment merges by material per team
before applying the team transform. Waiting crews use a conservative 14 m
camera-frustum sphere and stagger existing distant idle samples. Active
visitors bypass frustum rejection. No model budget, texture resolution or
shadow setting changes. No new third-party assets.

## Shared pit apron poses

ReadyOperator and ReadyHandler are sampled once per scene into two float
textures, 601 rows each covering five seconds. Per-team thin instances select
poses at 120 Hz clip resolution and carry individual transforms and material
colours. The main service rig remains independent. Devices without required
vertex texture capabilities use the original CPU animation path. Countdown
frames request readiness for up to four apron meshes at a time. Disabled
meshes are excluded from the normal active candidate list. The chase view
skips LCD uploads behind the helmet and updates resume on camera change.
No graphics preset, asset resolution or simulation rate changes.
