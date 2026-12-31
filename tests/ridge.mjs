import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const base = new URL(process.env.GAME_URL);
assert.equal(base.hostname, "127.0.0.1");
const prefix =
  "tests/results/ridge-" +
  (process.argv.includes("--before") ? "before" : "after");
await mkdir("tests/results", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 630 } });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      /shader|webgl|webgpu|material|texture/i.test(m.text())
    )
      errors.push(m.text().slice(0, 200));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  const press = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(base.origin + "/?webgl");
  await press("Garage");
  await p.waitForTimeout(1800);
  await p.screenshot({ path: prefix + "-studio.jpg" });
  await press("Back");
  for (const [sky, hour, id] of [
    [0, 0, "day"],
    [0, 1, "sunset"],
    [2, 0, "storm"],
  ]) {
    await press("Quick Race");
    await p.getByLabel("Number of Opponents").selectOption("0");
    await p.getByLabel("Weather", { exact: true }).selectOption(String(sky));
    await p.getByLabel("Time of Day").selectOption(String(hour));
    await press("Start Race");
    await p.locator(".lights").waitFor();
    await p.locator(".lights").waitFor({ state: "hidden" });
    await p.keyboard.press("v");
    const sample = await p.evaluate(async () => {
      const frame = () => new Promise(requestAnimationFrame);
      for (let i = 0; i < 45; i++) await frame();
      const t = [await frame()];
      for (let i = 0; i < 120; i++) t.push(await frame());
      const d = t
        .slice(1)
        .map((v, i) => v - t[i])
        .sort((a, b) => a - b);
      return [
        Math.round(120000 / (t[120] - t[0])),
        Math.round(d[59]),
        Math.round(d[113]),
      ];
    });
    console.log(id, sample, errors);
    await p.screenshot({ path: prefix + "-" + id + ".jpg", quality: 94 });
    await p.keyboard.press("v");
    await press("Ⅱ");
    await press("Main menu");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
