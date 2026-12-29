# In-box choice

All five fresh compounds are available without inventory limits. Opening or dismissing the selector preserves the fitted set. Confirmation starts a timed 3.4 s stop, or 7.4 s including front-wing repair. Completion after traffic clearance resets wear, puncture damage and initial temperature. Pressure follows temperature. Zero-health retirement overrides selection. No used-set inventory or refuelling.

# Tyre telemetry and physics

The local simulation and room server share packages/vehicle-physics/tyres.ts. Each corner stores consumed tread from 0 to 1, damage and temperature. The HUD rounds remaining life up so only exhausted tyres show zero. Pressure is an estimate in psi from absolute temperature and leakage, referenced to 24 front and 22 rear at 90 °C. Damage indications can appear in visual-only mode.

|Compound|Sidewall|Reference distance (km)|Target °C|New °C|
|---|---|---:|---:|---:|
|Soft|Red|16|96|65|
|Medium|Yellow|24|90|64|
|Hard|White|35|86|62|
|Intermediate|Green|19|77|54|
|Full Wet|Blue|16.5|69|48|

These are game tuning values. Stress scales distance wear by braking, drive, lateral load transfer, corner damage, pressure error, speed, surface and compound mismatch. Slip, lockup and wheelspin are inferred. Track temperatures use dry/wet presets of 38/20 °C. No dynamic fuel mass, setup data, measured inflation, water depth or individual wheel speed solver yet.

Worst tread loss w scales grip by 1 − 0.18w − 0.29w³. Mean temperature and compound modify grip further. Front and rear wear imbalance changes steering response. Green exceeds 60%, yellow covers 41–60%, orange 21–40%, red 1–20%, flashing at 10% or lower or punctured. Wear accelerates in the final tenth. Zero always triggers retirement. No random puncture roll. Disabling degradation stops new wear without restoring tread.

