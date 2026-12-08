/* eslint-disable @typescript-eslint/no-require-imports -- Optional CommonJS browser test runner. */

const assert = require("node:assert/strict");

const { chromium } = require(process.env.VEYRA_PLAYWRIGHT || "playwright-core");

const base = process.env.VEYRA_SMOKE_URL || "http://localhost:3000";

const demo = "E6fapf1EyLvYcDVUH1Fm94kDuxeBduf96VqY6AwwKZkg";

const market = "5rLRmseuxS1Y8KcDBbJR77ogjJhLWin9C7i36xye2Giy";

const preferences = "veyra:preferences:v1",

  key = "veyra:paper:v1";

const sentinel = "veyra:devnet:receipt:test-fixture";

(async () => {

  const ctx = process.env.VEYRA_PAPER_PROFILE

    ? await chromium.launchPersistentContext(process.env.VEYRA_PAPER_PROFILE, {

        channel: "chrome",

      })

    : null;

  const browser = ctx ? null : await chromium.launch({ channel: "chrome" });

  const p = ctx ? await ctx.newPage() : await browser.newPage();

  try {

    p.setDefaultTimeout(18000);

    const forbidden = [];

    p.on("request", (r) => {

      if (

        r.method() === "POST" &&

        /\/api\/trade$|\/api\/ownership$|api\.devnet\.solana\.com/.test(r.url())

      )

        forbidden.push(r.url());

    });

    const state = () =>

      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);

    async function fill(scope = p) {

      await scope

        .getByRole("button", { name: "Sanal işlemi önizle", exact: true })

        .click();

      const dialog = p.getByRole("dialog", { name: "Confirm paper order" });

      await dialog

        .getByRole("button", { name: "Sanal işlemi onayla" })

        .click();

      await p

        .getByRole("status")

        .filter({ hasText: "Sanal işlem kaydedildi" })

        .waitFor();

    }

    if (process.env.VEYRA_TEST_RESTART) {

      async function balances(){

        const response=await p.request.get(base+"/api/trade?"+new URLSearchParams({wallet:demo,market}));

        const data=await response.json();assert.equal(response.status(),200,data.error);

        return [data.sol,data.usdc,data.YES,data.NO];

      }

      const chainBefore=await balances();

      await p.goto(base + "/portfolio");

      await p.getByText("Sanal hesap özeti", { exact: true }).waitFor();

      const a = await state();

      assert.ok(

        a.history.some((r) => r.quote.intent.copy),

        "copy history survived restart",

      );

      await p

        .getByRole("button", { name: "Reset paper account", exact: true })

        .click();

      assert.equal((await state()).history.length, a.history.length);

      await p.getByRole("button", { name: "Confirm paper reset" }).click();

      await p.getByText("Paper account reset.", { exact: true }).waitFor();

      const b = await state();

      assert.equal(b.balance.cash, 1000000000);

      assert.equal(b.history.length, 0);

      assert.equal(

        await p.evaluate((k) => localStorage.getItem(k), sentinel),

        "isolation test value",

      );

      assert.deepEqual(

        JSON.parse(

          await p.evaluate((k) => localStorage.getItem(k), preferences),

        ).following,

        [demo],

      );

      assert.deepEqual(await balances(),chainBefore);

      assert.deepEqual(forbidden, []);

      console.log(

        "Retry after restart: persistent ledger, explicit reset and devnet/prefs isolation passed.",

      );

      return;

    }

    await p.goto(base);

    await p.evaluate(

      ([preferences, sentinel, demo]) => {

        localStorage.setItem(

          preferences,

          JSON.stringify({ mode: "paper", following: [demo] }),

        );

        localStorage.setItem(sentinel, "isolation test value");

      },

      [preferences, sentinel, demo],

    );

    await p.goto(base + "/portfolio");

    await p.getByRole("heading", { name: "Sanal hesap özeti" }).waitFor();

    if ((await state())?.history.length) {

      await p

        .getByRole("button", { name: "Reset paper account", exact: true })

        .click();

      await p.getByRole("button", { name: "Confirm paper reset" }).click();

    }

    await p.locator(".ledger-metrics dd").first().getByText("1000",{exact:true}).waitFor();

    for (const direction of ["LONG", "SHORT"]) {

      await p.goto(base + "/markets?market=" + market);

      await p.getByText("Sanal açılış", { exact: false }).first().waitFor();

      const ticket = p

        .locator("section")

        .filter({ has: p.getByRole("heading", { name: /^Sanal açılış/ }) })

        .filter({ has: p.getByLabel("Teminat (Sanal USDC)") })

        .last();

      await ticket.getByLabel("Yön").selectOption(direction);

      await p.getByLabel("Teminat (Sanal USDC)").fill("20");

      await p.getByLabel("Kaldıraç").selectOption("3");

      await fill(ticket);

      const open = await state();

      assert.equal(open.balance.reserved, 20000000);

      assert.equal(open.positions[0].direction, direction);

      await p.goto(base + "/portfolio");

      await p.getByLabel("Paper portfolio view").selectOption("Cards");

      const card = p.getByRole("article", { name: "Paper position card" });

      await card.focus();

      await p.keyboard.press("ArrowRight");

      await card.getByText("Opened", { exact: false }).waitFor();

      await card.scrollIntoViewIfNeeded();

      const box = await card.boundingBox();

      const x = box.x + box.width - 45,

        y = box.y + 12;

      await p.mouse.move(x, y);

      await p.mouse.down();

      await p.mouse.move(x - 170, y, { steps: 14 });

      await p.mouse.up();

      await p.getByRole("heading", { name: /^Sanal kapanış/ }).waitFor();

      assert.equal((await state()).balance.reserved, 20000000);

      // Closing removes the ticket along with its position, so wait for the local receipt.

      await p

        .getByRole("button", { name: "Sanal işlemi önizle", exact: true })

        .click();

      await p.getByRole("button", { name: "Sanal işlemi onayla" }).click();

      await p.getByText(new RegExp("^close " + direction + " ·")).waitFor();

      const closed = await state();

      assert.equal(closed.balance.reserved, 0);

      assert.equal(closed.positions.length, 0);

      assert.equal(closed.balance.cash, 1000000000 + closed.balance.realized);

    }

    await p.goto(base + "/markets?market=" + market);

    await p.getByLabel("Tutar (Sanal USDC)").fill("1");

    await p

      .getByRole("button", { name: "Sanal işlemi önizle", exact: true })

      .first()

      .click();

    await p.getByRole("button", { name: "Sanal işlemi onayla" }).click();

    await p

      .getByRole("status")

      .filter({ hasText: "Sanal işlem kaydedildi" })

      .waitFor();

    const original = (await state()).positions[0].quantity;

    await p.goto(base + "/portfolio");

    await p.getByRole("button", { name: "Preview close" }).click();

    await p.getByLabel("Outcome tokens to sell").fill("0.1");

    await fill();

    assert.equal((await state()).positions[0].quantity, original - 100000);

    await p.goto(base + "/discover");

    await p.getByRole("button",{name:"Takip",exact:true}).click();

    const discovery = p.getByRole("article", { name: "Discovery card" });

    await discovery.getByText("Piyasa bilgileri", {exact:true}).click();

    await discovery

      .getByRole("link", { name: "Kaynak işlemi aç" })

      .waitFor();

    await discovery.scrollIntoViewIfNeeded();

    const box = await discovery.boundingBox(),

      x = box.x + 45,

      y = box.y + 12;

    await p.mouse.move(x, y);

    await p.mouse.down();

    await p.mouse.move(x + 170, y, { steps: 14 });

    await p.mouse.up();

    await p.getByLabel("Tutar (Sanal USDC)").fill("0.07");

    await fill();

    const filled = await state();

    assert.ok(filled.history.at(-1).quote.intent.copy.sourceId);

    await p.reload();

    assert.deepEqual(await state(), filled);

    await p.goto(base + "/dashboard");

    await p

      .getByRole("heading", { name: "Son işlemler" })

      .waitFor();

    await p.getByText(/Paper copy ·/).waitFor();

    await p.goto(base + "/portfolio");

    await p.getByLabel("Portföy türü").selectOption("devnet");

    await p.getByRole("heading", { name: "Devnet hareketleri" }).waitFor();

    await p.getByLabel("Portföy türü").selectOption("paper");

    assert.deepEqual(await state(), filled);

    assert.deepEqual(forbidden, []);

    console.log(

      "Wallet-free LONG, SHORT, partial prediction sale, swipe copy, Portfolio, Dashboard, mode isolation and reload passed.",

    );

  } finally {

    await (ctx ? ctx.close() : browser.close());

  }

})().catch((e) => {

  console.error(e.message);

  process.exitCode = 1;

});

