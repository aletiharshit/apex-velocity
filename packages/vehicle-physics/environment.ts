import type { Car } from "./index.ts";
import type { Circuit } from "../track-system/index.ts";

// Retain the old day, sunset, rain and night IDs for saved results.
export const skies = [
  "Clear",
  "Sunset",
  "Heavy Rain",
  "Night",
  "Cloudy",
  "Overcast",
  "Light Rain",
  "Dynamic Weather",
  "Random Weather",
];
export const forecasts = [0, 4, 5, 6, 2, 7, 8];
export const hours = ["Afternoon", "Sunset", "Morning", "Night"];
export const weatherIcons = ["☀", "☀", "☔", "☾", "⛅", "☁", "☂", "◐", "⚄"];
export function resolveWeather(code: number) {
  return code === 8 ? forecasts[Math.floor(Math.random() * 5)] : code;
}
export function atmosphere(code: number, seconds: number) {
  const front = code === 7 ? (1 - Math.cos((seconds * Math.PI) / 105)) / 2 : 0;
  const rain =
    code === 7
      ? Math.max(0, (front - 0.42) / 0.58)
      : code === 2
        ? 1
        : code === 6
          ? 0.38
          : 0;
  const cloud =
    code === 7
      ? Math.min(1, 0.18 + front * 1.3)
      : rain
        ? 1
        : code === 5
          ? 0.93
          : code === 4
            ? 0.5
            : 0;
  return { rain, cloud };
}
export function fitForRain(rain: number) {
  return rain > 0.68 ? 4 : rain > 0.12 ? 3 : 1;
}
export function forecastRain(code:number,seconds:number){
  return atmosphere(code,Math.floor(seconds)+30).rain
}
export function roadWeather(c: Car, rain: number, hour = 0, cloud = 0) {
  c.roadTemp = 38 - 18 * rain - (1 - rain) * ([0, 5, 8, 12][hour] + 6 * cloud);
  c.water = rain;
  c.wet = rain > 0.04;
}
export function gridSlot(c: Car, track: Circuit, index: number) {
  let n = 0,
    dist = 0;
  while (dist < index * 8) {
    n = (n + track.N - 1) % track.N;
    dist += track.segments[n].len;
  }
  const a = track.segments[n],
    d = index % 2 ? 1.8 : -1.8;
  Object.assign(c, {
    x: a.x + d * a.tz,
    z: a.z - d * a.tx,
    index: n,
    heading: Math.atan2(a.tx, a.tz),
    raceRank: index + 1,
  });
}
