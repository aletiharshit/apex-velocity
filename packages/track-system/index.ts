const anchors = [
  [0, 0],
  [0, 160],
  [25, 225],
  [120, 260],
  [210, 226],
  [236, 145],
  [205, 80],
  [130, 35],
  [135, -32],
  [250, -110],
  [246, -194],
  [170, -235],
  [50, -200],
  [0, -135],
];
export const road = anchors.flatMap((_, i, a) =>
  Array.from({ length: 64 }, (_, j) => {
    const t = j / 64;
    function axis(k: number) {
      const [p, q, r, s] = [-1, 0, 1, 2].map(
        (n) => a[(i + n + a.length) % a.length][k],
      );
      return (
        q +
        0.5 *
          t *
          (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)))
      );
    }
    return { x: axis(0), z: axis(1) };
  }),
);
export const N = road.length;
export const segments = road.map(({ x, z }, i) => {
  const b = road[(i + 1) % N],
    dx = b.x - x,
    dz = b.z - z,
    len = Math.hypot(dx, dz);
  return { x, z, len, tx: dx / len, tz: dz / len };
});
export const length = segments.reduce((a, b) => a + b.len, 0);
export function project(x: number, z: number) {
  let best = Infinity,
    index = 0,
    offset = 0;
  for (let i = 0; i < N; i++) {
    const s = segments[i],
      dx = x - s.x,
      dz = z - s.z;
    const along = Math.min(s.len, Math.max(0, dx * s.tx + dz * s.tz));
    const d = (dx - along * s.tx) ** 2 + (dz - along * s.tz) ** 2;
    if (d < best) {
      best = d;
      index = i;
      offset = dx * s.tz - dz * s.tx;
    }
  }
  return { index, offset, ...segments[index] };
}
