# Apex Velocity 2.0

## Phase 0 • starting point 7620c7f

Clean main at origin and local, previous pre-race configuration work integrated. Work on feature/apex-velocity-2.0 only. Vercel static frontend and Railway persistent backend both track main. Preview builds may run on feature pushes.

React and Vite mount over Babylon WebGPU with WebGL fallback. A live garage shares the scene with circuit rendering. The large initial JS bundle and detailed rival clones are profiling candidates. Track registry serves Ridge and geographic layouts on demand. Pit roads are approximations. Five shared stalls, yellow triggers and timed animated wheel service exist. Hand contact and crew locomotion still need visual QA.

Shared 120 Hz Car simulation drives steering, wheel poses, surface grip, wear, recovery and failures. AI uses curvature and braking profiles. Race control supports neutralization and restarts. Web Audio synthesizes race, contact and service sounds. Express and Colyseus run authoritative rooms. SQLite stores results. Browser preferences and guest identities are local. Never point development at production records.

Public benchmark review via [BrowserGP guide](https://browsergp.com/how-to-play/), [rooms](https://browsergp.com/multiplayer/) and [press material](https://browsergp.com/press/). Guest access, private invites, touch controls and visible customization are useful targets. No comparative driving or FPS claim. No imported assets.

## Gates
1. Connect team selection, garage, navigation and session validation to existing race starts. Test both input layouts and two clients.
2. Profile Ridge, isolate garage cost, compare car materials and lighting against fixed cameras before expanding.
3. Validate thermal, fuel, ERS, setup and AI models against controlled laps.
4. Verify foot contacts, wheel and repair handoffs, forecasts and sound timing.
5. Carry qualifying classification into a weekend grid and podium.
6. Persist career and season standings with migration tests.
7. Reproduce overtakes from recorded events before adding challenges.
8. Test ranked identity, friends, ratings and championship rooms.
9. Check each layout against geographic data including pit merges.
10. Run device, performance, load and regression gates before release.

## 2.0 • Ridge graphics and recovery

Recovery verification is covered by a controlled browser fixture and normal manual collision test. The first Ridge rendering pass targets live wet reflections, asphalt, lighting, spectators, terrain and AV–01 finishes. Next profile the wet pass on a moving 20-car grid with fixed resolution, then author and rebuild both car detail levels in Blender and compare cockpit, wing and brake geometry. Keep Phase 3 gated on graphics and cross-device validation.

## Phase 2.1 gate

Keep Phase 3 on hold. The frame controller, shared rival paint, buffered
crew poses and 20-car endurance probe are in place. Fixed High reached
54.0 GL and 59.8 WebGPU dry, but repeated rain runs and adaptive dry
results varied sharply. Next isolate host load and GPU stalls, investigate
the lap-six wet standstill, repeat controlled fixed and adaptive tests,
extend cleanup checks across circuit changes and validate physical mobile
and dedicated GPU targets before advancing. See PERFORMANCE_REPORT.md.

## Combined 3–4 checkpoint and 5–6 handoff

Gameplay systems and regression coverage landed alongside continued
profiling. Keep wet stutter, physical-device checks, setup validation
across circuits and visual pit handoff review open for optimization.

For Grand Prix Weekend, reuse RaceConfig and the circuit key. Carry
valid qualifying times, stable driver IDs and penalties into grid order.
For Career and World Championship, persist only classified session results
using unique weekend/session IDs. Test duplicate finishes, DNFs, resume
and save migrations before enabling season scoring. No career data or
production database migration is part of this pass.
