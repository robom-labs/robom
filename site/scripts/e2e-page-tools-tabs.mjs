// 러닝 도구 43칸(⑱-9 · ⑱-15)을 실제 정적 결과(dist/static)에서 연다.
// 1) /tools/ 11폭(320~1440): 탭 3개 · 칸 폰 2열 · 600~767 3열 · 768~1023 4열 · 1024~1439 5열 · 1440~ 6열 · 넘침 0 · 칸 글자 잘림 0 · 탭 이름 가운데(1px) · axe 0
// 2) 탭: 내 값 없으면 입문 · ?tab= 로 열림 · 누르면 주소에 남음 · 내 값의 빠른 기록이면 입문이 아님
// 3) 새 도구 쪽마다(390 · 1440): 200 · 제목 · 넣는 칸 3개 이하 · 처음 오류 0 · 넘침 0 · axe 0
// 4) 틀린 입력 → 오류 한 줄 · 새로고침 뒤 값 유지 · 몸 값은 주소에 없음 · 걷뛰 타이머 진짜로 감 · 두드려 재기
// 먼저 `npm run build && node scripts/prerender-static.mjs`. BROWSER=webkit 로 웹킷. E2E_TOOLS_TABS_PORT 로 포트.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { engineToolRoutes, movedToolRoutes } from "./site-routes.mjs";

const isWebkit = process.env.BROWSER === "webkit";
const engine = isWebkit ? webkit : chromium;
const port = Number(process.env.E2E_TOOLS_TABS_PORT ?? 4198);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const WIDTHS = [[320, 640], [360, 780], [390, 844], [430, 932], [768, 1024], [800, 1280], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 1000]];

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await engine.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];
const counts = { pages: 0, inputsOk: 0, errorLine: 0, reload: 0 };

async function contextFor({ width = 390, height = 844, me } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
  if (me) await context.addInitScript((value) => { try { localStorage.setItem("robom:me:v1", value); } catch { /* 없음 */ } }, JSON.stringify(me));
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/Failed to load resource|net::ERR_FAILED|ERR_BLOCKED|Load failed/i.test(text)) return;
    errors.push(`${page.url()}: ${text}`);
  });
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  return { context, page };
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200, `${path} 200`);
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const el = document.querySelector(".tl-tool button, .tt-tab"); return Boolean(el) && Object.keys(el).some((key) => key.startsWith("__react")); });
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
  await page.waitForTimeout(200);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
const selectedTab = (page) => page.locator('.tt-tab[aria-selected="true"]').getAttribute("id");
const result = (page) => page.locator(".tl-result").first().innerText();
async function fill(page, label, value) { await page.getByLabel(label, { exact: true }).first().fill(value); }
async function radio(page, group, name) { await page.getByRole("radiogroup", { name: group }).getByRole("radio", { name, exact: true }).click(); }
/** 오류 한 줄: 빨간 줄이 하나 이상 보이고 각각 한 줄. */
async function oneErrorLine(page, name) {
  const line = page.locator('.tl-msg[role="alert"]').first();
  await line.waitFor({ state: "visible" }).catch(async () => assert.fail(`${name}: 오류 줄 없음 :: ${(await page.locator("main").innerText()).replace(/\s+/g, " ").slice(0, 300)}`));
  const box = await line.evaluate((el) => ({ text: el.innerText, lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight || "20")) }));
  assert.ok(box.text.trim().length > 0 && !box.text.includes("\n"), `${name} 오류 한 줄: ${box.text}`);
  counts.errorLine += 1;
}

