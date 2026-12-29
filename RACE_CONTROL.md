# Portal and recovery rules

The director evaluates impact events before the stuck delay expires. Yellow and VSC severity thresholds and broadcast transitions remain unchanged. An operational recovered car rejoins without resetting the race clock. Passing a moving ranked rival while ghosted incurs five seconds. Server lap validation excludes ghosted laps. The multiplayer host sets recoveryMode (0 automatic, 1 manual, 2 strict). Protocol av-race-7 accepts a reset command only. A shared bay is reserved through alignment, selection and the full servicing interval. The release signal follows clearance and any traffic holds. The server chooses placement, ghost duration and pit service state. tests/recovery-online.mjs checks both clients against the same recovery while sending untrusted pose and timing fields.

# Broadcast banner

RaceBanner reads the active director or authoritative snapshot. A new event serial starts the slide animation. The VSC instruction collapses after 3.2 s while the timing delta remains visible. The signed display rounds to hundredths to suppress negative zero. Penalties still use the unrounded simulation value. Safety Car, yellow, double yellow, red, restart and green reuse this presentation. Green clears automatically.

Run node tests/banner.mjs on the built server. The test keeps the car stationary on the racing line with vehicle contacts and red flags disabled to isolate VSC deployment. It captures both announcement and compact states. The simulation tests independently exercise timing, passing penalties and return to green.

# Virtual Safety Car

This game profile uses three equal-index VSC sectors and a 24 m/s reference. After three seconds of grace, accumulate dt × (1 − speed / 24) while racing outside pit lane. The sector readout resets at sector changes. The overall delta persists. A deficit exceeding 0.4 s on entry to VSC ending adds five seconds when penalties are enabled. Position-based passing restrictions apply. A centreline obstruction persisting beyond five seconds can trigger VSC. Larger events can escalate to Safety Car or red. Clear conditions after 12 seconds permit an ending period of three seconds. Race timing and pit service continue under VSC. No circuit-specific official reference or independent debris simulation.

# Branch timing and incident response

Both routes advance by projected main-circuit station through the same eight ordered gates. Time continues during service. Pit speed checks apply between the divider ends. The Safety Car now uses steering and pedals for its pit approach and departure. Its parking location is the central bay, with no persistent parked mesh between deployments. Incident indications remain sector based. The HUD plots the deployed Safety Car but does not yet plot individual debris.

# Retired cars

Evaluate stopped DNFs against track position and other hazards. A stranded car can raise double yellow. Recovery uses a five-second clearance timer once stopped under applicable restrictions. Removal is an approximation without animated marshals, towing equipment or fire response. Race time and unaffected drivers continue.

# AV club profile
These are game rules, without an official season claim. The offline director and authoritative server use Control.update. Snapshots carry phase, incident sequence, sector and pace-car pose. The room host chooses rules before readiness. Driver packets cannot set damage, positions, flags or lap results.

- Three index-based sectors. Impact severity below 4 m/s of contact velocity change does not trigger a flag. Yellow and double yellow cap affected drivers at 32 and 18 m/s. Prolonged stops or wrong-way travel can also create a hazard. Blue warns slower lapped traffic.
- Standard Safety Car threshold 24 m/s, reduced frequency 32, increased 18. Off falls back to available VSC or yellow. The dedicated vehicle starts in the service lane, drives under pilot control and collects the leader within 65 m. Following targets depend on gaps. After 12 seconds in queue with no persistent stop it requests the pit path, switches off warnings and returns to the service point. Three seconds of restart preparation precede green. Race timing and pit requests continue.
- VSC starts at 12 m/s severity when enabled and below the physical deployment threshold. The 24 m/s target applies automatically. After a three-second grace period delta accumulates as elapsed time minus distance divided by target speed. A deficit over 0.4 s at ending costs five seconds with passing penalties enabled. Ending lasts three seconds. Restricted pass detection compares running order and speed. It can misclassify close fights or miss a pass.
- Three nearby persistent hazards can stop the field. The clock freezes during a six-second stationary hold, then cars restart in place with progress retained. Retired cars become non-contact after five seconds under control. This approximates clearance without personnel. No animated marshals, recovery equipment, grid reconstruction, weather adjudication, unlapping, physical safety-car engine audio or exact regulatory pass exceptions. Persistent hazards can prolong neutralization. Pit occupancy is simplified. Offline finish order still uses crossing order with added time displayed.
