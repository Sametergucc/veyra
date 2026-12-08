/* eslint-disable @typescript-eslint/no-require-imports -- Optional Chrome rehearsal. */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.VEYRA_PLAYWRIGHT || "playwright-core");
const base = process.env.VEYRA_SMOKE_URL || "http://localhost:3000";

async function rehearse(browser, mobile) {
  const context = await browser.newContext({ viewport: { width: mobile ? 390 : 1440, height: 900 }, hasTouch: mobile, isMobile: mobile });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  try {
    await page.goto(base);
    await page.getByRole("button", { name: "Demo", exact: true }).click();
    await page.waitForURL("**/discover");
    await page.getByRole("button", { name: "Traders", exact: true }).click();
    const card = page.locator(".swipe-deck-card:visible");
    await card.getByText("Buy", { exact: false }).first().waitFor();
    await page.locator(".upcoming-card").waitFor({state:"attached"});
    await card.scrollIntoViewIfNeeded();
    if (mobile) {
      const session = await context.newCDPSession(page);
      const box = await card.boundingBox();
      const x = box.x + box.width * .3, y = box.y + 50;
      for (let step = 0; step <= 12; step++) {
        await session.send("Input.dispatchTouchEvent", { type: step ? "touchMove" : "touchStart", touchPoints: [{x:x+step*12,y}] });
        await page.waitForTimeout(18);
      }
      await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    } else {
      await card.focus();
      await page.keyboard.press("ArrowRight");
    }
    await page.getByLabel("Amount (virtual USDC)").fill("0.07");
    await page.getByRole("button",{name:"Preview paper trade"}).press("Enter");
    const dialog = page.getByRole("dialog",{name:"Confirm paper order"});
    await dialog.getByText(/CopyGuard/).waitFor();
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("veyra:paper:v1")));
    assert.equal((await state())?.history.length || 0,0);
    await dialog.getByRole("button",{name:"Confirm paper trade"}).press("Enter");
    await page.getByRole("link",{name:/View position and receipt/}).click();
    const account = await state(), receipt = account.history.at(-1);
    assert.equal(account.balance.cash,1000000000-70000);
    assert.equal(account.positions.length,1);
    assert.ok(receipt.quote.intent.copy.sourceId);
    await page.getByText(receipt.id,{exact:false}).first().waitFor();
    await page.reload();
    assert.deepEqual(await state(),account);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log(mobile?"Touch":"Keyboard","copy, explicit confirmation, portfolio and reload passed",receipt.id);
  } catch (error) {
    console.error((await page.locator("main").innerText()).slice(-2200));
    throw error;
  } finally {await context.close();}
}

(async()=>{const browser=await chromium.launch({channel:"chrome"});try{await rehearse(browser,true);await rehearse(browser,false);}finally{await browser.close();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
