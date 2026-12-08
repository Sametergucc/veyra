// Optional Chrome rehearsal. Uses a public address for simulation only.
/* eslint-disable @typescript-eslint/no-require-imports -- Optional CommonJS browser test runner. */
const { chromium } = require(process.env.VEYRA_PLAYWRIGHT || "playwright-core");
const assert = require("node:assert/strict");
const base = process.env.VEYRA_SMOKE_URL || "http://localhost:3000";
const trader = "E6fapf1EyLvYcDVUH1Fm94kDuxeBduf96VqY6AwwKZkg";
const follower = "EjfFUTSG9RZJqdm6Q7zJTvy3sVBEUhbrTY89FzDFDvAm";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(25000);
    await page.goto(base);
    await page.evaluate(
      ([a, b]) => {
        localStorage.setItem(
          "veyra:preferences:v1",
          JSON.stringify({ mode: "devnet", following: [a] }),
        );
        localStorage.setItem("veyra:burner-address", b);
      },
      [trader, follower],
    );
    await page.goto(base + "/discover");
    await page.getByRole("button",{name:"Following",exact:true}).click();
    const card = page.getByRole("article", { name: "Discovery card" });
    await card.getByText("Source and analysis",{exact:true}).click();
    await card.getByText("You follow this wallet.", { exact: false }).waitFor();
    await card
      .getByRole("button", { name: "Market intelligence", exact: true })
      .click();
    await card.getByText("Analyzed", { exact: false }).waitFor();
    await card.getByText("opposing", { exact: true }).waitFor();
    await card.getByRole("button", { name: "Close analysis" }).click();
    await card.getByText("Source and analysis",{exact:true}).click();
    await card.scrollIntoViewIfNeeded();
    const b = await card.boundingBox();
    await page.mouse.move(b.x + 40, b.y + 10);
    await page.mouse.down();
    await page.mouse.move(b.x + 210, b.y + 12, { steps: 14 });
    await page.mouse.up();
    await page.getByLabel("Your independent input (mUSDC)").fill("0.07");
    const response = page.waitForResponse(
      (r) => r.request().method() === "POST" && r.url().endsWith("/api/trade"),
    );
    await page.getByRole("button", { name: "Preview and simulate" }).click();
    const quote = await (await response).json();
    assert.ok(quote.wire, quote.error);
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Explain CopyGuard" }).click();
    await dialog.getByText("Analyzed", { exact: false }).waitFor();
    await dialog.getByText("Copy limits and feed preferences").click();
    await dialog.getByLabel("Maximum entry disadvantage (%)").fill("0");
    const confirm = dialog.getByRole("button", {
      name: "Confirm copy transaction",
    });
    await dialog.getByLabel("Maximum copy amount (mUSDC)").fill("0.01");
    assert.equal(await confirm.isDisabled(), true);
    await dialog.getByRole("button", { name: "Restore defaults" }).click();
    assert.equal(await confirm.isEnabled(), true);
    await page.getByRole("button",{name:"Back to cards"}).click();
    await card.getByText("Source and analysis",{exact:true}).click();
    await card.getByRole("link", { name: "Ask Veyra" }).click();
    await page
      .getByRole("button", { name: "Missing information" })
      .click();
    await page
      .getByText("External news unavailable.", { exact: false })
      .first()
      .waitFor();
    console.log(
      "Market evidence, swipe, unsigned simulation, live risk preference changes, explicit confirmation gate and contextual research passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
