import type { Car } from "./index.ts";
import type { Circuit } from "../track-system/index.ts";
// Four overlapping discs along each chassis. All axes in horizontal world space.
const hull = [-1.55, -0.48, 0.61, 1.68];
function velocity(c: Car, nx: number, nz: number, l: number) {
  const x = Math.sin(c.heading),
    z = Math.cos(c.heading);
  return (
    (c.gear < 0 ? -1 : 1) * c.speed * (x * nx + z * nz) +
    (c.slide + c.yaw * l) * (z * nx - x * nz)
  );
}
function apply(
  c: Car,
  nx: number,
  nz: number,
  l: number,
  J: number,
  T: number,
) {
  const x = Math.sin(c.heading),
    z = Math.cos(c.heading);
  const forward = x * nx + z * nz,
    side = z * nx - x * nz;
  const lateral = J * side - T * forward;
  const v = (c.gear < 0 ? -1 : 1) * c.speed + J * forward + T * side;
  c.speed = Math.abs(v);
  if (v * (c.gear < 0 ? -1 : 1) < 0) {
    c.heading += Math.PI;
    c.slide *= -1;
  }
  c.slide += lateral * Math.sign(v * (c.gear < 0 ? -1 : 1) || 1);
  c.yaw = Math.max(-2.6, Math.min(2.6, c.yaw + (l * lateral) / 2.65));
  c.strike(J, l, -side, c.x + x * l - nx * 0.97, c.z + z * l - nz * 0.97);
}
export function collide(a: Car, b: Car, track: Circuit) {
  if (
    a.ghost>0 || b.ghost>0 || a.capturing || b.capturing ||
    a.removed ||
    b.removed ||
    a.choosing || b.choosing || a.service >= 0 ||
    b.service >= 0 ||
    Math.abs(a.x - b.x) > 5.5 ||
    Math.abs(a.z - b.z) > 5.5 ||
    Math.abs(track.segments[a.index].y - track.segments[b.index].y) > 1.4
  )
    return;
  const ax = Math.sin(a.heading),
    az = Math.cos(a.heading),
    bx = Math.sin(b.heading),
    bz = Math.cos(b.heading);
  let min = 1.96 ** 2,
    nx = 0,
    nz = 0,
    u = 0,
    v = 0;
  for (const i of hull)
    for (const j of hull) {
      const x = a.x - b.x + i * ax - j * bx,
        z = a.z - b.z + i * az - j * bz;
      const d = x * x + z * z;
      if (d < min) {
        min = d;
        nx = x;
        nz = z;
        u = i;
        v = j;
      }
    }
  if (min >= 1.96 ** 2) return;
  const distance = Math.sqrt(min);
  if (distance < 1e-6) {
    nx = az;
    nz = -ax;
  } else {
    nx /= distance;
    nz /= distance;
  }
  const half = (1.961 - distance) / 2;
  a.x += half * nx;
  a.z += half * nz;
  b.x -= half * nx;
  b.z -= half * nz;
  const closing = velocity(b, nx, nz, v) - velocity(a, nx, nz, u);
  if (closing <= 0) return;
  // Equal 800 kg masses. J is normal impulse divided by mass.
  const J =
    (1.09 * closing) /
    (2 +
      ((u * (az * nx - ax * nz)) ** 2 + (v * (bz * nx - bx * nz)) ** 2) / 2.65);
  const T = Math.min(
    0.24 * J,
    Math.max(
      -0.24 * J,
      (velocity(b, -nz, nx, v) - velocity(a, -nz, nx, u)) / 2,
    ),
  );
  apply(a, nx, nz, u, J, T);
  apply(b, -nx, -nz, v, J, T);
}
