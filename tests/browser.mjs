import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("tests/results", { recursive: true });
const server = await preview({
  root: "apps/client",
  preview: { host: "127.0.0.1" },
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 844, height: 390 }
        : { width: 1280, height: 720 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 800));
    });
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.goto(server.resolvedUrls.local[0] + (mobile ? "?webgl" : ""));
    await page.getByText(/Start time trial/).waitFor();
    if (mobile)
      assert.equal(await page.locator("small").innerText(), "WebGL 2");
    console.log("backend", await page.locator("small").innerText());
    await page.waitForTimeout(2200);
    const snap = (name) =>
      page.screenshot({ path: "tests/results/" + name + ".jpg" });
    await snap("menu" + mobile);
    if (!mobile) {
      await click("Crew drill");
      await page.getByText("Torque check").waitFor();
      await snap("service");
      await page.getByText("Clear", { exact: true }).waitFor();
      await click("Back");
    }
    if (mobile) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      await snap("portrait");
      await page.setViewportSize({ width: 844, height: 390 });
    }
    await click("Settings");
    if (mobile) {
      for (let i = 0; i < 7; i++) await click(/Graphics/);
      await page.getByRole('button',{name:/Graphics.*Automatic/}).waitFor();
    }
    await click("Back");
    await click(/Start time trial/);
    await page.waitForTimeout(1200);
    await snap("drive" + mobile);
    if (mobile) {
      const session = await page.context().newCDPSession(page);
      const b = await page.getByText("GAS", { exact: true }).boundingBox();
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ id:1,x: b.x + 20, y: b.y + 20 },{id:2,...await page.getByText('<',{exact:true}).evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x+15,y:r.y+15}})}],
      });
      await page.waitForFunction(
        () => Number(document.querySelector(".speed b").innerText) > 10,
      );
      await page.waitForFunction(()=>Number(document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx'))<-.35)
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await page.getByLabel("Camera").tap();
    } else {
      await page.keyboard.down("w");
      await page.waitForFunction(
        () => Number(document.querySelector(".speed b").innerText) > 30,
      );
      await page.keyboard.up("w");
      await page.keyboard.press("c");
    }
    await page.getByText("CHASE").waitFor();
    await page.waitForTimeout(500);
    await snap("cockpit" + mobile);
    await click("Ⅱ");
    await click("Restart");
    assert.equal(await page.locator(".speed b").textContent(), "0");
    {
      for (const mode of ["sunset", "rain", "night"]) {
        await click("Ⅱ");
        await click("Settings");
        await click(/Conditions/);
        await click("Back");
        await click("Restart");
        if (mode === "sunset") await page.keyboard.press("c");
        await page.keyboard.down("w");
        await page.waitForTimeout(2300);
        await snap(mode + (mobile ? "-touch" : ""));
        await page.keyboard.up("w");
      }
    }
    assert.equal(errors.length, 0);
    await page.close();
    console.log("passed", mobile ? "touch" : "keyboard");
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
