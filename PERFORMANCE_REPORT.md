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

## Phase 2.1 • five-minute Ridge sessions

Intel Iris Xe (ANGLE D3D11 for GL), Windows, headless installed Chrome,
1120 × 630 viewport, afternoon, Quick Race P20/20, 15 laps, default tyres.
GL = WebGL 2. GPU = WebGPU. Each row covers 300 seconds starting at
speed >2 m/s. A loopback-only bundle probe substitutes the same AI pilot
for player inputs, adding a twentieth AI decision. No physics changes.
This is live traffic, not deterministic playback. Wet means heavy rain.
An asterisk denotes a fresh wet start. Other wet runs follow dry on the
same page. Compare slow sample counts (roughly one sample per second
below 5 km/h, including stops) before comparing different views of traffic.

| Run | FPS | 1% low | Median ms | P95 ms | P99 ms | Peak JS MiB | Slow samples | FPS by minute |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| b887dad GL dry | 53.9 | 25.3 | 17.9 | 23.4 | 26.7 | 183 | 0 | unlogged |
| b887dad GPU dry | 59.8 | 36.6 | 16.7 | 19.1 | 20.3 | 179 | 0 | 59.1 / 60 / 60 / 60 / 60 |
| b887dad GL wet* | 46.9 | 10.4 | 19 | 37.4 | 76.4 | 227 | 71 | 54.5 / 54.6 / 38.7 / 46.8 / 39.8 |
| b887dad GPU wet* | 53 | 7.8 | 17.8 | 26.1 | 67.8 | 248 | 67 | 32.7 / 60 / 60 / 56.8 / 55.5 |
| High GL dry | 54 | 31.3 | 18 | 23.5 | 26.6 | 182 | 0 | 52.6 / 54.4 / 54.6 / 55 / 53.4 |
| High GL wet | 36.3 | 6.2 | 20.3 | 71.6 | 101.2 | 212 | 8 | 47.5 / 23.9 / 27.4 / 31.2 / 51.4 |
| High GPU dry | 59.8 | 36.8 | 16.7 | 18.9 | 20.4 | 178 | 0 | 59.2 / 60 / 60 / 60 / 60 |
| High GPU wet | 59.7 | 29.8 | 16.6 | 22.5 | 24.4 | 223 | 8 | 59.6 / 60 / 59.9 / 60 / 58.9 |
| High GL wet* | 46.2 | 8.5 | 19.7 | 37.9 | 65.5 | 230 | 68 | 39.3 / 54.4 / 49.1 / 44.3 / 44.3 |
| High GPU wet* | 29.2 | 5 | 26 | 80 | 113.5 | 238 | 63 | 31.4 / 28.8 / 36.1 / 20.3 / 29.6 |
| Performance GL dry | 47 | 11 | 17.3 | 44.5 | 72.4 | 170 | 0 | 55.9 / 59.9 / 50.7 / 40 / 28.9 |
| Performance GL wet | 38.2 | 8.2 | 20.7 | 52.5 | 74 | 208 | 8 | 35 / 38.6 / 40.9 / 39.4 / 37 |
| Automatic GL dry | 22.5 | 4.9 | 37.9 | 88.5 | 121.3 | 191 | 0 | 30.6 / 22.4 / 20.8 / 18.8 / 20.1 |
| Automatic GL wet | 36.7 | 7.3 | 19.4 | 58.9 | 85.4 | 221 | 8 | 28.3 / 33.8 / 36.9 / 33.2 / 51.2 |
| Automatic GL dry repeat | 50.4 | 11.3 | 18.2 | 25.9 | 61.7 | 191 | 0 | 50.1 / 52.1 / 53.1 / 55.1 / 41.7 |

1% low is 1000 divided by mean time of slowest 1% of frames. Fixed runs
pin the actual buffer at 1120 × 630 including Performance (normally
772 × 434 here). Automatic ranged from 1120 × 630 to 772 × 434.
The older 241f11b results above are short moving-grid windows only.
The initial five-lap attempt finished early. Excluded an early wet GL
sample including countdown, a suspended baseline GPU run and a second
Automatic rain attempt with a 6.7 s frame gap. That stall matters even
though the interrupted run is unsuitable for comparison. The probe now
clears stale driver references and rejects gaps over five seconds.

### Evidence and limitations

