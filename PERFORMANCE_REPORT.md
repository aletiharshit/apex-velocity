# Controlled pace measurements
Node 24, dry Ridge, lone AV-01, standing start, fresh Medium tyres, automatic transmission, same 120 Hz timestep and fixed mass. Times are simulation seconds for one lap. Peak speeds are sampled from the car. No fuel system is present.

| Controller | Lap s | Peak km/h |
|---|---:|---:|
| Former default 0.7 | 49.242 | 169.9 |
| Former top 1.0 | 46.742 | 205.5 |
| Beginner 0 | 46.717 | 221.1 |
| Amateur 30 | 42.608 | 224.7 |
| Professional 70 | 38.675 | 230.9 |
| Expert 90 | 37.083 | 235.3 |
| Legendary 110 | 35.933 | 238.5 |

Each measured lap had zero barrier contacts. Default lap time fell 21.5%. Run node --test tests/racing.test.ts for the new tier comparison. A separate Legendary sweep completed 33 imported layouts without wall hits, including Monza at 114.95 s. The sweep used one car per circuit. Early exploratory results with the wrong track passed to the constructor were discarded. A six-car Ridge exercise saw all five quicker drivers pass a slower starter, with four cars recording one contact each. No sustained frame time, mobile thermal or 20-driver load benchmark. The Vite chunk warning remains.

## 2.0 baseline 7620c7f

181 Node tests passed. Chrome WebGL, 60 RAF intervals per sample, Ridge five opponents, node tests/phase1.mjs --baseline. Desktop 1366x768 startup 4837 ms, menu 59 FPS, race 11 FPS (67/200 ms median/p95), JS heap 200 MB. Emulated touch 844x390 startup 5053 ms, menu 60 FPS, race 10 FPS (100/184 ms), heap 203 MB. Local screenshots tests/results/baseline-{home,race}[-touch].jpg. Short samples on this host only.

## 2.0 Phase 1

Repeat local WebGL samples after profile save, garage orbit, reload and optional fuel. Desktop startup 5436 ms, menu 58.1 FPS, race 57.1 FPS (17/18 ms median/p95), heap 194 MB. Touch emulation startup 2414 ms, menu 60 FPS, race 40 FPS (17/50 ms), heap 265 MB. Changing warmup, concurrent test load and short duration preclude attributing improvements to code. Main bundle still about 6.87 MB before compression.

## 2.0 • Ridge rendering, local Chrome WebGL 2

Run node tests/ridge.mjs with GAME_URL=http://127.0.0.1:2603 against the built in-memory server. Use --before only on the baseline renderer. Default adaptive desktop settings, 1120 × 630, no rivals, stationary chase view, 45 warmup intervals then 120 RAF samples per condition. A prolonged stationary session can activate VSC.

| Run | Day FPS | Sunset FPS | Heavy rain FPS |
|---|---:|---:|---:|
| Original renderer, first session | 55 | 58 | 51 |
| Interim renderer, same session before seating fixes | 60 | 60 | 60 |
| Corrected seating, later slow host session | 11 | 9 | 6 |
| Final adaptive pass, later session | 11 | 12 | 11 |

Final frame times median/p95 in milliseconds were 99/132 day, 85/132 sunset, 86/133 storm. No sampled page or shader errors. Vite bundling also changed from about 10 seconds to 191 seconds across sessions. These are observations on a variable host, not an isolated attribution of FPS changes or representative device rates. The final storm image shows the HDR fallback. The earlier full mirror rendered trackside lighting. No performance sign-off. Profile the same build and baseline back-to-back at fixed resolution on hardware, including a moving grid. Final production client entry 6876.14 kB, 1584.61 kB gzip, chunk size warning remains.

## 2.0 Phase 2 • Ridge, P20 of 20

Local production client, Chrome WebGL 2, 1120 × 630 viewport. Run
`node tests/grid20.mjs` with GAME_URL set to the loopback server.
The harness samples 48 animation frames after 12 warmup frames in each
case and counts WebGL triangle submissions including instance multiplicity.
Baseline is 28933e0 with the same harness. Values are before → after.

| Condition | FPS | p95 ms | Calls/frame | Triangles/frame | Render width |
|---|---:|---:|---:|---:|---:|
| Dry paused | 8.9 → 17.9 | 150 → 84 | 1541 → 306 | 1307400 → 504780 | 1120 → 1018 |
| Dry accelerating | 4.9 → 9.8 | 401 → 233 | 1524 → 252 | 1430887 → 580645 | 1018 → 933 |
| Heavy rain paused | 8.3 → 22.9 | 166 → 86 | 1543 → 308 | 1561544 → 518156 | 933 → 861 |
| Heavy rain accelerating | 4.8 → 16.5 | 433 → 119 | 1616 → 346 | 1762361 → 473899 | 861 → 829 |

