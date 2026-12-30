import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  p.setDefaultTimeout(75000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto((process.env.GAME_URL || "http://127.0.0.1:2571") + "/?webgl");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Settings");
  await click("Race simulation");
  await click("Competitive");
  await p.screenshot({ path: "tests/results/rules.jpg" });
  await click("Back");
  await click("Back");
  await click(/Quick Race/i);
 await p.getByLabel('Number of Opponents').selectOption('5')
 await p.getByRole('button',{name:'Start Race',exact:true}).click()
  await p.keyboard.down("w");
  await p
    .locator(".raceFlag")
    .filter({ hasText: /safety car/i })
    .waitFor();
  await p.keyboard.up("w");
  await p.screenshot({ path: "tests/results/sc.jpg" });
  console.log(await p.locator(".raceFlag").innerText());
  assert.equal(errors.length, 0);
} finally {
  await b.close();
}
