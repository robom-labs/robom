// 차례대로 진행(⑱-16 · ⑱-17 · 판 Move ①)을 실제 배포 결과(dist/static)에서 브라우저로 돌려 본다.
// 진짜 입구(오늘 · 내 플랜의 [시작])가 아직 없으니 기기 저장(robom:days:v1)에 블록 줄을 넣고 /train/?run=<줄 id> 로 연다.
// ① 흐름(390): 시계를 빠르게 돌려 준비 → (넘어가기 창: 달리기 앞은 눌러야) → 달리기 → 새로 고침 = 저절로 멈춤 · 이어 하기 카드
//    → 이어 하기 → 끝 10초 큰 카운트다운 → 근력 → (집 안끼리 10초 저절로) → 마무리 → 끝 → 기기 기록 1개 · 느낌 · 이어 하기 지움
//    시작과 달리기 앞에서는 3 · 2 · 1 · START 를 세고([바로 시작]으로 건너뛰기), 테마는 고르면 바로 바뀌고 새로 고쳐도 그대로, 잠금은 길게 눌러야 풀려요.
// ② 휴대폰 9 크기(세움 320 · 360 · 390 · 430 · 접는 폰 600 / 눕힘 568 · 740 · 844 · 932). 타이머는 휴대폰에서만 열려요: 시작 전 · 동작 · 넘어가기 · 달리기 · 멈춤 · 이어 하기 카드 · 끝
//    화면마다 가로 넘침 0 · 글자 겹침 · 잘림 · 상자 밖 · 12px 아래 0(fitcheck) · 단추 겹침 0 · 단추 44px · 단추 글자 가운데(1.5px) · 아래 단추가 본문을 가리지 않음.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_SEQ_PORT ?? 4231);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const shotsDir = process.env.SHOTS_DIR ? resolve(process.env.SHOTS_DIR, "sequence") : fileURLToPath(new URL("../screenshots/sequence/", import.meta.url));
const fitSource = await readFile(process.env.FITCHECK_JS || fileURLToPath(new URL("./lib/fitcheck.js", import.meta.url)), "utf8");

const TODAY = "2026-12-10";
const T0 = new Date(`${TODAY}T09:00:00+09:00`);
const LINE = {
  id: "e2e-line",
  date: TODAY,
  slot: null,
  updatedAt: 1,
  blocks: [
    { id: "warm", kind: "warmup", title: "준비 운동", min: 1, moves: [{ moveId: "brisk-walk", sec: 20, sets: 1, restSec: 0 }] },
    { id: "run", kind: "run", title: "조깅", min: 2, workout: { mode: "run", kind: "easy", min: 2, steps: [{ kind: "easy", min: 2, effort: 1 }], source: "fit" } },
    { id: "gym", kind: "strength", title: "근력", min: 1, moves: [{ moveId: "squat", reps: 5, sets: 1, restSec: 0 }] },
    { id: "cool", kind: "cooldown", title: "마무리 운동", min: 1, moves: [{ moveId: "butterfly", sec: 20, sets: 1, restSec: 0 }] },
  ],
};
const DAYS = JSON.stringify({ v: 1, lines: [LINE], gone: [], mine: [], undo: null });
const SIZES = [[320, 568], [360, 740], [390, 844], [430, 932], [600, 960], [568, 320], [740, 360], [844, 390], [932, 430]];
const HARD = new Set(["clip", "spill", "overlap", "small", "img", "cover"]);

const watchErrors = (page) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && /sequence|sq-|Seq/i.test(message.text())) errors.push(message.text()); });
  return errors;
};

async function newContext(browser, width, height, reducedMotion) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion, hasTouch: true, isMobile: true });
  await stubKmaWeather(context);
  await context.clock.install({ time: T0 });
  // 블록 줄은 처음 한 번만 넣는다(새로 고침에서 이어 하기 자리를 지우지 않게 days 만).
  await context.addInitScript((days) => { if (!localStorage.getItem("robom:days:v1")) localStorage.setItem("robom:days:v1", days); }, DAYS);
  return context;
}

