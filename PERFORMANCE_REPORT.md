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