try {
  // 1) 모음 쪽 11폭
  for (const [width, height] of WIDTHS) {
    const { context, page } = await contextFor({ width, height });
    await open(page, "/tools/");
    assert.equal(await page.locator(".tt-tab").count(), 3, `${width} 탭 3개`);
    assert.equal(await selectedTab(page), "tt-tab-intro", `${width} 내 값 없으면 입문`);
    const cols = await page.locator("#tt-panel-intro .tt-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    assert.equal(cols, width < 600 ? 2 : width < 768 ? 3 : width < 1024 ? 4 : width < 1440 ? 5 : 6, `${width} 칸 열 수`);
    assert.equal(await noOverflow(page), true, `/tools/ ${width} 넘침`);
    const clipped = await page.evaluate(() => [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) .tt-tile *, .tt-tab *')].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== "visible").map((el) => el.textContent));
    assert.deepEqual(clipped, [], `${width} 칸 글자 잘림`);
    const tiles = await page.evaluate(() => [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) .tt-tile')].map((el) => el.getBoundingClientRect()).map((r) => [r.left, r.top, r.right, r.bottom]));
    for (let i = 0; i < tiles.length; i += 1) for (let j = i + 1; j < tiles.length; j += 1) {
      const [a, b] = [tiles[i], tiles[j]];
      assert.ok(a[2] <= b[0] + 0.5 || b[2] <= a[0] + 0.5 || a[3] <= b[1] + 0.5 || b[3] <= a[1] + 0.5, `${width} 칸 겹침 ${i}·${j}`);
    }
    const centered = await page.locator(".tt-tab").evaluateAll((tabs) => tabs.map((tab) => { const t = tab.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(tab); const r = range.getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - (t.left + t.right) / 2) <= 1 && Math.abs((r.top + r.bottom) / 2 - (t.top + t.bottom) / 2) <= 1; }));
    assert.deepEqual(centered, [true, true, true], `${width} 탭 글자 가운데`);
    if (width === 1440) assert.ok((await page.locator(".tt").evaluate((el) => el.getBoundingClientRect().width)) <= 1080.5, "PC 본문 1,080px 안");
    if (width === 390 || width === 1440) await axe(page, `/tools/ ${width}`);
    await context.close();
  }

  // 2) 탭 · 주소 · 내 수준
  {
    const { context, page } = await contextFor();
    await open(page, "/tools/");
    await page.locator("#tt-tab-common").click();
    await page.waitForFunction(() => location.search.includes("tab=common"));
    assert.equal(await page.locator("#tt-panel-common").isVisible(), true);
    assert.equal(await page.locator("#tt-panel-intro").isVisible(), false);
    assert.ok(await page.locator('#tt-panel-intro a[href="/tools/treadmill/"]').count(), "러닝머신 속도는 입문에도");
    await open(page, "/tools/?tab=pro");
    assert.equal(await selectedTab(page), "tt-tab-pro", "?tab=pro 로 열림");
    await context.close();
    const fast = await contextFor({ me: { race: { km: 10, sec: 2100 } } });
    await open(fast.page, "/tools/");
    assert.notEqual(await selectedTab(fast.page), "tt-tab-intro", "10K 35:00 기록이면 입문 탭이 아님");
    await fast.context.close();
  }

  // 2-1) ⑥-4 주소: /tools/vdot/ · /tools/convert/ · /tools/calorie/ 가 정식 쪽, 옛 주소는 canonical 새 주소 · noindex
  {
    const { context, page } = await contextFor();
    const moved = { "/tools/training-pace/": "/tools/vdot/", "/tools/track/": "/tools/convert/", "/tools/calories/": "/tools/calorie/" };
    assert.deepEqual(movedToolRoutes, Object.keys(moved));
    for (const [from, to] of Object.entries(moved)) {
      const fresh = await (await context.request.get(`${baseUrl}${to}`)).text();
      assert.match(fresh, new RegExp(`<link rel="canonical" href="https://robom.kr${to}"`), `${to} canonical`);
      assert.doesNotMatch(fresh, /<meta name="robots" content="noindex/, `${to} 검색에 보임`);
      const old = await context.request.get(`${baseUrl}${from}`);
      assert.equal(old.status(), 200, `${from} 열림`);
      const body = await old.text();
      assert.match(body, new RegExp(`<link rel="canonical" href="https://robom.kr${to}"`), `${from} → ${to} canonical`);
      assert.match(body, /<meta name="robots" content="noindex, follow"/, `${from} noindex`);
      assert.ok(body.includes("location.replace(") && body.includes(JSON.stringify(to)), `${from} 쪽 글 안 넘김 스크립트(하이드레이션 없이)`);
      // 열리자마자 새 주소로 저절로 넘어감(값 그대로, location.replace 라 뒤로 가기에 옛 주소가 안 남음)
      await Promise.all([page.waitForURL(`**${to}?d=10k&t=50:00`), page.goto(`${baseUrl}${from}?d=10k&t=50:00`, { waitUntil: "commit" })]);
      await page.waitForLoadState("domcontentloaded");
      assert.equal(await page.locator("h1").count(), 1, `${to} 제목`);
      assert.match(body, new RegExp(`<a[^>]+href="${to}"`), `${from} 스크립트 없이도 새 주소 링크`);
      assert.ok(page.url().endsWith(`${to}?d=10k&t=50:00`), `${from} → ${to} ?값 그대로`);
    }
    await open(page, "/tools/");
    for (const to of Object.values(moved)) assert.ok(await page.locator(`.tt-tile[href="${to}"]`).count(), `칸이 ${to} 로`);
    await context.close();
  }

  // 3) 새 도구 쪽마다
  for (const [width, height] of [[390, 844], [1440, 1000]]) {
    const { context, page } = await contextFor({ width, height });
    for (const path of engineToolRoutes) {
      await open(page, path);
      assert.ok((await page.locator("h1").innerText()).trim().length > 1, `${path} 제목`);
      const inputs = await page.locator(".tl-in .tl-field").count();
      assert.ok(inputs >= 1 && inputs <= 3, `${path} 넣는 칸 ${inputs}`);
      assert.equal(await page.locator('.tl-msg[role="alert"]').count(), 0, `${path} 처음 오류 없음`);
      assert.equal(await noOverflow(page), true, `${path} ${width} 넘침`);
      await axe(page, `${path} ${width}`);
      if (width === 390) { counts.pages += 1; counts.inputsOk += 1; }
    }
    await context.close();
  }

  // 4) 틀린 입력 → 오류 한 줄
  {
    const { context, page } = await contextFor();
    const bad = [
      ["/tools/easy-pace/", "그때 속도", "40"],
      ["/tools/walk-tap/", "걷기 케이던스", "90"],
      ["/tools/my-5k/", "1km 시간", "1"],
      ["/tools/walk-vs-run/", "시간", "1"],
      ["/tools/walk-vs-run/", "몸무게", "5"],
      ["/tools/steps-km/", "걸음 수", "10"],
      ["/tools/steps-km/", "키", "300"],
      ["/tools/shoes/", "한 주에", "0"],
      ["/tools/water/", "기온", "60"],
      ["/tools/load/", "이번 주", "999"],
      ["/tools/carb-load/", "몸무게", "5"],
      ["/tools/trail/", "거리", "0"],
      ["/tools/vo2max/", "12분 동안", "100"],
      ["/tools/gap/", "경사", "50"],
      ["/tools/cutoff/", "거리", "0"],
      ["/tools/taper/", "가장 많이 달린 주", "1"],
      ["/tools/cadence/", "박자", "120"],
    ];
    for (const [path, label, value] of bad) {
      await open(page, path);
      await fill(page, label, value);
      await oneErrorLine(page, `${path} ${label}`);
    }
    await open(page, "/tools/laps/");
    await radio(page, "목표", "20분");
    await fill(page, "1km 시간", "1");
    await oneErrorLine(page, "몇 바퀴 1km 시간");
    await open(page, "/tools/week-days/");
    await radio(page, "주 몇 번", "4번");
    for (const day of ["월", "수", "금"]) await page.getByRole("group", { name: "안 되는 요일" }).getByRole("button", { name: day, exact: true }).click();
    await oneErrorLine(page, "요일 4번 · 월수금 막힘");
    await context.close();
  }

  // 5) 새로고침 뒤 값 유지 · 몸 값은 주소에 없음 · 공유 주소로 같은 결과
  {
    const { context, page } = await contextFor();
    const keep = async (path, act, check, name) => {
      await open(page, path);
      await act();
      await page.waitForTimeout(250);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForTimeout(500);
      await check();
      counts.reload += 1;
      return name;
    };
    await keep("/tools/walk-run/", () => radio(page, "전체 시간", "30분"), async () => assert.equal(await page.getByRole("radio", { name: "30분", exact: true }).getAttribute("aria-checked"), "true"), "걷뛰");
    assert.match(page.url(), /min=30/, "걷뛰 주소에 30분");
    await keep("/tools/steps-km/", async () => { await fill(page, "걸음 수", "8000"); await fill(page, "키", "180"); }, async () => {
      assert.equal(await page.getByLabel("걸음 수", { exact: true }).inputValue(), "8000");
      assert.equal(await page.getByLabel("키", { exact: true }).inputValue(), "180", "키는 기기에 기억");
      assert.match(await result(page), /5\.9/, "8000걸음 · 180cm → 5.9km");
    }, "걸음");
    assert.doesNotMatch(page.url(), /cm=/, "키는 주소에 없음");
    await keep("/tools/walk-vs-run/", () => fill(page, "몸무게", "70"), async () => assert.equal(await page.getByLabel("몸무게", { exact: true }).inputValue(), "70"), "몸무게");
    assert.doesNotMatch(page.url(), /kg=/, "몸무게는 주소에 없음");
    await keep("/tools/week-days/", () => radio(page, "주 몇 번", "2번"), async () => assert.equal(await page.getByRole("radio", { name: "2번", exact: true }).getAttribute("aria-checked"), "true"), "요일");
    await keep("/tools/laps/", () => radio(page, "레인", "3"), async () => assert.match(await result(page), /3레인/), "바퀴");
    await keep("/tools/to-30min/", () => radio(page, "지금 쉬지 않고", "아직"), async () => assert.match(await result(page), /12\s*주/), "30분");
    await keep("/tools/shoe-pick/", () => radio(page, "어디서", "산길"), async () => assert.match(await result(page), /트레일화/), "신발");
    await keep("/tools/carb-load/", () => fill(page, "몸무게", "70"), async () => assert.match(await result(page), /560~700/), "카보");
    assert.doesNotMatch(page.url(), /kg=/, "카보 몸무게는 주소에 없음");
    await keep("/tools/sweat/", async () => { await fill(page, "전 몸무게", "60"); await fill(page, "뒤 몸무게", "59.2"); }, async () => assert.match(await result(page), /1\.30/), "땀");
    assert.doesNotMatch(page.url(), /pre=|post=/, "땀 몸무게는 주소에 없음");
    await keep("/tools/shoes/", () => fill(page, "지금까지", "650"), async () => assert.match(await result(page), /곧 교체/), "신발");
    await keep("/tools/after-meal/", () => radio(page, "얼마나", "간식"), async () => assert.match(await result(page), /13:00~13:30/), "밥");
    await context.close();
    // 받은 주소로 열기(기억 없음)
    const fresh = await contextFor({ width: 1440, height: 1000 });
    await open(fresh.page, "/tools/my-5k/?m=pace&p=6");
    assert.match(await result(fresh.page), /30:00/, "1km 6분 → 5K 30:00");
    await open(fresh.page, "/tools/laps/?g=2km&lane=1");
    assert.match(await result(fresh.page), /5\s*바퀴/, "1레인 2km = 5바퀴");
    await open(fresh.page, "/tools/trail/?km=20&up=1500");
    assert.match(await result(fresh.page), /35/, "20km + 1500m = 35km");
    await open(fresh.page, "/tools/cheer/?at=09:00&km=10&t=3600");
    assert.match(await result(fresh.page), /09:30[\s\S]*10:00/, "응원 5km 09:30 · 결승 10:00");
    await fresh.context.close();
  }

  // 6) 걷뛰 타이머가 진짜로 감 · 두드려 재기
  {
    const { context, page } = await contextFor();
    await open(page, "/tools/walk-run/?min=10&r=r30w120");
    await page.getByRole("button", { name: "시작", exact: true }).click();
    await page.waitForTimeout(2300);
    assert.match(await page.locator(".te-timer-l").innerText(), /달리기/);
    const left = await page.locator(".te-timer-n").innerText();
    assert.ok(["0:28", "0:27", "0:29"].includes(left), `남은 초 ${left}`);
    await page.getByRole("button", { name: "멈춤", exact: true }).click();
    const stopped = await page.locator(".te-timer-n").innerText();
    await page.waitForTimeout(1300);
    assert.equal(await page.locator(".te-timer-n").innerText(), stopped, "멈추면 그대로");
    assert.match(await page.locator(".te-timer-s").innerText(), /1 \/ 4/, "몇 번째");
    await open(page, "/tools/walk-tap/");
    for (let i = 0; i < 8; i += 1) { await page.getByRole("button", { name: "발 디딜 때 두드리기" }).click(); await page.waitForTimeout(500); }
    const spm = Number((await result(page)).match(/(\d{2,3})/)?.[1]);
    assert.ok(spm >= 100 && spm <= 125, `두드려 잰 걸음 ${spm}`);
    await context.close();
  }

  assert.deepEqual(errors, [], "console errors");
  console.log(`tools tabs e2e(${isWebkit ? "webkit" : "chromium"}): /tools/ ${WIDTHS.length}폭 · 새 도구 ${counts.pages}쪽(넣는 칸 3개 이하 ${counts.inputsOk}) · 오류 한 줄 ${counts.errorLine} · 새로고침 유지 ${counts.reload} — 통과`);
} finally {
  await browser.close();
  server?.close();
}
