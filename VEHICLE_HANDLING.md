# Steering and runoff

A held input had the correct direction. A press and release between render callbacks disappeared from the held set before the next physics update. In Chrome, tests/rack.mjs dispatched both right-arrow edges in the same interval while accelerating past 30 km/h. At 90 km/h the baseline map x moved from -0.0033 to -0.0278 m. After buffering it moved from -0.0037 to +0.2702 m. Render cadence affects the exact samples. The new minimum pulse is six physics ticks (50 ms). Held input takes priority. Opposite key pairs cancel. Recovery and mode changes clear buffered input.

Balanced now uses 7 units/s towards lock and 9 towards centre. The old 5.6/8 rates took about 179 ms to full lock. The new rate takes about 143 ms. Reversal spends only the necessary portion of a tick centring. At rest the central lock is 32 degrees. It tapers continuously with speed. The old yaw field held impact rotation only. Steering yaw is now separately observable. Steering does not depend on the view.

Full throttle and full right lock for 30 fixed steps gave these heading changes in radians. The opening straight test uses fresh default tyres and starting gear one. See tests/steering.test.ts.

| Initial m/s | Before | After |
|---|---|---|
|5|0.1462|0.1812|
|15|0.1921|0.2053|
|35|0.1311|0.1339|
|65|0.1116|0.1162|

A 180 degree manoeuvre on the Ridge opening took 12.97 m lateral displacement at about 5.1 m/s with no impacts. The fixed-step trace matched when grouped into 30, 60 and 120 frames per second. This is simulation grouping, not a hardware benchmark.

The same flat Ridge opening was tested with synthetic terrain themes to isolate surface behaviour. Starting at x = −11 m on fresh Medium tyres with automatic gears, speed after four seconds at full throttle was 46.27 km/h on sand, 56.44 on gravel and 79.90 on grass. All three test cars steered back onto asphalt without a reset or barrier hit. These are transient results, not top speeds. Run node --test tests/handling.test.ts to reproduce. Tests also cover split contacts and both steering directions at 6 and 48 m/s, with and without braking.

## 2.0 Phase 1

The new launch path preserves the rack, assist, surface and recovery code. Fuel only changes propulsion mass. Recheck tests/rack.mjs and tests/crash.mjs on a loopback build.
