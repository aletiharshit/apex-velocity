## Service presentation revision

The approach, equipment poses and return now use legged rigs. Carried tyres rise as their handlers stand. The portal fade is visual only. Service rules, tyre fitting and server timing are unchanged. Arm reach and stepping are approximate. Physical wing exchange and fully constrained foot and hand contacts remain open.

# Sound cues

Capture cuts throttle and returns engine tone to idle. The race clock drives preparation footsteps, jack hits, torque bursts at 0.46 and 2.32 seconds into the wheel cycle, tyre movement, extended wing-work sounds, lowering and return footsteps. The release sound follows an actual increase in completed stops. Optional browser speech adds readiness and exit instructions. The separate garage drill does not simulate an on-track stop.

# Service selector and exit

Follow the brighter yellow PIT SERVICE gate for your assigned number. Keep left of the yellow volume inside the pit lane for a drive-through. Choose a tyre and use Confirm Tyre Selection. No advance request is available. Cancel leaves the fitted set unchanged. The selector uses product renders of the project car. Generate these with Blender 4.3.2 using blender -b -P tools/blender/tyre_cards.py. Camera animation uses the live scene. Green lamps and a GO indicator follow completed service. The driver accelerates and steers out normally.

For browser regression, set GAME_URL to the built server origin with /?webgl and ALL_TYRES=1, then run node tests/pit.mjs. The test drives using an emulated analogue controller guided by the minimap. Hard checks cockpit restoration, Intermediate uses mobile touch selection. TYRE selects one compound for a targeted test.

# Physical pit lane

Stay on the main straight to skip service. No request is required. Follow the turquoise line to the right from the start of the branch. Cross onto the apron before the yellow divider nose. L toggles the limiter. Humans drive in and out manually. Optional guidance can be hidden independently.

The split and merge define the regulated zone. Urban themes and Monaco use 60 km/h and the remaining layouts use 80 km/h as game settings. Exceeding the limit by more than 0.28 m/s adds five seconds once per traversal. Five service bays are assigned by grid order and shared cyclically. The HUD shows the box number and distance. The gate and vehicle sensor share a local tangent frame. The 4.2 m wide volume extends from 4.8 m before to 1 m beyond the box centre. It tests the vehicle origin and forward direction on the apron. An approach from the wrong direction, a reserved stall or ghost protection prevents capture. The server eases the car to rest in up to 1.35 seconds and opens the chooser. This short alignment is scripted and can brake harder than normal at excessive entry speed. The final alignment check protects confirmation. No precision stop is needed. Confirm an eligible compound or cancel and leave. A cancellation stays latched until exit. Selection time is charged to the race.

Crew approach takes 2.2 s, the wheel cycle takes 3.4 s and clearing the stall takes 2.2 s. The resulting 7.8 s hold is longer than a prepared professional stop. Wing repair adds 4 s. Selection and traffic holds add to elapsed race time. Release checks use longitudinal spacing. Fresh tyres, temperature, wear and repair update only on completion. Accelerate and follow the exit curve back left. Moving cars can collide in the lane. Servicing cars are excluded from impulses. Shared stalls, passing traffic, safe merging and precise garage collisions still need work. Five crews use a shared close-up animation pool. See ANIMATION_SYSTEM.md.

## 2.0 Phase 1

Existing portal and tyre service are retained. Optional fuel is carried through service without refuelling. Local Ridge Soft stop, release and rejoin passed tests/pit.mjs.
