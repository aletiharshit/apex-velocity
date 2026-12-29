# Timing tower and online laps

The live tower uses the server snapshot order online and race progress offline. Gaps are measured in projected track metres. Finish, DNF, pit status, penalties, compound and fastest recorded lap come from the cars. Expand compact views by tapping LIVE. Race simulation settings control layout. Sector gates validate lap increments. Index-based live ordering can tie within a segment. Local finish order does not fully resolve post-race penalties.

Leaderboards reads GET /api/times with group and days parameters. The server writes lap attempts directly from tick results. It checks the 8 to 1 gate transition, plausibility, surface width, pit visits, retirement, penalties, automatic limiter, connection and bot identity. Results separate venue version, weather, transmission, protocol, rules, bots, pace and lap count. Top 50 laps per category, rolling 7 or 30 days or all time. Guest names can repeat. Server verification covers simulated timing only. No authenticated player identity, friend graph, unique driver aggregation, championship rating, wins or podium database. No client submission endpoint. This is one host’s database. Local bests stay separate.

