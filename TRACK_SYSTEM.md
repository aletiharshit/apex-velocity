# Connected road geometry

packages/track-system/index.ts fits a run of at least 144 metres by heading change and clearance. The pit object stores start/end indices, longitudinal station at each segment, two junctions, five box stations, limits and the centre and outer edge functions. A cubic smoothstep bends the branch from zero offset to 16 or 18 metres and back. The main centreline supplies vertical samples and tangent frames. This representation supports parallel routes but cannot yet represent an independent tunnel or a lane wrapping around the lap seam.

Babylon extrudes the apron and divider from these samples. Car.step projects onto the shared station and constrains movement according to the previous side of the divider. Projection advances the same ordered gates on either route. Distances are longitudinal estimates. Only the complete selected circuit needs loading. Run node tests/export-routes.mjs after changing track data to rebuild apps/client/routes.ts. Both SVG views use that compact export. Teal marks the branch, gold the assigned stall, red the start and direction and violet the game sector boundaries. At whole-track zoom close parallel paths can overlap.

The projection, steering, drive, braking and wear models run at 120 Hz. The steering controller aims seven metres ahead on the branch and slows toward the assigned stop. Service locking is separate. Manual driving is the default. The Safety Car initializes parked on the branch when deployed and leaves simulation upon stopping on its return.

