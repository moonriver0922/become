// Run against the disposable local test instance with its test invite enabled.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const path = require("node:path"),
  os = require("node:os");
const base = new URL(process.env.CONTINUITY_QA_URL || "http://127.0.0.1:34724");
if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname))
  throw Error("This synthetic browser test requires a local QA instance.");
const output = process.env.CONTINUITY_EVIDENCE_DIR || os.tmpdir();
const assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
    args: ["--disable-background-networking", "--no-first-run"],
  });
  const context = await browser.newContext({
    viewport: { width: 1200, height: 900 },
  });
  const page = await context.newPage(),
    errors = [],
    calls = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("request", (r) => {
    if (r.url().endsWith("/api/action")) calls.push(r.postDataJSON()?.action);
  });
  const b = (name) => page.getByRole("button", { name, exact: true });
  page.setDefaultTimeout(18000);
  const data = {};
  const navigate = async (name) =>
    await page
      .locator("header nav")
      .getByRole("button", { name, exact: true })
      .click();
  const original = "如何从净利润调节为经营活动现金流？",
    quote = "客户按时付款也要核对已付货款，库存先占用现金。";
  async function close() {
    await b("完成本轮，看看我的结论").click();
    await b("继续深入").waitFor();
    assert.equal(await b("继续深入").count(), 1);
  }
  async function ask(question) {
    await b("继续深入").click();
    await page.locator("input[id^=followup-]").fill(question);
    await b("带着这个问题继续").click();
    const choice = page.getByText("你想先弄清哪一面？");
    await Promise.race([
      page.locator(".chain-practice").waitFor(),
      choice.waitFor(),
    ]);
    if (await choice.isVisible())
      await choice.locator("..").getByRole("button").first().click();
    await page.locator(".chain-practice").waitFor();
  }
  async function bankRun(index) {
    await navigate("探索");
    await page
      .locator("summary")
      .filter({ hasText: "沿一条金融基础路径开始" })
      .click();
    await b("贷款与存款").click();
    await page.locator(".chain-practice").waitFor();
    assert.equal(await b("继续深入").count(), 0);
    await page.locator("fieldset button").nth(index).click();
    await page
      .locator(".chain-practice textarea")
      .fill(
        index
          ? "我觉得放贷就是把准备金交给店主"
          : "店主的存款资产和贷款负债等额增加。",
      );
    if (index === 0) {
      const active = page.url();
      await b("保存进度，先到这里").click();
      await page.locator("#interest").waitFor();
      await page.goto(active);
      await page.locator(".chain-practice textarea").waitFor();
      assert.equal(
        await page.locator(".chain-practice textarea").inputValue(),
        "店主的存款资产和贷款负债等额增加。",
      );
      data.resumedDraft = true;
    }
    await b("核对改变后的账本").click();
    await close();
    await ask("如果转给另一个银行的商户，付款行与收款行各变哪两项？");
    return [
      await page.locator(".chain-practice h2").innerText(),
      await page.locator(".chain-practice legend").innerText(),
      page.url(),
    ];
  }
  try {
    await context.request.post(new URL("/api/unlock", base).href, {
      data: { code: process.env.BECOME_INVITE_CODE },
    });
    await page.goto(base.href);
    await page
      .locator("#interest")
      .fill("https://www.zhihu.com/question/1905940826376372372");
    await b("开始").click();
    await b("营运资本 · 应收、存货与经营现金流").click();
    await page.locator(".capital-lab").waitFor();
    const source = page.url();
    data.source = source.split("#")[1];
    assert.equal(await b("继续深入").count(), 0);
    await page.getByLabel("你预计有多少万元？").fill("10");
    await b("核对我的预测").click();
    await page.getByRole("slider", { name: "存货变动" }).press("ArrowRight");
    await page.locator(".capital-lab textarea").fill(quote);
    await b("保存这一版判断").click();
    await close();
    await page.screenshot({ path: path.join(output, "become009-close.png") });
    await ask("同一批库存改为供应商赊购，经营现金如何改变？");
    data.child = [
      await page.locator(".chain-practice h2").innerText(),
      await page.locator(".chain-practice legend").innerText(),
    ];
    assert.ok(
      (await page.locator(".question-origin").innerText()).includes(quote),
    );
    await page.locator(".chain-practice fieldset button").first().click();
    await page
      .locator(".chain-practice textarea")
      .fill("应付增加抵消库存增加，后付款时现金才出去。");
    await b("核对改变后的账本").click();
    await close();
    await b("再做一道").click();
    await page.locator(".scaffolded-form").waitFor();
    assert.equal(await b("继续深入").count(), 0);
    data.independent = true;
    await navigate("成长");
    const node = b("营运资本");
    await node.click();
    let panel = page.getByRole("complementary", { name: "节点学习记录" });
    await panel.waitFor();
    assert.ok((await panel.locator("button.lesson-record").count()) >= 2);
    const clicks = calls.length;
    await panel.getByRole("button", { name: new RegExp(original) }).click();
    await page.locator(".frozen-lesson").waitFor();
    assert.equal(
      new URLSearchParams(page.url().split("#")[1]).get("lesson"),
      new URLSearchParams(source.split("#")[1]).get("active"),
    );
    assert.ok(
      (await page.locator(".frozen-lesson").innerText()).includes(quote),
    );
    await page.reload();
    await page.locator(".frozen-lesson").waitFor();
    await page.goBack();
    await panel.waitFor();
    assert.ok((await panel.innerText()).includes(original));
    assert.deepEqual(calls.slice(clicks), []);
    data.archivePostCalls = 0;
    await page.screenshot({ path: path.join(output, "become009-graph.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
    await panel.getByRole("button", { name: new RegExp(original) }).click();
    await page.locator(".frozen-lesson").waitFor();
    await b("← 返回知识图谱").click();
    await panel.waitFor();
    await page.screenshot({ path: path.join(output, "become009-mobile.png") });
    await panel.press("Escape");
    assert.equal(await panel.count(), 0);
    data.mobileWidth = 390;
    await page.setViewportSize({ width: 1200, height: 900 });
    data.bank = [await bankRun(0), await bankRun(1)];
    assert.notEqual(data.bank[0][0], data.bank[1][0]);
    assert.notEqual(data.bank[0][1], data.bank[1][1]);
    const guest = await browser.newContext();
    await guest.request.post(new URL("/api/unlock", base).href, {
      data: { code: process.env.BECOME_INVITE_CODE },
    });
    const stranger = await guest.newPage();
    await stranger.goto(
      base.href +
        "#lesson=" +
        new URLSearchParams(source.split("#")[1]).get("active"),
    );
    await stranger.getByText("这堂课的记录已不可用").waitFor();
    assert.ok(!(await stranger.locator("main").innerText()).includes(quote));
    await guest.close();
    data.separateGuest = true;
    const originalId = new URLSearchParams(source.split("#")[1]).get("active");
    const deleted = await context.request.post(
      new URL("/api/action", base).href,
      {
        data: {
          action: "delete",
          id: originalId,
          operationId: require("node:crypto").randomUUID(),
          input: {},
        },
      },
    );
    assert.ok(deleted.ok());
    await page.goto(
      base.href + "#lesson=" + originalId + "&from=working-capital",
    );
    await page.reload();
    await page.getByText("这堂课的记录已不可用").waitFor();
    await b("返回知识图谱").click();
    await page.getByRole("complementary", { name: "节点学习记录" }).waitFor();
    data.deletedRecordRecovery = true;
    assert.deepEqual(errors, []);
    data.browserErrors = errors;
    console.log(JSON.stringify(data, null, 2));
  } catch (e) {
    console.error(e.message);
    console.error("URL", page.url());
    console.error((await page.locator("body").innerText()).slice(-1000));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
