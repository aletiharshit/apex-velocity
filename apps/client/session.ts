import type { Setup } from "./Circuits";
import { catalog } from "../../packages/track-system/catalog.ts";
import { rules, standard } from "../../packages/vehicle-physics/control.ts";
import {
  forecasts,
  resolveWeather,
} from "../../packages/vehicle-physics/environment.ts";

export const teams = ["Ember Works", "Stratos GP", "Solstice Racing"];
export const finishes = ["Corsa", "Ion", "Solar", "Lagoon", "Platinum", "Iris"];
export function validPaint(n: unknown) {
  return typeof n === "number" &&
    Number.isInteger(n) &&
    n >= 0 &&
    n < finishes.length
    ? n
    : 0;
}
export const teamOf = (n: number) => validPaint(n) % teams.length;
export const teammate = (n: number) => (n + teams.length) % finishes.length;
// Scheduled distances for the represented layouts. Ridge is a fictional endurance event.
export const grandPrix: Record<string, number> = {
  ridge: 100,
  "in-buddh": 60,
  "gb-1948": 52,
  "mc-1929": 78,
  "be-1925": 44,
  "it-1922": 53,
  "it-1953": 63,
  "at-1969": 71,
  "hu-1986": 70,
  "nl-1948": 72,
  "es-1991": 66,
  "de-1927": 60,
  "de-1932": 67,
  "fr-1969": 53,
  "pt-2008": 66,
  "it-1914": 59,
  "jp-1962": 53,
  "cn-2004": 56,
  "sg-2008": 62,
  "bh-2002": 57,
  "sa-2021": 50,
  "ae-2009": 58,
  "qa-2004": 57,
  "my-1999": 56,
  "tr-2005": 58,
  "az-2016": 51,
  "us-2012": 56,
  "us-2023": 50,
  "us-2022": 57,
  "ca-1978": 70,
  "br-1940": 71,
  "au-1953": 58,
  "mx-1962": 71,
  "za-1961": 72,
};
export const difficulty = [
  "Beginner",
  "Amateur",
  "Professional",
  "Expert",
  "Legendary",
];
export const pace = [0, 0.3, 0.7, 0.9, 1.1];
export type RaceConfig = Setup & {
  paint: number;
  fuel: boolean;
  fuelPercent:number;
  bots: number;
  hour: number;
  grid: number;
  custom: number;
  compound: number;
  skill: number;
  assist: number;
  limiter: boolean;
  distance: string;
};
export function defaults(): RaceConfig {
  return {
    id: "ridge",
    laps: 5,
    bots: 19,
    paint: 0,
    fuel: false,fuelPercent:100,
    weather: 0,
    hour: 0,
    grid: 0,
    custom: 1,
    compound: 1,
    skill: 2,
    auto: true,
    rules: standard,
    adaptive: false,
    assist: 0,
    limiter: false,
    distance: "",
  };
}
export function validate(v: Partial<RaceConfig>): RaceConfig {
  const d = defaults();
  const num = (n: unknown, max: number, base = 0, min = 0) =>
    typeof n === "number" && Number.isInteger(n) && n >= min && n <= max
      ? n
      : base;
  const id = catalog.find((c) => c.id === v.id)?.id ?? d.id;
  const bots = num(v.bots, 19, 19);
  const distance =
    v.distance === "gp" || v.distance === "custom" ? v.distance : "";
  const skill = num(v.skill, 4, 2);
  return {
    ...d,
    paint: validPaint(v.paint),
    fuel: v.fuel === true,fuelPercent:num(v.fuelPercent,120,100,70),
    id,
    bots,
    skill,
    pace: pace[skill],
    distance,
    laps: distance === "gp" ? grandPrix[id] : num(v.laps, 100, 5, 1),
    weather: forecasts.includes(v.weather ?? -1) ? v.weather! : 0,
    hour: num(v.hour, 3),
    grid: num(v.grid, 4),
    custom: num(v.custom, bots + 1, 1, 1),
    compound: num(v.compound, 4, 1),
    auto: v.auto !== false,
    rules: rules(v.rules ?? standard),
    assist: num(v.assist, 3),
    limiter: v.limiter === true,
  };
}
export function startPosition(v: RaceConfig) {
  if (v.grid === 3) return 1 + Math.floor(Math.random() * (v.bots + 1));
  return [1, Math.ceil((v.bots + 1) / 2), v.bots + 1, 1, v.custom][v.grid];
}

// Resolve stochastic choices once. Restart retains the same grid and sky.
export function createSession(input: Setup, quick?: RaceConfig) {
  const setup = quick && validate(quick);
  const config = setup ?? input;
  const weather = resolveWeather(config.weather);
  return {
    config,
    weather,
    hour: setup?.hour ?? (weather === 1 || weather === 3 ? weather : 0),
    position: setup ? startPosition(setup) : 1,
  };
}
