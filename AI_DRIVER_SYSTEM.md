# AI driver audit
The previous controller imposed a 24 + 33 × pace m/s straight target, sampled curvature every third point with the first segment length as a proxy, used binary pedal inputs and always aimed at the centreline. At default 0.7 it targeted 47.1 m/s. Engine, aero, gearbox, tyres and timestep were already shared.

The controller now integrates five actual segment lengths per bend and estimates curvature from tangent rotation. Signed curvature relative to neighbouring bends offsets the target toward an apex, bounded to 1.15 m before traffic adjustment. Two backward passes propagate a speed envelope using brake distance, grip and the bicycle model's speed-dependent downforce. Skill adjusts usable grip and braking margins. Throttle and braking are proportional around target speed. No command directly increases vehicle speed. WeakMap caches belong to individual layouts and cars.

Nearby cars influence passing side, following speed and defence. A deterministic grid-index variation affects pace, wet consistency and defence. Blue flags encourage yielding. AI requests service for wear, damage or compound mismatch. Adaptive offline changes skill by five points between eligible finishes. This is a heuristic line, not a global optimum. Multi-car prediction, sustained pressure modelling, qualifying traits, energy and fuel strategy, draft, wake effects and robust pass arbitration remain open. Cars can still touch in a pack. See PERFORMANCE_REPORT.md.

## 2.0 Phase 1

The first Quick Race opponent uses the paired team finish and Team AI label. The AI has the same initial fuel as the player when enabled. No team orders, pace bonus or fuel-saving strategy.
