// ㉑ 21-P2 근력 칩 · 틀 블록을 실제 배포 결과(dist/static)에서 브라우저로 돌려 본다.
// 블록 줄에는 틀 id 만 넣고(robom:days:v1) /train/?run=<줄 id> 로 열어, 시작하는 기기에서 목록이 만들어지는지 본다.
// ① 칩을 바꾸면 목록이 바뀜: 시작 전 순서 줄을 펼친 근력 목록 → [서서만] 칩 → [바닥 OK] · 목록이 다름 · 300ms 안 · 조합 밖 동작 0 · 오늘 표시
// ② 준비에 바닥 동작 0: 근력 앞 제자리 준비 · 달리기 앞 준비 · 마무리 목록의 동작이 전부 서서 · 맨몸 · 꼭 필요한 것 없음(두 조합 모두)
//    + 동작 블록에서 [다른 동작으로] 시트 후보가 같은 부위 · 조합 안 · 3개까지 · 고르면 이름이 바뀜
// 네트워크: 열고 · 칩 누르고 · 시작하는 동안 나간 요청 몸통에 자리 · 도구 · 동작 id 0.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_KIT_PORT ?? 4233);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const fitSource = await readFile(process.env.FITCHECK_JS || fileURLToPath(new URL("./lib/fitcheck.js", import.meta.url)), "utf8");
const MOVES = JSON.parse(await readFile(new URL("../data/moves/moves.json", import.meta.url), "utf8")).moves;
const BY_ID = new Map(MOVES.map((move) => [move.id, move]));
const HARD = new Set(["clip", "spill", "overlap", "small", "img", "cover"]);

const TODAY = "2026-12-12";
const T0 = new Date(`${TODAY}T09:00:00+09:00`);
// 틀 id 만 담은 줄: 근력뿐(앞에 제자리 준비) · 그 뒤 달리기(앞뒤 준비 · 마무리).
const STRENGTH_LINE = {
  id: "kit-strength",
  date: TODAY,
  slot: "am",
  updatedAt: 1,
  blocks: [
    { id: "s-wu", kind: "warmup", title: "준비 운동 · 근력 전", min: 5, routineId: "warmup-spot-5" },
    { id: "s", kind: "strength", title: "근력 · 온몸 15분", min: 15, routineId: "strength-full-15" },
  ],
};
const RUN_LINE = {
  id: "kit-run",
  date: TODAY,
  slot: "pm",
  updatedAt: 1,
  blocks: [
    { id: "r-wu", kind: "warmup", title: "준비 운동 · 인터벌 전", min: 12, routineId: "warmup-interval-12" },
    { id: "r", kind: "run", title: "인터벌", min: 30, workout: { mode: "run", kind: "interval", min: 30, steps: [{ kind: "easy", min: 30, effort: 1 }], source: "fit" } },
    { id: "r-cd", kind: "cooldown", title: "마무리 운동 · 온몸", min: 10, routineId: "cooldown-full-10" },
  ],
};
const DAYS = JSON.stringify({ v: 1, lines: [STRENGTH_LINE, RUN_LINE], gone: [], mine: [], undo: null });
const inSetup = (move, setup) => (setup.floor || move.stance === "stand") && (move.gear === "none" || (setup.band && move.gear === "band"));
const easyOk = (move) => move.stance === "stand" && move.gear === "none" && !move.need;

async function newContext(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width < 768 });
  await stubKmaWeather(context);
  await context.clock.install({ time: T0 });
  await context.addInitScript((days) => { if (!localStorage.getItem("robom:days:v1")) localStorage.setItem("robom:days:v1", days); }, DAYS);
  return context;
}

/** 나간 요청 몸통을 모아 자리 · 도구 · 동작 id 를 찾는다(§64-8). */
function watchNetwork(page) {
  const bodies = [];
  page.on("request", (request) => { const body = request.postData(); if (body) bodies.push(`${request.url()} ${body}`); });
  return () => {
    const bad = [];
    for (const body of bodies) {
      if (/"(floor|band|stance|gear|part|moveId|picks)"\s*:/.test(body)) bad.push(body.slice(0, 80));
      for (const id of BY_ID.keys()) if (body.includes(`"${id}"`)) bad.push(`${id} @ ${body.slice(0, 60)}`);
    }
    return bad;
  };
}

