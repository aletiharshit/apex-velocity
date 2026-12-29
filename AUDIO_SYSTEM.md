# Live racing mix

apps/client/Audio.tsx owns one Web Audio context created on the first key or pointer event. Each continuous source feeds its own gain and stereo panner, then a bus, master and compressor. Settings persist in avMix. The four saved gains are Master, Racing, Collision and Pit Stop. Legacy Engine controls the initial Racing gain. Master mute ramps the entire graph down. The mixer suspends on hidden tabs and silences driving layers when leaving a race. Race Control messages stay on the HUD.

The engine uses a custom harmonic oscillator at RPM/60 emphasizing the third-order firing component, detuned exhaust, intake noise, load whine and limiter modulation. Shift transients use observed gear transitions. Slip, brakes, surface contact, weather and speed drive filtered noise and keyed tones. Six nearby rivals (three on coarse pointers) use stereo direction, distance rolloff and a bounded radial Doppler approximation. Clients synthesize from local and replicated telemetry. No audio is streamed. The collision mix uses impact magnitude and direction rather than a material library. The crowd bed near the pit approach is synthetic.

No measured engine or crew recordings are bundled. Higher fidelity requires cleared dry and loaded RPM sweeps, lift-off and limiter transitions, shift samples, close and exterior exhaust perspectives, wheel surface recordings, gun and jack stems, individual barrier recordings and team radio. Surround HRTF, broadcast-camera listener placement, measured reverberation, tunnels, thunder and sampled crowds remain open. Music, file selection, interface tones and speech have been removed.

Run tests/sound.mjs with GAME_URL set to the built game URL. Chrome instruments the live graph, moves all four gains and master mute, checks single-context operation and compares idle, acceleration and pause. tests/pit.mjs samples the pit bus alongside actual HUD phases. These checks verify signal behaviour, not subjective fidelity.