async function openRun(page) {
  await page.goto(`${baseUrl}/train/?run=${LINE.id}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.locator(".sq").waitFor();
}
const status = (page) => page.locator(".sq").getAttribute("data-status");
async function waitStatus(page, want) {
  await page.waitForFunction((value) => document.querySelector(".sq")?.getAttribute("data-status") === value, want, { timeout: 8000 }).catch(() => {});
  assert.equal(await status(page), want, `상태 ${want}`);
}
/** 새로 고침: 창을 연 채 고친 쪽의 history 칸 되돌림(lib/back-close)까지 끝난 뒤 이어 하기 카드를 기다린다. */
async function reloadSettled(page) {
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(600);
  await page.waitForLoadState("load");
  await page.locator(".sq-resume").waitFor();
}
/** [▶ 시작] → 세는 화면 → [바로 시작]. 집 안 운동 앞처럼 세지 않는 곳은 바로 시작돼요. */
async function begin(page, counts = true) {
  await page.getByRole("button", { name: "▶ 시작" }).click();
  if (counts) await page.getByRole("button", { name: "바로 시작" }).click();
  await waitStatus(page, "block");
  await page.locator(".sq-cd").waitFor({ state: "detached" });
}
const forward = async (page, sec) => {
  await page.clock.fastForward(sec * 1000);
  await page.waitForTimeout(150);
};

/** 화면 하나 검사: 넘침 · fitcheck · 단추 자리. 본문이 길면 화면을 늘려 다 보이게 한 뒤 잰다. */
async function check(page, name, sel = ".sq") {
  await page.evaluate(() => document.fonts?.ready);
  const size = page.viewportSize();
  const over = () => page.evaluate((scroller) => { const body = document.querySelector(scroller); return body ? Math.max(0, body.scrollHeight - body.clientHeight) : 0; }, sel === ".sq-sheet" ? sel : ".sq-body");
  let extra = 0;
  // 키가 커지면 그림도 조금 커지므로 다 보일 때까지 몇 번 늘려요.
  for (let more = await over(), turn = 0; more > 0 && turn < 8; more = await over(), turn += 1) {
    extra += more + 8;
    await page.setViewportSize({ width: size.width, height: Math.min(4000, size.height + extra) });
    await page.waitForTimeout(150);
  }
  // 가로 넘침: 내 화면(겹침 · 카드) 안 요소가 화면 폭을 넘지 않는지(밑에 깔린 쪽은 그 쪽 시험이 봄).
  const wide = await page.evaluate((selector) => {
    const vw = document.documentElement.clientWidth;
    const root = document.querySelector(selector);
    const out = root.scrollWidth > root.clientWidth + 1 ? [selector] : [];
    for (const el of root.querySelectorAll("*")) {
      if (el.closest("svg") && el.tagName !== "svg") continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) out.push(`${el.className?.baseVal ?? el.className}`.slice(0, 30));
    }
    return out.slice(0, 5);
  }, sel);
  assert.deepEqual(wide, [], `${name}: 가로 넘침`);
  await page.evaluate(fitSource);
  const found = await page.evaluate((selector) => window.__fitcheck(document.querySelector(selector)), sel);
  const hard = found.filter((item) => HARD.has(item.kind));
  assert.deepEqual(hard, [], `${name}: 글자 맞춤 ${JSON.stringify(hard)}`);
  const geo = await page.evaluate((selector) => {
    const root = document.querySelector(selector);
    const out = [];
    const vw = document.documentElement.clientWidth;
    const shown = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const taps = [...root.querySelectorAll("button, a")].filter(shown);
    for (const el of taps) {
      const r = el.getBoundingClientRect();
      const label = (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 20);
      if (r.left < -1 || r.right > vw + 1) out.push(`화면 밖 ${label}`);
      if (r.height < 43.5 || r.width < 43.5) out.push(`44px 아래 ${label} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    for (let i = 0; i < taps.length; i += 1) for (let j = i + 1; j < taps.length; j += 1) {
      const a = taps[i]; const b = taps[j];
      if (a.contains(b) || b.contains(a)) continue;
      const p = a.getBoundingClientRect(); const q = b.getBoundingClientRect();
      if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(`단추 겹침 ${a.textContent.trim().slice(0, 12)} · ${b.textContent.trim().slice(0, 12)}`);
    }
    for (const el of root.querySelectorAll(".sq-btn, .sq-rbtn")) {
      if (!shown(el)) continue;
      const range = document.createRange(); range.selectNodeContents(el);
      const t = range.getBoundingClientRect(); const r = el.getBoundingClientRect();
      if (Math.abs((t.left + t.right) / 2 - (r.left + r.right) / 2) > 1.5 || Math.abs((t.top + t.bottom) / 2 - (r.top + r.bottom) / 2) > 1.5) out.push(`글자 가운데 아님 ${el.textContent.trim()}`);
    }
    const body = root.querySelector(".sq-body"); const ctrl = root.querySelector(".sq-ctrl");
    // 눕히면 단추가 옆에 있어요(옆으로도 겹칠 때만 가린 것)
    if (body && ctrl && shown(ctrl) && body.getBoundingClientRect().right > ctrl.getBoundingClientRect().left + 1 && body.getBoundingClientRect().bottom > ctrl.getBoundingClientRect().top + 1) out.push("아래 단추가 본문을 가림");
    return out;
  }, sel);
  assert.deepEqual(geo, [], `${name}: ${geo.join(" / ")}`);
  if (extra > 0) await page.setViewportSize(size);
  return found.length - hard.length;
}

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(shotsDir, { recursive: true });
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
let soft = 0;
let checks = 0;