Short samples, adaptive resolution, different positions after launch and variable
host load limit FPS comparisons. A renderer-only intermediate dry paused run
at 1120 width also measured 306 calls. Moving dry reached just 5.3 FPS in
that run. Repeat on fixed-resolution physical hardware before setting budgets.
No sustained 30/60 FPS claim. Next profile physics catch-up and pit apron costs.

## Phase 2 • fixed-resolution follow-up

Chrome WebGL 2, ANGLE D3D11, Intel Iris Xe. Use the loopback production
server, set GAME_URL, then run `node tests/grid20.mjs --fixed --profile`
for Chrome CPU profiling or `node tests/grid20.mjs --fixed --native` to
avoid both the CPU profiler and intercepted draw calls. Fixed mode intercepts
the local Vite bundle and disables the adaptive budget in memory, including
its reflection fallback. It asserts the exact render dimensions. The game
build still has its normal adaptive policy. A changed minifier may require
updating the test matcher.

Ridge, P20, 19 AI, chase camera, 1120 × 630 throughout. 12 warm-up frames
and 48 measured frames per case. Baseline d46a0fa with the new harness.

| Profiled case | FPS before → after | p95 ms before → after | Calls before → after |
|---|---:|---:|---:|
| Dry paused | 20 → 41.1 | 70 → 50 | 306 → 282 |
| Dry accelerating | 8.9 → 8.7 | 333 → 234 | 280 → 332 |
| Rain paused | 23.2 → 18.7 | 84 → 99 | 406 → 370 |
| Rain accelerating | 6.8 → 6.0 | 450 → 551 | 515 → 334 |

The uninstrumented draw path after changes recorded 6.2 FPS dry (417 ms p95,
3/48 frames within 34 ms) and 7.8 FPS wet (234 ms p95, 9/48 within 34 ms)
under acceleration. There is no evidence yet of sustained 30 FPS or of a
net improvement in moving FPS. Paused scene triangle counts stayed at
504780 dry and 606278 wet. Moving views sample different positions and
nearby car counts. The CPU samples include road projection, vehicle steps,
active mesh evaluation, animation seeks and intermittent garbage collection.
The short samples do not isolate GPU time. Next compare replayed poses and
measure physics catch-up time per frame separately from GPU submission.

## Phase 2 • moving grid and GPU apron batches

Local Chrome, Ridge P20/20, Intel Iris Xe host. Use GAME_URL set to the
loopback server and run `node tests/grid20.mjs --fixed --native --timings --follow`.
Add `--default-backend` for the default engine, WebGPU on this host. The
optional `--meshes` flag with timings inspects active material batches.
The timings option instruments the local minified loop only. Breakdown
entries are mean input and simulation ms, fixed steps per frame, draw
callback ms and total callback ms. These are CPU wall times including
possible waits, not GPU timestamp queries.

The harness holds throttle through two moving samples in each condition.
Each sample warms for 12 frames and measures 48 at 1120 × 630. The second
sample starts later on the straight. Speeds, traffic and visible scenery
vary with frame pacing. No paused frames are included in this table.

| Candidate | Weather | First FPS | Follow FPS | First / follow p95 ms |
|---|---|---:|---:|---:|
| 241f11b WebGL 2 | Dry | 7.9 | unmeasured | 463 / — |
| 241f11b WebGL 2 | Heavy rain | 21.7 | unmeasured | 100 / — |
| WebGL 2 | Dry | 44.3 | 30.0 | 33 / 83 |
| WebGL 2 | Heavy rain | 32.0 | 18.3 | 50 / 67 |
| WebGL 2 repeat | Dry | 35.6 | 23.8 | 50 / 130 |
| WebGL 2 repeat | Heavy rain | 30.0 | 20.4 | 50 / 67 |
| WebGPU | Dry | 11.8 | 15.8 | 200 / 112 |
| WebGPU | Heavy rain | 25.3 | 10.7 | 67 / 179 |

No stable 30 FPS pass. In the repeat, 45 then 39 dry frames and 38 then
22 wet frames out of 48 took at most 34 ms. Timing varies substantially on
this host. In particular the second baseline launch recorded 6.3 FPS dry.
Separate experiments partitioning the track mesh and filtering the wet
mirror list were discarded after worse results. Scene mesh count at the
dry grid fell from 897 to 642 with the shared crew batches. Visible crew
geometry can still exceed 600k triangles. Follow-up needs long controlled
replays and separate GPU timings for reflections, skinning and shadows.
Physical mobile performance and sustained laps remain unverified.