- On High, menu/grid times in ms were GL 5500/1227 (wet grid 861),
  GPU 3198/1117 (wet grid 510). These include browser and test overhead.
  The short GL instrumented follow samples measured 245 draws / 486,335
  triangles dry versus 318 / 561,726 wet. CPU samples include material
  binding, visibility evaluation and render preparation. No single hot
  function explains the worst stalls.
- GL High mean CPU callback ms dry/wet were 6.5/16.8 including draw
  5.7/14.0 and simulation 0.5/2.3 (pilot plus vehicle steps 0.3/1.7).
  GPU High callback 8.3/8.3, draw 7.4/7.3 and simulation 0.6/0.6.
  Animation observer spans averaged 0.22/0.46 ms GL, 0.27/0.28 ms GPU,
  excluding manual rig updates. Shader-start notifications were 6/7 GL
  and 9/10 GPU during these runs. These are not compile durations.
- Profiled GL Performance sampled GPU time averaged 10.7/14.0 ms with
  outliers up to 421/849 ms. CPU and GPU overlap. Performance peaked
  at 2,670 active particles wet vs 6,974 on High GL. Wet High GL held
  86 scene textures even as per-minute FPS fell and recovered. Dry GL
  b887dad grew from 86 to 90 textures, High held 85. Mesh counts change
  as full rigs enter and leave range. Heap peaks are one-second samples,
  not GPU memory. Host responsiveness also varied. Thermal throttling,
  GC pause attribution, VRAM, input latency and GPU pass timings remain
  unproven. Do not infer a universal backend win or a sustained pass.
- The Ridge pass is a planar reflection with HDR fallback. There are no
  separate SSR, volumetric cloud, puddle or cockpit droplet passes to
  downsample. Fog remains analytic. No new compute requirement. Existing
  GPU rain with CPU fallback, pooled spray, vehicle LOD and shader warmup
  remain. This pass did not change AI, spatial collision logic, audio,
  circuit streaming or the 120 Hz physics loop.

### Reproduction

Use the built loopback server with AV_RECORDS=:memory: and GAME_URL
pointing to its 127.0.0.1 origin. Run `node tests/endurance.mjs --fixed`
for High on both backends, omit --fixed for Automatic. Options include
--gl, --gpu, --wet, --capture, --fixed --performance, --profile for timer
queries where available and --repeat --memory for menu GC checks between
races. SECONDS_PER_CASE defaults to 300. Keep browser jobs sequential.
Check the actual backend label for fallback. Probe patterns depend on
the built loop shape. No benchmark globals ship in the client.

### Restart checks and decision

Four 20 s Automatic GL races (dry, wet, dry, wet) on one page ended with
874 meshes each. Menu JS heap after forced GC was 118/129/131/133 MiB,
scene textures 85/86/86/86 and engine cache 83/85/85/85. This suggests
bounded texture reuse across these restarts, not proof of leak freedom.
Fresh wet comparisons show no consistent speedup. WebGPU averaged
29.2 FPS in the fresh wet run versus 59.7 after dry. Repeat on a controlled
host with OS and GPU tracing. Physical mobile and discrete GPU targets
have not been validated.

## Phase 3–4 short regression check

Same Iris Xe host, Chrome WebGL 2 High fixed 1120 × 630, Ridge afternoon
P20/20. One 45 s moving sample per case per build using tests/endurance.mjs
--fixed --gl with SECONDS_PER_CASE=45. Dry followed by heavy rain.

| Version | Weather | FPS | 1% low | P95 / P99 ms | Peak sampled JS MiB |
|---|---|---:|---:|---:|---:|
| 10e2b40 | Dry | 29.7 | 11.3 | 40.8 / 50.8 | 182 |
| 3–4 | Dry | 29.6 | 10.6 | 40.5 / 48.9 | 181 |
| 10e2b40 | Wet | 29.6 | 14.8 | 45.8 / 54.9 | 209 |
| 3–4 | Wet | 29.6 | 14.5 | 47.9 / 57.3 | 202 |

Mean simulation cost changed from 1.8/1.8 to 2.0/1.9 ms dry/wet.
Mean render callbacks stayed near 10.8/11.5 ms. Wet runs both included
eight slow samples. Unit tests overlapped part of the new run. No causal
conclusion about tail latency or sustained performance. Retain WebGPU
with GL fallback pending controlled repeat testing on multiple devices.
