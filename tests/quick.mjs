import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.setDefaultTimeout(55000);
    const press = (name) =>
      p.getByRole("button", { name, exact: typeof name === "string" }).click();
    const field = (name) => p.getByRole("combobox", { name, exact: true });
    const select = (name, n) => field(name).selectOption({ value: String(n) });
    const check = async (name, v) =>
      assert.equal(await field(name).inputValue(), String(v));
    const snap = (name) =>
      p.screenshot({ path: "tests/results/quick-" + name + ".jpg" });
    await p.goto(process.env.GAME_URL + "/?webgl");
    await press(/Quick Race/i);
    await check("Number of Laps", 5);
    await check("Number of Opponents", 19);
    assert.equal(await p.locator(".clock,.lights").count(), 0);
    if (!mobile) {
      await press("Start Race");
      await p.locator(".clock").filter({ hasText: "P1/20" }).waitFor();
      await p.locator(".lights").waitFor({ state: "hidden" });
      await p.keyboard.down("w");
      await p.waitForFunction(
        () => Number(document.querySelector(".speed b")?.textContent) > 25,
      );
      await p.keyboard.up("w");
      await press("Ⅱ");
      await press("Main menu");
      await press(/Quick Race/i);
    }
    await press("Back");
    await press(/Quick Race/i);
    await select("Circuit", "mc-1929");
    await select("Number of Laps", "gp");
    await p.locator("footer").filter({ hasText: "78 laps" }).waitFor();
    await select("Circuit", "it-1922");
    await p.locator("footer").filter({ hasText: "53 laps" }).waitFor();
    await select("Circuit", "mc-1929");
    await select("Number of Laps", 10);
    await select("Weather", 2);
    await select("Time of Day", 3);
    await select("Number of Opponents", 9);
    await select("Starting Grid Position", 4);
    await select("Custom Position", 6);
    await select("AI Difficulty", 3);
    await select("Transmission", 1);
    await select("Starting Tyre Compound", 4);
    await press(/Car-to-car collisions/i);
    assert.ok(
      await p
        .locator(".quick")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    await p.locator(".quick").evaluate((e) => (e.scrollTop = 0));
    await snap(mobile ? "phone" : "desktop");
    await p
      .getByRole("button", { name: "Start Race" })
      .scrollIntoViewIfNeeded();
    await snap(mobile ? "phone-summary" : "summary");
    if (mobile) {
      await press("Restore Defaults");
      await check("Number of Laps", 5);
      await check("Weather", 0);
      await select("Number of Opponents", 0);
      await select("Number of Laps", 1);
      await p.getByRole("button", { name: "Start Race" }).tap();
      await p.locator(".clock").filter({ hasText: "LAP 1/1" }).waitFor();
      assert.doesNotMatch(await p.locator(".clock").innerText(), /AI GRID/);
    } else {
      await press("Start Race");
      await p.locator(".clock").filter({ hasText: "LAP 1/10" }).waitFor();
      const hud = await p.locator(".clock").innerText();
      console.log(hud);
      assert.match(hud, /P7\/10/);
      assert.match(hud, /Heavy rain Night/i);
      assert.match(hud, /MAN/);
      assert.doesNotMatch(await p.locator(".tower").innerText(), /LAP DOWN/);
      await p
        .locator(".tyres")
        .filter({ hasText: /Full wet/i })
        .waitFor();
      await snap("rain");
      await press("Ⅱ");
      await press("Main menu");
      await p.reload();
      await press(/Quick Race/i);
      await check("Circuit", "mc-1929");
      await check("Number of Opponents", 9);
      await check("Starting Tyre Compound", 4);
      await check("Time of Day", 3);
      await check("AI Difficulty", 3);
      await check("Transmission", 1);
      await check("Custom Position", 6);
      assert.equal(
        await p
          .getByRole("button", { name: /Car-to-car collisions/i })
          .getAttribute("aria-pressed"),
        "false",
      );
    }
    assert.deepEqual(errors, []);
    console.log("passed", mobile ? "touch" : "desktop");
    await p.close();
  }
} finally {
  await browser.close();
}