try {
  // ── ① 흐름 ──
  {
    const context = await newContext(browser, 390, 844, "no-preference");
    const page = await context.newPage();
    const errors = watchErrors(page);
    await openRun(page);
    assert.doesNotMatch(page.url(), /run=/, "?run= 은 읽고 지움");
    await waitStatus(page, "ready");
    // 테마: 누르면 바로 바뀌고 이 기기에 남아요.
    assert.equal(await page.locator(".sq").getAttribute("data-run-theme"), "robom", "처음은 로봄 테마");
    await page.getByRole("button", { name: "테마", exact: true }).click();
    assert.deepEqual((await page.locator(".sq-sheet [role='radio']").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? el.querySelector("b")?.textContent))).map((name) => name.trim().split(" ")[0]), ["로봄", "미드나잇", "네온", "피치", "새벽"]);
    await page.getByRole("radio", { name: /네온/ }).click();
    assert.equal(await page.locator(".sq").getAttribute("data-run-theme"), "neon");
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:run-theme")), "neon");
    await page.getByRole("button", { name: "테마 닫기" }).click();
    // 3 · 2 · 1 · START: 다 세면 저절로 시작, 그동안 타이머는 아직 안 감.
    await page.getByRole("button", { name: "▶ 시작" }).click();
    await page.locator(".sq-cd").waitFor();
    assert.equal(await status(page), "ready", "세는 동안은 시작 전");
    await page.locator(".sq-cd").waitFor({ state: "detached", timeout: 9000 });
    await waitStatus(page, "block");
    assert.equal(await page.locator(".sq-move-name h3").innerText(), "빠르게 걷기");
    assert.equal(await page.locator(".sq-order").innerText(), "1/4", "순서: 넷 가운데 첫째");
    assert.equal(await page.locator(".sq").getAttribute("data-tone"), "warmup");

    await forward(page, 21);
    await waitStatus(page, "gap");
    assert.equal(await page.locator(".sq-next-title").innerText(), "조깅");
    assert.equal(await page.locator(".sq-gap-count").count(), 0, "달리기 앞: 저절로 세지 않음");
    assert.equal(await page.locator(".sq-must").count(), 1, "달리기 앞: 눌러야");
    await forward(page, 15);
    assert.equal(await status(page), "gap", "눌러야 하는 창은 기다림");
    await begin(page);
    // 달리는 화면: 큰 숫자 = 남은 시간, 아래 두 칸, 구간 칩. 잠그면 길게 눌러야 풀려요.
    assert.match(await page.locator(".sq-left [role='timer']").getAttribute("aria-label"), /^남은 시간 (2:00|1:5\d)$/);
    assert.equal(await page.locator(".sq-pair-c").count(), 2, "작은 숫자 두 칸");
    assert.equal((await page.locator(".sq-tag").innerText()).trim().length > 0, true, "트랙 가운데 구간 이름");
    await page.getByRole("button", { name: "잠금" }).click();
    const hold = page.getByRole("button", { name: "길게 눌러 풀기" });
    await hold.click();
    assert.equal(await hold.count(), 1, "짧게 누르면 안 풀림");
    const spot = await hold.boundingBox();
    await page.mouse.move(spot.x + spot.width / 2, spot.y + spot.height / 2);
    await page.mouse.down();
    await page.getByRole("button", { name: "멈춤" }).waitFor();
    await page.mouse.up();
    assert.equal(await page.locator(".sq-track .ta-live").count(), 1, "달리기: 트랙(달리는 중)");
    assert.equal(await page.locator(".sq").getAttribute("data-tone"), "easy");

    await forward(page, 60);
    await reloadSettled(page);
    assert.equal(await page.locator(".sq").count(), 0, "새로 고침 = 멈춤(진행 화면 닫힘)");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("robom:seq:v1")));
    assert.ok(saved && saved.at === 1 && saved.phaseSec >= 59, `멈춘 자리 저장 ${saved?.at}/${saved?.phaseSec}`);
    assert.match(await page.locator(".sq-resume").innerText(), /남은 운동\s*3/);
    await page.getByRole("button", { name: "▶ 이어 하기" }).click();
    await waitStatus(page, "block");
    assert.equal(await page.locator("#sq-title").innerText(), "조깅");
    assert.equal(await page.locator(".sq").getAttribute("data-run-theme"), "neon", "새로 고쳐도 고른 테마");

    await forward(page, 50);
    await page.locator(".sq-count").waitFor({ timeout: 4000 });
    const count = Number(await page.locator(".sq-count").innerText());
    assert.ok(count >= 1 && count <= 10, `끝 10초 큰 카운트다운 ${count}`);
    await forward(page, 12);
    await waitStatus(page, "gap");
    assert.equal(await page.locator(".sq-gap-count").count(), 0, "달리기 바로 뒤도 눌러야");
    await begin(page, false);
    assert.match(await page.locator(".sq-ring-t").innerText(), /5\s*회/);

    await forward(page, 16);
    await waitStatus(page, "gap");
    assert.match(await page.locator(".sq-gap-count").innerText(), /초 뒤 저절로 시작/, "집 안끼리: 저절로 세기");
    assert.equal(await page.getByRole("switch").isChecked(), true);
    await forward(page, 11);
    await waitStatus(page, "block");
    assert.equal(await page.locator("#sq-title").innerText(), "마무리 운동", "10초 뒤 저절로 시작");

    await forward(page, 21);
    await waitStatus(page, "done");
    await page.locator(".sq-chip--ok").waitFor();
    assert.equal(await page.locator(".sq-sum li").count(), 4, "블록마다 요약");
    await page.getByRole("button", { name: "딱 좋아요" }).click();
    assert.equal(await page.getByRole("button", { name: "딱 좋아요" }).getAttribute("aria-pressed"), "true");
    const store = await page.evaluate(() => ({ log: JSON.parse(localStorage.getItem("robom:log:v1") ?? "null"), seq: localStorage.getItem("robom:seq:v1") }));
    assert.equal(store.log?.runs?.length, 1, "기기 기록 1개");
    assert.deepEqual([store.log.runs[0].from, store.log.runs[0].feel, store.log.runs[0].workout.blocks.length], ["timer", 3, 4]);
    assert.equal(store.seq, null, "끝나면 이어 하기 자리 지움");
    await page.screenshot({ path: resolve(shotsDir, "flow-done-390.png") });
    await page.locator(".sq").getByRole("button", { name: "확인", exact: true }).click();
    await page.locator(".sq").waitFor({ state: "detached" });
    assert.equal(await page.locator(".sq-resume").count(), 0);
    assert.deepEqual(errors, [], `오류: ${errors.join(" / ")}`);
    await context.close();
  }

  // ── ② 휴대폰 9 크기 겹침 · 잘림 ──
  for (const [width, height] of SIZES) {
    const context = await newContext(browser, width, height, "reduce");
    const page = await context.newPage();
    const errors = watchErrors(page);
    const tag = `${width}×${height}`;
    await openRun(page);
    await waitStatus(page, "ready");
    soft += await check(page, `시작 전 ${tag}`); checks += 1;
    await page.getByRole("button", { name: "테마", exact: true }).click();
    soft += await check(page, `테마 고르기 ${tag}`, ".sq-sheet"); checks += 1;
    await page.getByRole("button", { name: "테마 닫기" }).click();
    await begin(page);
    soft += await check(page, `동작 ${tag}`); checks += 1;
    if (width === 390 || width === 844) await page.screenshot({ path: resolve(shotsDir, `move-${tag}.png`) });
    await page.locator(".sq-order").click();
    soft += await check(page, `순서 ${tag}`, ".sq-sheet"); checks += 1;
    await page.getByRole("button", { name: "순서 닫기" }).click();
    await forward(page, 21);
    await waitStatus(page, "gap");
    soft += await check(page, `넘어가기 ${tag}`); checks += 1;
    if (width === 390 || width === 844) await page.screenshot({ path: resolve(shotsDir, `gap-${tag}.png`) });
    await begin(page);
    soft += await check(page, `달리기 ${tag}`); checks += 1;
    // 세우면 트랙과 남은 시간이 한가운데 줄에, 눕히면 트랙 왼쪽 · 숫자 오른쪽. 둘 다 본문 안에 다 들어오고, 숫자는 제 칸의 반 넘게 채워요.
    const mid = await page.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      const body = box(".sq-run"); const track = box(".sq-track--live .ta"); const left = box(".sq-left"); const num = box(".sq-left .sq-hero-n");
      const center = (r) => (r.left + r.right) / 2;
      const inside = (r) => r.top >= body.top - 1 && r.bottom <= body.bottom + 1;
      const tall = innerHeight > innerWidth;
      return { tall, track: Math.abs(center(track) - (tall ? center(body) : center(box(".sq-track--live")))), num: Math.abs(center(num) - center(left)), inside: inside(track) && inside(num), apart: tall ? track.bottom <= num.top + 1 : track.right <= num.left + 1, big: num.width / left.width };
    });
    assert.ok(mid.track < 3 && mid.num < 3 && mid.inside && mid.apart && mid.big > 0.5, `달리기 가운데 ${tag} ${JSON.stringify(mid)}`);
    await page.getByRole("button", { name: "멈춤" }).click();
    await waitStatus(page, "paused");
    soft += await check(page, `멈춤 ${tag}`); checks += 1;
    await reloadSettled(page);
    soft += await check(page, `이어 하기 카드 ${tag}`, ".sq-resume"); checks += 1;
    if (width === 390) {
      // 같은 화면을 넓히면(태블릿 · PC 크기) 이어 하기는 없고 저장만
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.getByRole("button", { name: "▶ 이어 하기" }).waitFor({ state: "detached" });
      assert.equal(await page.getByRole("button", { name: "여기까지 저장" }).count(), 1, "PC: 여기까지 저장만");
      await page.setViewportSize({ width, height });
      await page.getByRole("button", { name: "▶ 이어 하기" }).waitFor();
    }
    await page.getByRole("button", { name: "여기까지 저장" }).click();
    await waitStatus(page, "done");
    soft += await check(page, `끝 ${tag}`); checks += 1;
    if (width === 390 || width === 844) await page.screenshot({ path: resolve(shotsDir, `done-${tag}.png`) });
    assert.deepEqual(errors, [], `${tag} 오류: ${errors.join(" / ")}`);
    await context.close();
  }
  console.log(`sequence (${browserName}): 흐름(준비 → 눌러야 → 달리기 → 새로 고침 · 이어 하기 → 카운트다운 → 근력 → 10초 저절로 → 마무리 → 끝 · 기록 1 · 느낌) · 휴대폰 9 크기 × 9 화면 = ${checks}번 겹침 · 잘림 0 (참고: 짧은 말 줄바꿈 등 ${soft})`);
} finally {
  await browser.close();
  server?.close();
}
