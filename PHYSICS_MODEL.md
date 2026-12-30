# Four-contact handling, protocol av-race-10

The previous loose-surface force budget started at 0.48 × g before tyre condition. At full throttle it lost up to 4 + 0.14v m/s² to the ground in addition to aerodynamic drag. Coasting resistance applied at partial throttle could consume the remainder. The former Ridge left runoff test reached only 12.90 km/h after ten seconds at full input, 5.47 at half. There was no global 3 km/h cap. Gear choice, condition and speed constraints from flags or the limiter still matter.

Each of four wheel centres is projected using the chassis pose and the circuit segment neighbourhood. The pit apron has its own surface. The visible edge strip spans width minus 0.30 to width plus 0.55 metres. Runoff type is a game approximation by venue theme and side. Rolling losses ramp away from rest with a bounded quadratic term. Each wheel filters longitudinal and lateral capacity and resistance with an 85 ms time constant. The bicycle model averages the four contributions after elliptical combined-grip limits. It reserves braking authority while turning. Wet asphalt builds on the existing compound response. Degradation also uses each wheel's surface and slip. See packages/vehicle-physics/handling.ts for editable coefficients.

Road angle uses the central rack tangent divided by 1 ± Ackermann fraction × 0.841 × tangent / 3.55. Front and rear half tracks are 0.841 and 0.795 m. With no slip the nominal radius is 3.55 / abs(tangent). The four-contact bicycle solver limits the lateral demand before integrating steering yaw. A small longitudinal grip reserve now prevents saturated steering from consuming the entire drive budget. Normalized load transfer uses prior acceleration and yaw, with a 0.9 exponent for load sensitivity.

Angular speed projects the signed chassis speed and yaw at each wheel onto its steered axis and divides by 0.36 m. Demand beyond available grip models brake slip and driven-wheel overspeed. Slip angles are kinematic diagnostics. The solver still approximates axle balance and transient understeer and oversteer. No independent unsprung rigid bodies, soil sinkage, measured tyre curves, split-grip yaw moment, slope force, deep trap or full contact patch simulation.

# AV club simulation
Car.step runs at 120 Hz in SI units. AI and humans share an 800 kg bicycle model, torque curve, eight ratios, final drive, shift interruptions, downforce and combined acceleration budget. Grip scales with surface, tyre state and enabled damage. Contact adds lateral velocity and yaw rate with separate exponential decay. Crossing eight ordered gates remains mandatory.

The renderer follows track elevation. Dynamics remain planar. Height rejects contacts across bridges. The solver uses fixed samples and approximate chassis inertia. There is no spring-damper suspension, individual tyre force solver, fuel load evolution or calibrated crash data. See COLLISION_SYSTEM.md and DAMAGE_SYSTEM.md.

## 2.0 Phase 1

Optional Quick Race fuel starts at 1 kg plus 0.37 kg/km. Burn per second is 0.00035 kg plus speed in m/s times (0.00011 + 0.00025 × throttle). Remaining fuel adds to the 800 kg propulsion mass. Exhaustion triggers DNF. This estimate excludes thermal efficiency, idle burn during held service, brake load and ERS. No online fuel changes.