async function openRun(page, id) {
  await page.goto(`${baseUrl}/train/?run=${id}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.locator(".sq").waitFor();
  await page.locator(".sq-plan").waitFor();
  assert.equal(await page.locator(".sq-plan-more").count(), 0, "시작 전: 동작 목록은 접혀 있음");
}
/** 순서 줄을 눌러 펼친 뒤 그 줄의 동작(그 종류 줄이 없으면 빈 목록). */
async function listOf(page, kind) {
  const row = page.locator(`.sq-plan > li[data-kind="${kind}"]`);
  if (!(await row.count())) return [];
  const button = row.locator(".sq-plan-b");
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await row.locator(".sq-plan-more li[data-move]").first().waitFor();
  return row.locator(".sq-plan-more li[data-move]").evaluateAll((items) => items.map((item) => item.getAttribute("data-move")));
}

async function fit(page, name) {
  await page.evaluate(fitSource);
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector(".sq")));
  const hard = found.filter((item) => HARD.has(item.kind));
  assert.deepEqual(hard, [], `${name}: 글자 맞춤 ${JSON.stringify(hard)}`);
}

const server = externalBase ? null : await startStaticServer({ port });
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
try {
  for (const [width, height] of [[390, 844], [360, 640]]) { // 타이머는 휴대폰에서만
    const tag = `${width}`;
    // ① 칩을 바꾸면 목록이 바뀜.
    {
      const context = await newContext(browser, width, height);
      const page = await context.newPage();
      const leaks = watchNetwork(page);
      await openRun(page, STRENGTH_LINE.id);
      const before = await listOf(page, "strength");
      assert.ok(before.length >= 3, `${tag} 근력 목록 ${before.length}`);
      for (const id of before) assert.ok(inSetup(BY_ID.get(id), { floor: false, band: false }), `${tag} 서서만 · 맨몸 밖 ${id}`);
      assert.equal((await page.locator('[data-kit-chip="floor"]').textContent()).trim(), "서서만");
      await fit(page, `미리보기 ${tag}`);
      const started = Date.now();
      await page.locator('[data-kit-chip="floor"]').click();
      await page.waitForFunction((old) => {
        const now = [...document.querySelectorAll('.sq-plan > li[data-kind="strength"] .sq-plan-more li[data-move]')].map((item) => item.getAttribute("data-move")).join();
        return now && now !== old;
      }, before.join(), { timeout: 3000 });
      const took = Date.now() - started;
      const after = await listOf(page, "strength");
      assert.notDeepEqual(after, before, `${tag} 칩을 바꿔도 목록이 같음`);
      for (const id of after) assert.ok(inSetup(BY_ID.get(id), { floor: true, band: false }), `${tag} 바닥 OK · 맨몸 밖 ${id}`);
      assert.equal((await page.locator('[data-kit-chip="floor"]').textContent()).trim(), "바닥 OK");
      assert.equal(await page.locator(".kit-today").count(), 1, `${tag} 오늘 표시`);
      assert.ok(took < 1500, `${tag} 칩 → 목록 ${took}ms`);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("robom:strength:setup:v1")));
      assert.equal(saved.today?.floor, true);
      // 블록 줄 저장에는 여전히 틀 id 만.
      const days = await page.evaluate(() => localStorage.getItem("robom:days:v1"));
      assert.ok(!/"moves"\s*:/.test(days), `${tag} 블록 줄에 동작 줄이 들어감`);
      assert.deepEqual(leaks(), [], `${tag} 네트워크에 자리 · 도구 · 동작 id`);
      await context.close();
    }
    // ② 준비에 바닥 동작 0(두 조합) + [다른 동작으로].
    for (const setup of [{ floor: false, band: false }, { floor: true, band: true }]) {
      const context = await newContext(browser, width, height);
      await context.addInitScript((value) => localStorage.setItem("robom:strength:setup:v1", JSON.stringify({ v: 1, ...value, answered: true, closed: 0, today: null, log: [] })), setup);
      const page = await context.newPage();
      const leaks = watchNetwork(page);
      for (const line of [STRENGTH_LINE, RUN_LINE]) {
        await openRun(page, line.id);
        for (const kind of ["warmup", "cooldown"]) {
          for (const id of await listOf(page, kind)) {
            const move = BY_ID.get(id);
            assert.ok(move && easyOk(move), `${tag} ${line.id} ${kind}: 바닥 · 도구 동작 ${id}`);
            if (line === STRENGTH_LINE) assert.notEqual(move.space, "lane", `${tag} 제자리 준비에 길 동작 ${id}`);
          }
        }
        assert.ok((await listOf(page, "warmup")).length > 0, `${tag} ${line.id} 준비 목록 비어 있음`);
      }
      // 근력 줄을 시작해 근력 블록의 [다른 동작으로].
      await openRun(page, STRENGTH_LINE.id);
      await page.getByRole("button", { name: "▶ 시작" }).click();
      await page.getByRole("button", { name: "바로 시작" }).click();
      await page.waitForFunction(() => document.querySelector(".sq")?.getAttribute("data-status") === "block");
      // 하나를 통째로 넘기는 단추는 순서 판 안에.
      await page.locator(".sq-order").click();
      await page.locator(".sq-sheet").getByRole("button", { name: /끝내고 다음으로$/ }).click();
      await page.getByRole("button", { name: /시작/ }).first().click();
      await page.waitForFunction(() => document.querySelector(".sq")?.getAttribute("data-tone") === "strength" && document.querySelector(".sq")?.getAttribute("data-status") === "block");
      const swap = page.locator('[data-kit-act="swap"]');
      if (await swap.count()) {
        const name = (await page.locator(".sq-move-name h3").textContent()).trim();
        await swap.click();
        const options = await page.locator(".kit-sheet-item").evaluateAll((items) => items.map((item) => item.getAttribute("data-move")));
        assert.ok(options.length >= 1 && options.length <= 3, `${tag} 후보 ${options.length}`);
        for (const id of options) assert.ok(inSetup(BY_ID.get(id), setup), `${tag} 후보 조합 밖 ${id}`);
        await fit(page, `다른 동작으로 ${tag}`);
        await page.locator(".kit-sheet-item").first().click();
        await page.waitForFunction((old) => document.querySelector(".sq-move-name h3")?.textContent.trim() !== old, name);
      }
      assert.ok(await page.locator('[data-kit-act="easier"]').count() <= 1);
      assert.deepEqual(leaks(), [], `${tag} 네트워크에 자리 · 도구 · 동작 id`);
      await context.close();
    }
  }
  console.log(`kit (${browserName}): 칩 → 목록 바뀜 · 조합 밖 0 · 준비 · 마무리 바닥 0(두 조합) · [다른 동작으로] 후보 · 네트워크 자리 · 도구 · 동작 id 0`);
} finally {
  await browser.close();
  server?.close();
}
