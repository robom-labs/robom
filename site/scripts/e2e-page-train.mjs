// 훈련(/train/, 12/20 다섯째 판) 쪽을 실제 배포 결과(dist/static)에서 브라우저로 눌러 본다.
// 1) 13폭(320 · 360 · 390 · 430 · 768 · 800 · 820 · 1024 · 1180 · 1280 · 1440 · 1680 · 1920), 처음 온 손님: 폭에 맞는 화면 한 벌 · 러닝 탭이 먼저 ·
//    fitcheck 0 · 칩 · 탭 · 큰 단추 글자 가운데(1px) · 누르는 곳 44px · 글자 13px · 하단바 · 오늘 띠 가림 0 · 가로 넘침 0 · 보이는 코랄 주 버튼 1 · 트랙 그림
// 2) 없어진 것: 식단 탭 · 고르는 표와 서랍 · 옛 훈련법 창 · 접은 폰 단추 · 막대 그림
// 3) 390 · 820 · 1440: 찾기(⌘K)의 옛 주소 /train/#id → 그 훈련 상세 · [담기] 진짜 저장 · 새로 고친 뒤 남음 · /plan/ 에도 같은 날 · 옛 주소 조각(#gym · #diet …)
// 4) 근력 › 헬스 기록 줄: 숨긴 동안은 줄 · 예시 진행 값 없음. 켜면(GYM_LOG_ON) 있던 헬스 화면: 몸 지도 · 동작 7줄 · 4주 프로그램 · 루틴 넣기. 접근성(axe) · 콘솔 오류.
// 담기 · 끌기 · 되돌리기 · 기록 · 프로그램은 e2e-page-train-week.mjs 가 본다.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { visibleCoral } from "./lib/coral.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_TRAIN_PORT ?? 4197);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const outputDir = process.env.SHOTS_DIR || fileURLToPath(new URL("../screenshots/train/", import.meta.url));
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitcheckSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const DAYS_KEY = "robom:days:v1";
/** 헬스 기록 줄(있던 헬스 화면)을 켰는지. 끈 동안은 줄이 없어야 하고, 켜면 헬스 화면 시험이 그대로 돈다. */
const GYM_LOG_ON = (await readFile(new URL("../components/train-week/parts/gym.tsx", import.meta.url), "utf8")).match(/const GYM_LOG_ON: boolean = (true|false);/)[1] === "true";
const ME_KEY = "robom:me:v1";
const ME = JSON.stringify({ race: { km: 10, sec: 52 * 60 } });
const SIZES = [[320, 640], [360, 800], [390, 844], [430, 932], [768, 1024], [800, 1280], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900], [1680, 1000], [1920, 1080]];
const deviceOf = (w) => (w >= 1180 ? "pc" : w >= 768 ? "tablet" : "mobile");
/** 옛 훈련 화면(⑱-1 판 Fit · 훈련법 창 · 식단 · 폰 서랍)의 조각: 하나도 남아 있으면 안 됨. */
const GONE = ".fp, .fp-card, .fp-tablebox, .fp-drawer, .fp-level, .fp-today, .fp-star, .tr-tabs, .tr-side, .tr-phone, .tr-dweek, .tr-shop, .tr-mac, .tr-chart, .tr-mini, .tr-big, dialog.tr-sheet";
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  // 칩·버튼 색 바뀜(0.12초)이 끝난 뒤에 잰다(바뀌는 중간 색을 대비 위반으로 읽지 않게).
  await page.waitForTimeout(300);
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
const tabs = (page) => page.getByRole("tablist", { name: "훈련" });
const tab = (page, name) => tabs(page).getByRole("tab", { name, exact: true }).click();
const tabOn = async (page) => (await tabs(page).locator('[aria-selected="true"]').innerText()).trim();
/** 하이드레이션이 끝날 때까지(탭 넷이 그려지면 값도 다 읽은 뒤). */
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await tabs(page).waitFor();
  return response;
}
const readStore = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name) || "null"), key);
/** 저장된 블록 제목(모든 날 · 모든 줄). */
const savedTitles = async (page) => {
  const days = await readStore(page, DAYS_KEY);
  return (days?.lines ?? []).flatMap((line) => line.blocks.map((block) => `${block.suggested ? "~" : ""}${block.title}`));
};
const watchErrors = (page) => {
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${message.text()} @ ${message.location().url || "inline"}`); });
  // 고르기·탭 바꾸기가 쪽 자료(.rsc)를 다시 받으려 하면 안 된다(정적 배포에는 없다).
  page.on("response", (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => { if (!/ERR_ABORTED|cancel/i.test(request.failure()?.errorText ?? "")) errors.push(`request failed: ${request.url()}`); });
  return errors;
};
/** 글자 맞춤(scripts/lib/fitcheck.js): 쪽 전체 높이로 늘려서 main 안을 잰다. */
async function fit(page) {
  await page.evaluate(() => document.fonts?.ready);
  const size = page.viewportSize();
  // 화면 높이를 따라 길어지는 칸이 있어, 쪽 높이가 멈출 때까지 늘린다(3번까지).
  let full = size.height;
  for (let i = 0; i < 3; i += 1) {
    const next = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
    if (next <= full) break;
    full = next;
    await page.setViewportSize({ width: size.width, height: full });
    await page.waitForTimeout(300);
  }
  const found = await page.evaluate((src) => { if (!window.__fitcheck) (0, eval)(src); return window.__fitcheck(document.querySelector("main")); }, fitcheckSource);
  if (full > size.height) { await page.setViewportSize(size); await page.waitForTimeout(150); }
  return found;
}
/** 칩 · 탭 · 큰 단추 글자(그림이 있으면 그림까지)가 상자 가운데(1px 안). 보이는 것만 잰다. */
const offCenter = (page, selector) => page.evaluate((sel) => {
  const out = [];
  let seen = 0;
  for (const el of document.querySelectorAll(sel)) {
    const box = el.getBoundingClientRect();
    if (box.width < 1 || box.height < 1 || getComputedStyle(el).visibility === "hidden" || el.closest("dialog:not([open])")) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const parts = [...range.getClientRects(), ...[...el.querySelectorAll("svg")].map((svg) => svg.getBoundingClientRect())].filter((r) => r.width >= 1);
    if (!parts.length) continue;
    seen += 1;
    const left = Math.min(...parts.map((r) => r.left)), right = Math.max(...parts.map((r) => r.right));
    const top = Math.min(...parts.map((r) => r.top)), bottom = Math.max(...parts.map((r) => r.bottom));
    const cs = getComputedStyle(el);
    const bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth), bt = parseFloat(cs.borderTopWidth), bb = parseFloat(cs.borderBottomWidth);
    const dx = (left + right) / 2 - (box.left + bl + box.right - br) / 2;
    const dy = (top + bottom) / 2 - (box.top + bt + box.bottom - bb) / 2;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) out.push(`${el.className} "${el.textContent.trim().slice(0, 16)}" dx ${dx.toFixed(1)} dy ${dy.toFixed(1)}`);
  }
  return { seen, out: out.slice(0, 6) };
}, selector);
/** 누르는 곳은 44px 이상 · 글자는 13px 이상(svg 글자는 fitcheck 가 12px 로 잰다). */
const smallTaps = (page) => page.evaluate(() => [...document.querySelectorAll("main button, main a[href], main summary, main select, main input")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest("dialog:not([open])") && (r.height < 43.5 || r.width < 43.5); }).map((el) => `${el.className} "${(el.getAttribute("aria-label") ?? el.textContent).trim().slice(0, 16)}" ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`).slice(0, 8));
const smallText = (page) => page.evaluate(() => [...document.querySelectorAll("main *")].filter((el) => {
  if (el.closest("svg") || el.closest(".sr-only")) return false;
  const own = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());
  const r = el.getBoundingClientRect();
  return own && r.width > 2 && r.height > 2 && parseFloat(getComputedStyle(el).fontSize) < 12.95;
}).map((el) => `${el.className || el.tagName} "${el.textContent.trim().slice(0, 12)}" ${getComputedStyle(el).fontSize}`).slice(0, 8));
/** 하단바 · 오늘 띠가 훈련 줄을 덮지 않음: 줄마다 화면 가운데로 굴려 그 점이 줄 안인지 + 쪽 끝까지 굴리면 마지막 단추가 떠 있는 띠 위. */
const covered = (page) => page.evaluate(async () => {
  const out = [];
  const frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  const rows = [...document.querySelectorAll("main .tw-row, main .t3t-row")].filter((el) => el.getBoundingClientRect().height > 0); // 휴대폰 = 시안 2판 TrainC 큰 그림 줄
  for (const row of rows) {
    row.scrollIntoView({ block: "center" });
    await frame();
    const r = row.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !row.contains(hit)) out.push(`${row.textContent.trim().slice(0, 16)} ← ${hit?.className ?? "없음"}`);
  }
  const floating = [...document.querySelectorAll("body *")].filter((el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.position === "fixed" && cs.visibility !== "hidden" && r.width > innerWidth * 0.6 && r.height > 0 && r.height < innerHeight / 2 && r.bottom > innerHeight - 160; });
  window.scrollTo(0, document.documentElement.scrollHeight);
  await frame();
  const top = Math.min(innerHeight, ...floating.map((el) => el.getBoundingClientRect().top));
  const last = Math.max(0, ...[...document.querySelectorAll("main button, main a[href]")].filter((el) => !floating.some((bar) => bar.contains(el)) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility !== "hidden").map((el) => el.getBoundingClientRect().bottom));
  if (last > top + 0.5) out.push(`쪽 끝이 떠 있는 띠 밑(${last.toFixed(0)} > ${top.toFixed(0)})`);
  window.scrollTo(0, 0);
  return { rows: rows.length, out };
});

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function newPage(width, height, seed = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 768 });
  await stubKmaWeather(context);
  await context.addInitScript((items) => { for (const [key, value] of Object.entries(items)) try { if (localStorage.getItem(key) === null) localStorage.setItem(key, value); } catch { /* 없음 */ } }, seed);
  const page = await context.newPage();
  return { context, page, errors: watchErrors(page) };
}

try {
  const counts = { center: 0, rows: 0 };

  // ── 1) · 2) 모든 폭, 처음 온 손님 ──
  for (const [width, height] of SIZES) {
    const { context, page, errors } = await newPage(width, height);
    const device = deviceOf(width);
    assert.equal((await open(page, "/train/"))?.status(), 200);
    assert.equal(await page.locator("h1").innerText(), "훈련");
    assert.deepEqual(await page.locator("[data-tw-device]").evaluateAll((els) => els.map((el) => el.dataset.twDevice)), [device], `${width}: 폭에 맞는 화면 한 벌만`);
    assert.deepEqual(await tabs(page).getByRole("tab").allInnerTexts(), ["내 플랜", "러닝", "근력", "프로그램"], `${width}: 탭 넷`);
    assert.equal(await tabOn(page), "러닝", `${width}: /train/ 은 러닝이 먼저`);
    assert.equal(await page.locator(GONE).count(), 0, `${width}: 옛 훈련 화면 없음`);
    assert.equal(await page.locator('a[href="/train/#diet"], a[href="/train/#gym"]').count(), 0, `${width}: 메뉴에 식단 · 헬스 줄 없음`);
    assert.doesNotMatch(await page.locator("main").innerText(), /식단|장보기|피리|프리미엄/, `${width}: 식단 · 예시 러너 · 프리미엄 글 없음`);
    const track = device === "mobile" ? null : await page.locator(".tw-det .tw-track svg").first().boundingBox();
    if (device !== "mobile") assert.ok(track && track.width >= 280, `${width}: 트랙 그림 ${track?.width}`);
    assert.equal(await noOverflow(page), true, `${width}: 가로 넘침`);
    const primary = await visibleCoral(page);
    // 시안 2판 TrainC: 휴대폰 러닝 목록은 큰 그림 줄만(코랄 단추 없음) · PC · 태블릿은 상세의 주 단추 하나.
    if (device === "mobile") assert.ok(primary.length <= 1, `${width}: 보이는 코랄 주 버튼 1개 이하 ${JSON.stringify(primary)}`);
    else assert.equal(primary.length, 1, `${width}: 보이는 코랄 주 버튼 1 ${JSON.stringify(primary)}`);
    const centers = await offCenter(page, "main .tw-chip, main .tw-tabs [role=tab], main .tw-go, main .tw-start");
    assert.deepEqual(centers.out, [], `${width}: 글자 가운데`);
    assert.ok(centers.seen >= 8, `${width}: 가운데를 잰 것 ${centers.seen}`);
    counts.center += centers.seen;
    assert.deepEqual(await smallTaps(page), [], `${width}: 누르는 곳 44px`);
    assert.deepEqual(await smallText(page), [], `${width}: 글자 13px`);
    const cover = await covered(page);
    assert.deepEqual(cover.out, [], `${width}: 하단바 · 오늘 띠 가림`);
    assert.ok(cover.rows >= 6, `${width}: 훈련 줄 ${cover.rows}`);
    counts.rows += cover.rows;
    const found = await fit(page);
    assert.deepEqual(found, [], `${width}: 글자 맞춤 ${JSON.stringify(found.slice(0, 5))}`);
    if ([320, 390, 820, 1024, 1440, 1920].includes(width)) await axe(page, `/train ${width}`);
    await page.screenshot({ path: resolve(outputDir, `train-${width}.png`), fullPage: true });
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 3) 찾기(⌘K)의 옛 주소 /train/#id → 그 훈련 상세, [담기] 진짜 저장 · 옛 주소 조각 ──
  for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]]) {
    const { context, page, errors } = await newPage(width, height, { [ME_KEY]: ME });
    await open(page, "/train/#yasso-800");
    if (width < 768) {
      // 휴대폰(시안 2판 TrainC): 큰 고리 상세 → [요일에 넣기] → 고른 날에 진짜 저장
      const phoneDetail = page.locator(".t3d").filter({ visible: true }).first();
      await phoneDetail.waitFor();
      assert.equal(await page.locator("dialog[open]").count(), 0, `${width}: 옛 훈련법 창은 안 뜸`);
      assert.ok((await phoneDetail.locator(".t3d-ring svg").first().boundingBox())?.width >= 280, `${width}: 트랙 그림 크게`);
      assert.match(await phoneDetail.innerText(), /\d:\d\d\/km/, `${width}: 내 기록에 맞춘 페이스`);
      await phoneDetail.getByRole("button", { name: "요일에 넣기", exact: true }).click();
      await page.locator('[role="group"][aria-label$="넣을 날"] button:not([disabled])').first().click();
      await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("야소 800"), DAYS_KEY);
    } else {
      const detail = page.locator(".tw-det").filter({ visible: true }).first();
      await detail.waitFor();
      assert.equal(await tabOn(page), "러닝", `${width}: #id 는 러닝 탭`);
      assert.match(await detail.locator(".tw-det-name").innerText(), /야소 800/, `${width}: #id 로 그 훈련이 열림`);
      assert.equal(await page.locator("dialog[open]").count(), 0, `${width}: 옛 훈련법 창은 안 뜸`);
      assert.ok((await detail.locator(".tw-track svg").boundingBox())?.width >= 280, `${width}: 트랙 그림 크게`);
      assert.match(await detail.innerText(), /\d:\d\d\/km/, `${width}: 내 기록에 맞춘 페이스`);
      assert.equal(await detail.getByText("내 훈련에 담기").count(), 0, `${width}: 안 되는 버튼 없음`);
      await detail.getByRole("button", { name: /^(폰|오늘)에 담기$/ }).click();
      await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("야소 800"), DAYS_KEY);
      await detail.getByRole("button", { name: /(폰|오늘)에 담김, 빼기$/ }).waitFor();
    }
    await axe(page, `훈련 상세 ${width}`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await open(page, "/train/");
    assert.ok((await savedTitles(page)).some((title) => /야소 800/.test(title)), `${width}: 새로 고친 뒤 남음`);
    // 내 플랜(/plan/) 오늘 칸에도 같은 훈련
    await open(page, "/plan/");
    assert.match(await page.locator("main").innerText(), width >= 1180 ? /야소 800/ : /야소 800|인터벌/, `${width}: /plan/ 에도 같은 오늘(휴대폰 · 태블릿 시안 TrainA 는 종류 이름)`);

    // 22-P1(§65-1) 대회 속도 훈련: 잠금 · 프리미엄 글 없이 페이스 숫자와 [담기].
    await page.goto("about:blank"); // 같은 쪽의 # 만 바꾸면 새로 불러오지 않아서
    await open(page, "/train/#race-pace-run");
    const detail = page.locator(width < 768 ? ".t3d" : ".tw-det").filter({ visible: true }).first();
    await detail.waitFor();
    assert.match(await detail.innerText(), /대회 페이스/, `${width}: 대회 속도 훈련이 열림`);
    assert.equal(await page.locator("main [data-locked], main .tr-lock, main .tr-locked-t").count(), 0, `${width}: 대회 속도 훈련 잠금 없음`);
    assert.match(await detail.innerText(), /\d:\d\d\/km/, `${width}: 대회 속도 훈련 페이스 숫자`);
    assert.doesNotMatch(await detail.innerText(), /프리미엄/, `${width}: 상세에 프리미엄 없음`);
    assert.equal(await detail.getByRole("button", { name: width < 768 ? /^오늘 하기$/ : /^(폰|오늘)에 담기$/ }).count(), 1, `${width}: 대회 속도 훈련 담기`);

    // 옛 주소 조각: 탭 이름이 바뀌었어도 제자리로, 모르는 조각은 러닝
    for (const [hash, name] of [["#strength", "근력"], ["#gym", "근력"], ["#program", "프로그램"], ["#diet", "러닝"], ["#없는-훈련", "러닝"]]) {
      await page.goto("about:blank");
      await open(page, `/train/${hash}`);
      assert.equal(await tabOn(page), name, `${width}: ${hash} → ${name}`);
    }
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 4) 근력 › 헬스 기록: 있던 헬스 화면 그대로(안 되는 버튼 숨김 · 없는 설정 글 없음) ──
  for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]]) {
    const { context, page, errors } = await newPage(width, height);
    await open(page, "/train/#strength");
    const opener = page.locator("main").getByRole("button", { name: /^헬스 기록/ }).filter({ visible: true }).first();
    assert.equal(await page.locator(".tr-gym").count(), 0, `${width}: 펼치기 전에는 헬스 화면을 그리지 않음`);
    if (!GYM_LOG_ON) {
      await page.locator(".tw-gym .tw-row, .t3t-list[aria-label=\"근력 루틴\"] li").filter({ visible: true }).first().waitFor();
      assert.equal(await opener.count(), 0, `${width}: 헬스 기록 줄은 숨김`);
      assert.doesNotMatch(await page.locator("main").innerText(), /헬스 기록|진행 중|\d주차 [AB]/, `${width}: 헬스 예시 진행 값 없음`);
      assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
      await context.close();
      continue;
    }
    await opener.click();
    await page.waitForSelector(".tr-stage .tr-full");
    assert.equal(await opener.getAttribute("aria-expanded"), "true", `${width}: 펼침`);
    assert.equal(await noOverflow(page), true, `${width}: 헬스 가로 스크롤`);
    const gymText = await page.locator(".tr-gym").innerText();
    for (const gone of ["오늘 플랜의 헬스", "헬스 루틴", "러너 헬스", "이 루틴 시작", "이 프로그램 시작", "누르면", "설정에서"]) assert.ok(!gymText.includes(gone), `${width}: 헬스에 ${gone} 없음`);
    if (width === 1440) {
      await page.waitForFunction(() => { const img = document.querySelector(".tr-stage .tr-full"); return img.complete && img.naturalWidth > 0; });
      assert.ok(await page.locator(".tr-dot").count() >= 5, "몸 지도 점");
      await page.locator('.tr-dot[aria-label="종아리 보기"]').click();
      await page.waitForSelector(".tr-zimg img");
      assert.equal(await page.locator("#tr-part-title").innerText(), "종아리");
      await page.locator(".tr-inset").click();
      await page.waitForSelector(".tr-stage .tr-full");
      assert.equal(await page.locator(".tr-mtb tr").count(), 7, "동작 자세히: 같은 틀 7줄");
      await page.locator('.tr-pgs button:has-text("러너 종아리 강화")').click();
      assert.equal(await page.locator(".tr-wk button").count(), 4, "4주 프로그램");
    }
    // 루틴 [+ 오늘에 넣기]는 진짜 저장.
    await page.locator('.tr-routine button:has-text("+ 오늘에 넣기")').click();
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("근력"), DAYS_KEY);
    await axe(page, `헬스 ${width}`);
    await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  console.log(`train (${browserName}): ${SIZES.map(([w]) => w).join("·")} 화면 한 벌 · fitcheck 0 · 글자 가운데 ×${counts.center} · 44px · 13px · 훈련 줄 가림 0 ×${counts.rows} · 코랄 1 · 식단 · 표 · 서랍 · 옛 창 없음 · #id → 상세 · 담기 → 새로 고침 · /plan/ 같은 날 · 헬스 기록 · axe 0 · 콘솔 오류 0`);
} finally {
  await browser.close();
  server?.close();
}
