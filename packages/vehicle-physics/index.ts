import { ridge, type Circuit } from "../track-system/index.ts";
export const dt = 1 / 120;
export const limits = [0, 103, 143, 180, 213, 245, 276, 303, 340];
export class Car {
  x = 0;
  z = 0;
  heading:number
  #track:Circuit
  constructor(track=ridge){
    this.#track=track
    this.heading=Math.atan2(track.segments[0].tx,track.segments[0].tz)
  }
  speed = 0;
  steer = 0;
  gear = 1;
  rpm = 4000;
  index = 0;
  hits = 0;
  lap = 1;
  time = 0;
  best = Infinity;
  gate = 1;
  started = false;
  spin = 0;
  shift(by: number) {
    const g = this.gear + by;
    if (g >= 1 && g <= 8 && this.speed * 3.6 <= limits[g]) this.gear = g;
  }
  step(input: number, gas: boolean, brake: boolean, auto = true) {
    const {project}=this.#track
    if (!this.started && !gas) return;
    this.started = true;
    this.time += dt;
    const v = this.speed,
      k = v * 3.6;
    if (auto)
      this.shift(
        k > limits[this.gear] * 0.976
          ? 1
          : k < limits[this.gear - 1] * 0.87
            ? -1
            : 0,
      );
    const ratio = k / limits[this.gear];
    this.rpm = Math.max(4000, Math.min(15000, ratio * 15000));
    const off = Math.abs(project(this.x, this.z).offset) > 8;
    // Assisted bicycle model. Forces in N, mass 800 kg, friction circle in m/s².
    const grip = (off ? 0.48 : 1.58) * (9.81 + 0.003 * v * v);
    this.steer += Math.max(-4 * dt, Math.min(4 * dt, input - this.steer));
    const angle = (this.steer * 0.41) / (1 + 0.0019 * v * v);
    // Reserve longitudinal grip under braking, even at full steering lock.
    const cornerLimit = brake ? grip * 0.78 : grip;
    const lateral = Math.max(
      -cornerLimit,
      Math.min(cornerLimit, (v * v * Math.tan(angle)) / 3.55),
    );
    const available = Math.sqrt(Math.max(0, grip * grip - lateral * lateral));
    const thrust =
      gas && ratio < 1
        ? Math.min(
            14500,
            (600000 * (0.76 + 0.24 * Math.sin(Math.PI * ratio))) /
              Math.max(v, 1),
          )
        : 0;
    const accel = brake
      ? -Math.min(46, available)
      : Math.min(available, thrust / 800);
    this.speed = Math.max(
      0,
      v +
        dt * (accel - 0.00085 * v * v - (off ? 4 + 0.14 * v : gas ? 0.2 : 1.7)),
    );
    this.heading += (dt * lateral) / Math.max(0.1, v);
    this.spin += (dt * this.speed) / 0.36;
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.z += Math.cos(this.heading) * this.speed * dt;
    const s = project(this.x, this.z);
    if (Math.abs(s.offset) > 12.85) {
      const correction = s.offset - Math.sign(s.offset) * 12.75;
      this.x -= correction * s.tz;
      this.z += correction * s.tx;
      const tangent = Math.atan2(s.tx, s.tz);
      this.speed *= 0.82 * Math.abs(Math.cos(this.heading - tangent));
      this.heading = tangent - Math.sign(s.offset) * 0.12;
      this.hits++;
    }
    this.progress(s.index);
  }
  progress(next: number) {
    const {N}=this.#track
    const forward = (next - this.index + N) % N;
    const target = ((this.gate * N) / 8) % N;
    const gap = (target - this.index + N) % N;
    if (gap > 0 && gap <= forward && forward <= 3) {
      if (++this.gate === 9) {
        this.best = Math.min(this.best, this.time);
        this.time = 0;
        this.lap++;
        this.gate = 1;
      }
    }
    this.index = next;
  }
}
