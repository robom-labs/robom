// 내 플랜(/plan, 12/20 다섯째 판 · 2주 달력) · 플랜 만들기(/plan/new)를 정적 결과(dist/static)에서 브라우저로 눌러 본다.
// 1) 13폭: 폭에 맞는 화면 한 벌(PC 1180~ · 태블릿 768~1179 · 모바일 ~767) · 이번 주 일곱 칸(모바일은 일곱 줄) · 하루에 러닝 + 근력 ·
//    가로 넘침 · 겹침 · 잘림(fitcheck) · 글자 가운데 · 하단바 · 오늘 띠 가림 0 · 옛 판(서랍 · 플랜 모음 · 폰 ＋) 없음
// 2) 키보드만으로 내일에 담기 → 새로고침 뒤 남음 · /train/ 과 같은 자료
// 3) 플랜 만들기: 단계 주소(?step=) · 뒤로 · 새로고침 · ✕ · Esc · 기기 저장 → 프로그램 탭에 그 프로그램 · 달력 자료에는 안 섞임 · 그만두기(새로고침 뒤에도) · 예시 러너 없음 · 수준 이름
// 4) 일곱 요일: 오늘이 일 ~ 토 어느 날이어도 이번 주(일~토) 일곱 날이 접힘 없이 보이고, 남은 날마다 바로 담김
// E2E_DAY=2026-12-27 처럼 주면 이 시험 전체를 그날로 돌린다(기본은 진짜 오늘).
// 담기 · 끌기 · 되돌리기 · 프로그램 등록은 e2e-page-train-week.mjs 가 본다.
// `npm run test:e2e` 가 프리렌더와 scripts/e2e.mjs 다음에 돌린다. 축 · 콘솔 오류 0.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_PLAN_PORT ?? 4195);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");

const DAYS_KEY = "robom:days:v1";
const PLAN_KEY = "robom:plan:v2";
const SIZES = [[320, 700], [360, 780], [390, 844], [430, 932], [768, 1024], [800, 1100], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900], [1680, 1000], [1920, 1080]];
const deviceOf = (w) => (w >= 1180 ? "pc" : w >= 768 ? "tablet" : "mobile");
/** 옛 판(⑱-3 · 4)의 조각: 하나도 남아 있으면 안 됨. */
const GONE = ".pd, .pd-grid, .pd-drawer, .pd-fab, .pd-line, .pd-phone, .plan-gallery, .plan-gfilters, .plan-gcard";

// 이번 주(일 ~ 토) · 오늘(한국)
const FIXED = process.env.E2E_DAY ? Date.parse(`${process.env.E2E_DAY}T12:00:00+09:00`) : null;
const today = new Date((FIXED ?? Date.now()) + 9 * 3_600_000).toISOString().slice(0, 10);
const dayNum = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const isoOf = (n) => new Date(n * 86_400_000).toISOString().slice(0, 10);
const sunday = isoOf(dayNum(today) - new Date(`${today}T00:00:00Z`).getUTCDay());
const week = Array.from({ length: 7 }, (_, index) => isoOf(dayNum(sunday) + index));
// 내일은 늘 비워 둬요(키보드로 내일에 담아 봐요) — 일요일에는 모레에 심어요.
// PC(시안 2판 PcA)는 월요일부터 · 휴대폰 · 태블릿은 일요일부터 → 다른 날은 두 주에 다 있는 날로.
const monday = isoOf(dayNum(today) - ((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
const pcWeek = Array.from({ length: 7 }, (_, index) => isoOf(dayNum(monday) + index));
const inBoth = (iso) => week.includes(iso) && pcWeek.includes(iso) && iso !== today && iso !== isoOf(dayNum(today) + 1);
const other = [2, -1, 3, -2, 4, -3].map((step) => isoOf(dayNum(today) + step)).find(inBoth) ?? (today === sunday ? week[2] : sunday); // 같은 주 다른 날
const tomorrow = isoOf(dayNum(today) + 1);
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const labelOf = (iso) => `${WD[new Date(`${iso}T00:00:00Z`).getUTCDay()]} ${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
const run = (id, title, kind, min, steps) => ({ id, kind: "run", title, min, workout: { mode: "run", kind, min, steps, source: "custom" } });
const SEED = JSON.stringify({
  v: 1,
  lines: [
    { id: "l-today", date: today, slot: null, updatedAt: 1, blocks: [
      run("b-tempo", "20분 템포런", "tempo", 40, [{ kind: "warmup", min: 10, effort: 1 }, { kind: "tempo", min: 20, effort: 2 }, { kind: "cooldown", min: 10, effort: 1 }]),
      { id: "b-gym", kind: "strength", title: "코어", min: 10, routineId: "tw:coreA", moves: [{ moveId: "plank", sec: 40, sets: 2, restSec: 20 }, { moveId: "dead-bug", reps: 8, sets: 2, restSec: 20 }] },
    ] },
    { id: "l-other", date: other, slot: null, updatedAt: 1, blocks: [run("b-easy", "40분 이지런", "easy", 40, [{ kind: "easy", min: 40, effort: 1 }])] },
  ],
  gone: [], mine: [], undo: null,
});

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.waitForTimeout(400);
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const button = document.querySelector("main button, .sh-page button"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
  return response;
}
const tabs = (page) => page.getByRole("tablist", { name: "훈련" });
async function openBoard(page, path = "/plan/") {
  const response = await open(page, path);
  await tabs(page).waitFor();
  return response;
}
/** 그날 칸에 표를 붙여 찾는다: 놓는 곳(data-tw-drop) 가운데 큰 것, 지난날은 이름("화 12/22"). */
async function markDays(page, dates) {
  return page.evaluate((list) => {
    const area = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
    const big = (els) => [...els].filter((el) => area(el) > 0).sort((a, b) => area(b) - area(a))[0];
    document.querySelectorAll("[data-e2e-day]").forEach((el) => el.removeAttribute("data-e2e-day"));
    return list.map(([iso, label]) => {
      const el = big(document.querySelectorAll(`main [data-tw-drop="${iso}"]`))
        ?? big([...document.querySelectorAll("main *")].filter((node) => Object.values(node.dataset).includes(iso)))
        ?? big([...document.querySelectorAll("main [aria-label]")].filter((node) => node.getAttribute("aria-label").startsWith(label)));
      el?.setAttribute("data-e2e-day", iso);
      const r = el?.getBoundingClientRect();
      return r ? { iso, x: r.x, y: r.y, w: r.width, h: r.height } : { iso };
    });
  }, dates.map((iso) => [iso, labelOf(iso)]));
}
/** 겹침: 누르는 것끼리 1px 넘게 겹치면 안 됨(안팎 관계 · 화면에 떠 있는 띠는 빼고). */
const overlaps = (page) => page.evaluate(() => {
  const floats = (el) => { for (let up = el; up && up !== document.body; up = up.parentElement) if (["fixed", "sticky"].includes(getComputedStyle(up).position)) return true; return false; };
  const els = [...document.querySelectorAll("main button, main a[href], main [role=switch], main [role=tab]")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !floats(el); });
  const name = (el) => (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 20);
  const out = [];
  for (let i = 0; i < els.length; i += 1) {
    const a = els[i].getBoundingClientRect();
    for (let j = i + 1; j < els.length; j += 1) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const b = els[j].getBoundingClientRect();
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) out.push(`${name(els[i])} × ${name(els[j])} (${x.toFixed(0)}×${y.toFixed(0)})`);
    }
  }
  return out.slice(0, 5);
});
/** 글자 가운데: 가운데로 맞추는 단추(글자만 든 것)의 글자가 상자 가운데와 1.5px 안. */
const offCenter = (page) => page.evaluate(() => {
  const out = [];
  let seen = 0;
  for (const el of document.querySelectorAll("main button, main a[href]")) {
    const box = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (!box.width || cs.visibility === "hidden" || el.children.length || !el.textContent.trim()) continue;
    if (!(cs.display.includes("flex") ? cs.justifyContent === "center" : cs.textAlign === "center")) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect();
    if (!text.width) continue;
    seen += 1;
    const dx = Math.abs(text.left + text.width / 2 - (box.left + box.width / 2));
    if (dx > 1.5) out.push(`${el.className} "${el.textContent}" ${dx.toFixed(1)}px`);
  }
  return { seen, out: out.slice(0, 5) };
});
/** 하단바 · 오늘 띠가 달력 칸을 덮지 않음: 칸마다 화면 가운데로 굴려 그 점이 칸 안인지 + 쪽 끝까지 굴리면 마지막 줄이 떠 있는 띠 위. */
const covered = (page) => page.evaluate(async () => {
  const out = [];
  const frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  for (const cell of document.querySelectorAll("[data-e2e-day]")) {
    cell.scrollIntoView({ block: "center" });
    await frame();
    const r = cell.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 24));
    if (!hit || !cell.contains(hit)) out.push(`${cell.dataset.e2eDay} ← ${hit?.className ?? "없음"}`);
  }
  const floating = [...document.querySelectorAll("body *")].filter((el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.position === "fixed" && cs.visibility !== "hidden" && r.width > innerWidth * 0.6 && r.height > 0 && r.height < innerHeight / 2 && r.bottom > innerHeight - 160; });
  window.scrollTo(0, document.documentElement.scrollHeight);
  await frame();
  const top = Math.min(innerHeight, ...floating.map((el) => el.getBoundingClientRect().top));
  const last = Math.max(0, ...[...document.querySelectorAll("main button, main a[href]")].filter((el) => !floating.some((bar) => bar.contains(el)) && el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility !== "hidden").map((el) => el.getBoundingClientRect().bottom));
  if (last > top + 0.5) out.push(`쪽 끝이 떠 있는 띠 밑(${last.toFixed(0)} > ${top.toFixed(0)})`);
  window.scrollTo(0, 0);
  return out;
});
/** 글자 맞춤(scripts/lib/fitcheck.js): 떠 있는 띠가 본문을 덮지 않게 쪽 전체 높이로 늘려서 main 안을 잰다(거르는 것 없음). */
async function fit(page, name) {
  await page.evaluate(() => document.fonts?.ready);
  const size = page.viewportSize();
  let full = size.height;
  for (let i = 0; i < 3; i += 1) {
    const next = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
    if (next <= full) break;
    full = next;
    await page.setViewportSize({ width: size.width, height: full });
    await page.waitForTimeout(300);
  }
  await page.evaluate(fitSource);
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector("main")));
  if (full > size.height) { await page.setViewportSize(size); await page.waitForTimeout(150); }
  assert.deepEqual(found, [], `${name} 글자 맞춤: ${JSON.stringify(found.slice(0, 5))}`);
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function newPage(width, height, { seed = true, at = FIXED, days = SEED } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  if (at !== null) await context.clock.install({ time: at });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(context);
  // 처음 한 번만 심어요(새로고침 뒤에는 고친 값이 남아야 하니까).
  if (seed) await context.addInitScript(([key, value]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, value); } catch { /* 없음 */ } }, [DAYS_KEY, days]);
  const page = await context.newPage();
  const errors = [];
  // 오류 글 뒤에 그 요청 주소를 붙여요(거르는 것 없음 — 알려 주기만). 400 넘는 응답은 따로 모아 오류 단언 글에 같이 보여요.
  const http = [];
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.location()?.url ? `${message.text()} @ ${message.location().url}` : message.text()); });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => { if (response.status() >= 400) http.push(`${response.status()} ${response.url()}`); });
  return { context, page, errors, http };
}
const store = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? "null"), key);
const titlesOn = async (page, date) => ((await store(page, DAYS_KEY))?.lines ?? []).filter((line) => line.date === date).flatMap((line) => line.blocks).filter((block) => !block.suggested).map((block) => block.title);
const programBlocks = async (page) => ((await store(page, DAYS_KEY))?.lines ?? []).flatMap((line) => line.blocks).filter((block) => block.program).length;
/** 탭을 열고 그 안 글이 want 에 맞을 때까지. */
async function programTab(page, want, name) {
  await tabs(page).getByRole("tab", { name: "프로그램", exact: true }).click();
  await page.waitForFunction((source) => new RegExp(source).test(document.querySelector("main")?.innerText ?? ""), want.source, { timeout: 10_000 }).catch(async () => assert.fail(`${name}: 프로그램 탭에 ${want} 없음 — ${(await page.locator("main").innerText()).replace(/\s+/g, " ").slice(0, 300)}`));
}
/** 날짜 칸의 글. 이름이 두 줄로 나뉘면 사파리 innerText 는 사이 빈칸을 지워요 → textContent 로 읽어요. */
const dayText = async (page, iso) => ((await page.locator(`[data-e2e-day="${iso}"]`).textContent()) ?? "").replace(/\s+/g, " ");
const visibleButton = (page, name) => page.locator("main").getByRole("button", { name, exact: true }).filter({ visible: true });

try {
  // ── 1) 13폭 화면 꼴 · 일곱 칸 · 하루에 러닝 + 근력 · 겹침 · 잘림 · 가운데 · 하단바 · 오늘 띠 ──
  for (const [width, height] of SIZES) {
    const { context, page, errors, http } = await newPage(width, height);
    const device = deviceOf(width);
    assert.equal((await openBoard(page))?.status(), 200);
    assert.equal(await page.locator("h1").innerText(), "내 플랜");
    assert.deepEqual(await page.locator("[data-tw-device]").evaluateAll((els) => els.map((el) => el.dataset.twDevice)), [device], `${width}: 폭에 맞는 화면 한 벌만`);
    assert.deepEqual(await tabs(page).getByRole("tab").allInnerTexts(), ["내 플랜", "러닝", "근력", "프로그램"], `${width}: 탭 넷(식단 없음)`);
    assert.equal((await tabs(page).locator('[aria-selected="true"]').innerText()).trim(), "내 플랜", `${width}: /plan/ 은 내 플랜이 먼저`);
    assert.equal(await page.locator(GONE).count(), 0, `${width}: 옛 판 없음`);
    // PC 달력은 월요일부터 한 줄이고 담는 칸은 이번 주 일요일부터예요. 일요일에는 그 줄의 월~토가 지난주라 날짜만 있어요 → 줄은 아래에서 따로 재고, 담는 칸은 「일곱 요일」 시험이 열네 날을 다 봐요.
    const days = await markDays(page, device === "pc" ? pcWeek.filter((iso) => iso >= sunday) : week.filter((iso) => iso >= today || iso === other)); // 폰 · 태블릿은 지난 빈 날을 접어 둬요
    assert.deepEqual(days.filter((day) => day.w === undefined).map((day) => day.iso), [], `${width}: 이번 주 일곱 칸`);
    const spread = (values) => Math.max(...values) - Math.min(...values);
    if (device !== "pc") { // 시안 2판 TrainA: 휴대폰 · 태블릿 내 플랜은 같은 세로 줄. 오늘이 맨 위 큰 칸, 나머지는 날짜 차례(PlanV3 rest) → 다른 날이 지난 날인 요일(금 · 토)에도 맞게
      const lined = [...days.filter((day) => day.iso === today), ...days.filter((day) => day.iso !== today)];
      assert.ok(spread(days.map((day) => day.x)) <= 1 && lined.every((day, index) => !index || day.y >= lined[index - 1].y + lined[index - 1].h - 1), `${width}: 오늘 다음 나머지 날이 차례로 ${JSON.stringify(lined)}`);
    } else {
      const line = await page.locator(`.tp3-row:has([data-date="${today}"]) .twp-days > *`).evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { n: Number(el.innerText.match(/\d+/)?.[0]), x: r.x, y: r.y, w: r.width }; }));
      assert.deepEqual(line.map((slot) => slot.n), pcWeek.map((iso) => Number(iso.slice(8))), `${width}: 오늘 줄은 월~일 일곱 날`);
      assert.ok(line.every((slot, index) => !index || slot.x >= line[index - 1].x + line[index - 1].w - 1) && spread(line.map((slot) => slot.y)) <= 1, `${width}: 월~일 일곱 칸이 한 줄로 ${JSON.stringify(line)}`);
      assert.ok(spread(line.map((slot) => slot.w)) <= 2, `${width}: 일곱 칸 너비 같음 ${JSON.stringify(line.map((slot) => slot.w))}`);
      assert.ok(line.every((slot) => slot.x >= -0.5 && slot.x + slot.w <= width + 0.5), `${width}: 일곱 칸이 화면 안`);
      if (!days.some((day) => day.iso === other)) await markDays(page, [...days.map((day) => day.iso), other]); // 일요일: 다른 날은 다음 줄에
    }
    const todayText = await dayText(page, today);
    assert.match(todayText, /\d+분\s*템포런|템포런\s*\d+분/, `${width}: 오늘 칸에 러닝(시안 TrainA: 몸풀기까지 더한 전체 분)`);
    assert.match(todayText, device !== "pc" ? /근력/ : /코어/, `${width}: 오늘 칸에 근력(휴대폰 시안 TrainA: 이름 옆 「+ 근력」)`);
    assert.match(await dayText(page, other), /\d+\s*분?\s*이지런|안 함\s*이지런\s*\d+\s*분/, `${width}: 다른 날 러닝(320 은 「분」 없이 숫자만)`);
    assert.equal(await noOverflow(page), true, `${width}: 가로 넘침`);
    assert.deepEqual(await overlaps(page), [], `${width}: 겹침`);
    const centers = await offCenter(page);
    assert.deepEqual(centers.out, [], `${width}: 글자 가운데`);
    assert.ok(centers.seen >= 1, `${width}: 가운데를 잰 단추 ${centers.seen}`);
    assert.deepEqual(await covered(page), [], `${width}: 하단바 · 오늘 띠 가림`);
    await fit(page, `${width}`);
    if ([320, 390, 820, 1440, 1920].includes(width)) await axe(page, `/plan ${width}`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
    await context.close();
  }

  // ── 2) 키보드만으로 내일에 담기 → 새로고침 뒤 남음 · /train/ 과 같은 자료 ──
  for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]]) {
    const { context, page, errors, http } = await newPage(width, height);
    await openBoard(page);
    if (dayNum(tomorrow) > dayNum(week[6]) && deviceOf(width) !== "pc") await visibleButton(page, /^(다음 주|뒤 주)$/).first().press("Enter"); // 토요일에는 내일이 다음 주
    await markDays(page, [tomorrow]);
    const had = await titlesOn(page, tomorrow);
    const add = page.locator(`[data-e2e-day="${tomorrow}"]`).getByRole("button", { name: /(담기|넣기)$/ }).filter({ visible: true }).first();
    await add.focus();
    await page.keyboard.press("Enter");
    const picker = page.locator('[role="dialog"], .twt-drawer').filter({ visible: true }).first();
    await picker.waitFor();
    const pick = picker.getByRole("button", { name: /템포런(.*담기)?$/ }).filter({ visible: true }).first(); // 폰 · 태블릿(TrainA 고르기 판)은 이름 칸
    await pick.focus();
    assert.equal(await pick.evaluate((el) => document.activeElement === el), true, `${width}: 고르기 판 단추에 초점`);
    await page.keyboard.press("Enter");
    await page.waitForFunction(([key, date]) => (JSON.parse(localStorage.getItem(key) || "null")?.lines ?? []).some((line) => line.date === date && line.blocks.some((block) => /템포런/.test(block.title))), [DAYS_KEY, tomorrow]);
    const now = await titlesOn(page, tomorrow);
    assert.equal(now.filter((title) => /템포런|이지런/.test(title)).length, 1, `${width}: 하루에 러닝 하나(전 ${had} → 뒤 ${now})`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await tabs(page).waitFor();
    assert.deepEqual(await titlesOn(page, tomorrow), now, `${width}: 새로고침 뒤 남음`);
    // 러닝 화면(/train/)의 내 플랜 탭도 같은 자료
    await openBoard(page, "/train/");
    await tabs(page).getByRole("tab", { name: "내 플랜", exact: true }).click();
    await markDays(page, [today]);
    assert.match(await dayText(page, today), /(\d+분\s*템포런|템포런\s*\d+분)[\s\S]*(코어|근력)/, `${width}: /train/ 에서도 같은 오늘`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
    await context.close();
  }

  // ── 2-1) 일곱 요일 모두: 이번 주(일~토) 일곱 날이 접힘 없이 하나씩 · 남은 빈 날마다 [넣기] · 지난주 못 한 훈련은 지난주에만 · 내일 담기 ──
  const nowSunday = Date.parse("2026-12-20T12:00:00+09:00"); // 정한 주(12/20 일 ~ 12/26 토): 진짜 오늘이 무슨 요일이든 똑같이 본다
  for (const [width, height] of [[320, 700], [820, 1180], [1024, 768], [1280, 800]]) for (let weekday = 0; weekday < 7; weekday += 1) {
    const at = nowSunday + weekday * 86_400_000;
    const isoAt = (by) => new Date(nowSunday + by * 86_400_000 + 9 * 3_600_000).toISOString().slice(0, 10);
    const name = `${width} ${WD[weekday]}요일`;
    const easy = (by) => ({ id: `l-${by}`, date: isoAt(by), slot: null, updatedAt: 1, blocks: [run(`b-${by}`, "40분 이지런", "easy", 40, [{ kind: "easy", min: 40, effort: 1 }])] });
    // 지난주 토요일(못 함)과 이번 주 일요일(일요일이면 오늘 것, 아니면 못 함)에만 심어요.
    const days = JSON.stringify({ v: 1, lines: [easy(-1), easy(0)], gone: [], mine: [], undo: null });
    const { context, page, errors, http } = await newPage(width, height, { at, days });
    await openBoard(page);
    if (deviceOf(width) === "pc") {
      // PC: 이번 주 일요일부터 다음 주 토요일까지 열네 칸이 접힘 없이 보이고, 오늘부터는 칸마다 [담기]
      const cells = await page.locator(".tp3 [data-date]").evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height > 0).map((el) => ({ iso: el.dataset.date, add: Boolean(el.querySelector('button[aria-label$="훈련 담기"]')) })));
      const two = Array.from({ length: 14 }, (_, by) => isoAt(by));
      assert.deepEqual(cells.map((one) => one.iso), two, `${name}: 두 주 열네 칸`);
      assert.deepEqual(cells.filter((one) => one.add).map((one) => one.iso), two.slice(weekday), `${name}: 오늘부터 칸마다 담기`);
      assert.deepEqual(errors, [], `${name}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
      await context.close();
      continue;
    }
    const plan = page.locator(".t3p");
    const dates = await plan.locator("[data-date]").evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height > 0).map((el) => ({ iso: el.dataset.date, late: el.classList.contains("t3p-miss") })));
    const thisWeek = Array.from({ length: 7 }, (_, by) => isoAt(by));
    const order = [thisWeek[weekday], ...thisWeek.filter((_, by) => by !== weekday)];
    assert.deepEqual(dates.filter((row) => !row.late).map((row) => row.iso), order, `${name}: 오늘 다음 이번 주 나머지 여섯 날이 접힘 없이 하나씩`);
    assert.deepEqual(dates.filter((row) => row.late).map((row) => row.iso), [isoAt(-1)], `${name}: 지난주 못 한 훈련은 지난주 것만`);
    const openDays = thisWeek.filter((_, by) => by > weekday);
    const addable = await plan.locator("li[data-date]").filter({ has: page.locator(".t3p-add") }).evaluateAll((els) => els.map((el) => el.dataset.date));
    assert.deepEqual(addable, openDays, `${name}: 남은 날마다 [넣기]`);
    // 다음 주는 접혀 있고, 펴면 다음 일~토 일곱 날
    if (weekday < 6) {
      await plan.locator(`li[data-date="${isoAt(6)}"] .t3p-add`).click(); // 이번 주 토요일에 바로 담기
      const picker = page.locator('[role="dialog"]').filter({ visible: true }).first();
      await picker.waitFor();
      const seen = await picker.evaluate((el) => { const r = el.getBoundingClientRect(); const side = document.querySelector(".sh-side")?.getBoundingClientRect(); return { top: r.top >= 0, bottom: r.bottom <= innerHeight + 0.5, side: r.left >= (side && side.height > innerHeight / 2 ? side.right : 0) - 0.5 }; });
      assert.deepEqual(seen, { top: true, bottom: true, side: true }, `${name}: 고르기 판이 화면 안(왼쪽 메뉴에 안 가림)`);
      await picker.getByRole("button", { name: /템포런$/ }).filter({ visible: true }).first().click();
      await page.waitForFunction(([key, date]) => (JSON.parse(localStorage.getItem(key) || "null")?.lines ?? []).some((line) => line.date === date && line.blocks.some((block) => /템포런/.test(block.title))), [DAYS_KEY, isoAt(6)]);
      assert.match(((await plan.locator(`li[data-date="${isoAt(6)}"]`).textContent()) ?? "").replace(/\s+/g, " "), /템포런/, `${name}: 담은 토요일 줄에 템포런`);
    }
    await plan.getByRole("button", { name: "다음 주", exact: true }).click();
    const nextDates = await plan.locator("ol.t3p-days").last().locator("li[data-date]").evaluateAll((els) => els.map((el) => el.dataset.date));
    assert.deepEqual(nextDates, Array.from({ length: 7 }, (_, by) => isoAt(7 + by)), `${name}: 다음 주 일곱 날(일~토)`);
    await plan.locator(`li[data-date="${isoAt(13)}"] .t3p-add`).click(); // 쪽이 길어져도 판은 화면 안에
    const late = await page.locator('[role="dialog"]').filter({ visible: true }).first().evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 0.5; });
    assert.equal(late, true, `${name}: 다음 주를 편 뒤에도 고르기 판이 화면 안`);
    assert.deepEqual(errors, [], `${name}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
    await context.close();
  }

  // ── 3) 플랜 만들기: 단계 주소 · ✕ · Esc · 기기 저장 → 프로그램 탭 · 그만두기 · 예시 러너 · 수준 이름 ──
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const { context, page, errors, http } = await newPage(width, height, { seed: false });
    // 옛 주소는 훈련 › 프로그램으로 넘겨요(아래 4). 여기서는 넘김만 멈추고 남겨 둔 옛 화면을 봐요.
    await context.addInitScript({ content: "window.__robomStay = true;" });
    await open(page, "/plan/new/?step=1");
    await page.locator(".plan-go").waitFor();
    assert.equal(await page.locator('.plan-go-opt b:text-is("처음")').count(), 0, "옛 수준 이름 없음");
    await page.waitForFunction(() => Object.keys(document.querySelector(".plan-go-opt") ?? {}).some((key) => key.startsWith("__react")));
    await page.locator('.plan-go-opt:has(b:text-is("10K"))').click();
    await page.waitForURL(/step=2&dist=10K/);
    assert.deepEqual(await page.locator(".plan-go-opt b").allInnerTexts(), ["입문", "초급", "중급", "고급"], `${width}: 수준 이름 한 벌`);
    await page.locator('.plan-go-opt:has(b:text-is("초급"))').click();
    await page.waitForURL(/step=3/);
    await page.evaluate(() => { window.__planStay = 1; });
    await page.goBack();
    await page.waitForURL(/step=2/);
    await page.waitForFunction(() => document.querySelector("#plan-go-q")?.textContent === "지금 얼마나 달려요?");
    assert.equal(await page.locator("#plan-go-q").innerText(), "지금 얼마나 달려요?", `${width}: 뒤로 = 앞 단계`);
    assert.equal(await page.evaluate(() => window.__planStay), 1, `${width}: 뒤로 = 같은 쪽 안에서(라우터 .rsc 요청 → 404 · 새로 읽기 없음)`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#plan-go-q").waitFor();
    assert.equal(await page.locator("#plan-go-q").innerText(), "지금 얼마나 달려요?", `${width}: 새로고침해도 그 단계`);
    await page.waitForFunction(() => Object.keys(document.querySelector(".plan-go-opt") ?? {}).some((key) => key.startsWith("__react")));
    await page.locator('.plan-go-opt:has(b:text-is("초급"))').click();
    await page.waitForURL(/step=3/);
    await page.locator('.plan-go .ui-btn--primary:has-text("다음")').click();
    await page.waitForURL(/step=4/);
    assert.match(await page.locator(".plan-go-sum").innerText(), /10주/);
    if (width === 390) await axe(page, "/plan/new 시작 4단계 390");
    await page.locator('.plan-go .ui-btn--primary:has-text("오늘부터 시작하기")').click();
    await page.waitForURL(/\/plan\/$/);
    await tabs(page).waitFor();
    const stored = await store(page, PLAN_KEY);
    assert.equal(stored?.v, 2, `${width}: 기기 플랜 저장`);
    assert.equal(stored.plan.weeks.length, 10, `${width}: 열 주`);
    await programTab(page, /(\d+\s*주째[\s\S]*10K|10K[\s\S]*10주)/, `${width}`); // 폰 TrainD: 「1 주째 · 10K」
    // 폰 TrainD: 진행 중 칸의 ⋯(더 보기) 안에 [그만두기]
    if (!(await visibleButton(page, "그만두기").count())) { await page.locator("main .t3t-now").filter({ visible: true }).first().click(); await page.locator("main .t3g-more-btn").filter({ visible: true }).first().click(); }
    assert.ok(await visibleButton(page, "그만두기").count() >= 1, `${width}: 저장한 플랜 = 등록한 프로그램`);
    assert.equal(await visibleButton(page, "등록").count(), 0, `${width}: 등록한 뒤에는 고르기 화면이 아님`);
    assert.equal(await programBlocks(page), 0, `${width}: 프로그램 훈련은 내 달력 자료에 섞지 않음`);

    // 맞춤 만들기: 예시 러너 없음 · ✕ · Esc · 저장(바꾸기 창)
    await open(page, "/plan/new/");
    assert.equal(await page.locator("h1").innerText(), "맞춤 플랜 만들기");
    assert.doesNotMatch(await page.locator("main").innerText(), /피리|무료 맞춤 플랜|사용 중|저장은 새/, `${width}: 예시 러너 · 미리 보기 글 없음`);
    assert.deepEqual(await page.locator('.pn-field:has-text("지금 실력") .pn-chips .ui-chip').allInnerTexts(), ["입문", "초급", "중급", "고급"]);
    await page.keyboard.press("Escape");
    await page.waitForURL(/\/plan\/$/);
    await open(page, "/plan/new/");
    await page.locator(".pn-close").click();
    await page.waitForURL(/\/plan\/$/);
    await open(page, "/plan/new/?dist=5K&goal=none&mode=period&weeks=8&days=1,3,5&level=0&goals=finish");
    await page.waitForFunction(() => document.querySelector(".pn-prev-name")?.textContent === "5K 완주");
    await page.locator('.pn-acts button:has-text("저장하기")').click();
    const dialog = page.locator("dialog[open]");
    assert.match(await dialog.locator("h2").innerText(), /지금 플랜과 바꾸기/);
    await dialog.locator('button:has-text("지금 플랜과 바꾸기")').click();
    await page.waitForURL(/\/plan\/$/);
    await tabs(page).waitFor();
    await programTab(page, /5K[\s\S]*8주/, `${width} 바꾼 뒤`);

    // 그만두기(한 번 물음) → 새로고침 뒤에도 없음
    if (await visibleButton(page, "그만두기").count()) {
      await visibleButton(page, "그만두기").first().click();
      await page.getByText("그만둘까요?").waitFor();
      assert.ok(await store(page, PLAN_KEY), `${width}: 묻는 동안에는 그대로`);
      await visibleButton(page, "그만두기").first().click();
      await visibleButton(page, "등록").first().waitFor();
    } else {
      // 폰 TrainD: 진행 중 칸 → ⋯ → [그만두기] → 아래 판 「…를 그만둘까요」 [그만두기]
      await page.locator("main .t3t-now").filter({ visible: true }).first().click();
      await page.locator("main .t3g-more-btn").filter({ visible: true }).first().click();
      await page.locator(".t3g-menu button", { hasText: "그만두기" }).click();
      await page.getByText(/그만둘까요/).waitFor();
      assert.ok(await store(page, PLAN_KEY), `${width}: 묻는 동안에는 그대로`);
      await page.locator(".t3g-ask button", { hasText: "그만두기" }).click();
      await page.locator("main .t3t-now").waitFor({ state: "detached" });
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    await programTab(page, /등록|처음 5km/, `${width} 그만둔 뒤`);
    assert.equal(await visibleButton(page, "그만두기").count(), 0, `${width}: 그만둔 뒤 새로고침`);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), PLAN_KEY), null);
    assert.equal(await programBlocks(page), 0, `${width}: 플랜 블록 없음`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
    await context.close();
  }

  // ── 4) 대회 → 훈련 › 프로그램: 거리 · 날짜가 골라져 있고 저장해 둔 기록 · 목표로 짬 · 등록한 것이 있어도 고르기부터 · 옛 주소 넘김 ──
  const weeksTo = (iso) => Math.floor((dayNum(iso) - dayNum(sunday)) / 7) + 1;
  const { races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  const has = (race, group) => race.distances.some((item) => item.group === group);
  const goal = races.filter((race) => race.date && weeksTo(race.date) >= 8 && weeksTo(race.date) <= 12 && has(race, "half") && has(race, "10k"))[0];
  assert.ok(goal, "8~12주 뒤 하프 · 10K 대회");
  for (const [width, height] of [[1440, 900], [820, 1180], [390, 664], [320, 640]]) {
    const { context, page, errors, http } = await newPage(width, height, { seed: false });
    await context.addInitScript(() => { try { if (!localStorage.getItem("robom:me:v1")) { localStorage.setItem("robom:me:v1", JSON.stringify({ race: { km: 10, sec: 3120 } })); localStorage.setItem("robom:train-week:v1", JSON.stringify({ v: 1, dist: "10k", goals: { "10k": 47 }, perWeek: 4, set: true })); } } catch { /* 없음 */ } });
    const chosen = () => page.locator(".tw-prog-choose [aria-pressed=true]").filter({ visible: true }).allInnerTexts();
    await open(page, `/races/${goal.id}/`);
    await page.locator(".rd-plan-link").click();
    await page.waitForURL(/\/train\/\?race=[^#]+#program$/);
    if (width < 768) {
      // 폰 TrainD: 대회에서 넘어오면 바로 「시작할 때」 — 그 대회가 골라져 있고(D-day · 날짜), [시작] 한 번이면 진행 중.
      const race = page.locator(".t3g-race").filter({ visible: true });
      await race.waitFor();
      assert.equal(await race.getAttribute("aria-pressed"), "true", `${width}: 대회 날짜로 골라짐`);
      assert.ok((await race.innerText()).includes(goal.name), `${width}: 대회 이름`);
      assert.equal(await noOverflow(page), true, `${width}: 가로 넘침`);
      await page.locator(".t3g-wide").filter({ visible: true }).click();
      await page.locator(".t3g-now").filter({ visible: true }).waitFor();
      const { input } = await store(page, PLAN_KEY);
      assert.deepEqual([input.km, input.mode, input.raceDate], [10, "race", goal.date], `${width}: 내 기록 거리 · 대회 날짜로 저장`);
      assert.equal(new URL(page.url()).search, "", `${width}: 시작하면 주소의 대회 부탁이 지워짐`);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator("main .t3t-now").filter({ visible: true }).waitFor();
      assert.deepEqual(errors, [], `${width}: 대회 → 프로그램 콘솔 오류 ${JSON.stringify(http)}`);
      await context.close();
      continue;
    }
    await page.locator(".tw-prog-choose").filter({ visible: true }).waitFor();
    assert.equal(await tabs(page).getByRole("tab", { name: "프로그램", exact: true }).getAttribute("aria-selected"), "true", `${width}: 프로그램 탭`);
    assert.deepEqual(await chosen(), ["10K", "대회 날짜"], `${width}: 내 기록의 거리 · 그 대회 날짜가 골라져 있음`);
    const text = (await page.locator(".tw-prog-choose").filter({ visible: true }).innerText()).replace(/\s+/g, " ");
    assert.ok(text.includes(goal.name) && text.includes(`10K ${weeksTo(goal.date)}주`), `${width}: 대회 이름 · 남은 주 — ${text}`);
    assert.equal(await noOverflow(page), true, `${width}: 가로 넘침`);
    await visibleButton(page, "등록").first().click();
    await visibleButton(page, "그만두기").first().waitFor();
    const { input, plan } = await store(page, PLAN_KEY);
    assert.deepEqual([input.km, input.mode, input.raceDate, input.recent?.sec, input.goalSec, input.weekdays.length, plan.weeks.length], [10, "race", goal.date, 3120, 47 * 60, 4, weeksTo(goal.date)], `${width}: 10K 52분 · 목표 47분 · 주 4번 그대로`);
    assert.equal(new URL(page.url()).search, "", `${width}: 등록하면 주소의 대회 부탁이 지워짐`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await visibleButton(page, "그만두기").first().waitFor();
    // 같은 대회로 다시 오면 등록한 것 그대로, 옛 주소로 다른 거리를 고르고 오면 고르기부터(바꾸기 · 취소)
    await open(page, `/races/${goal.id}/`);
    await page.locator(".rd-plan-link").click();
    await page.waitForURL(/\/train\//);
    await visibleButton(page, "그만두기").first().waitFor();
    await page.goto(`${baseUrl}/plan/new/?step=2&dist=5K`, { waitUntil: "commit" });
    await page.waitForURL(/\/train\/\?step=2&dist=5K#program$/);
    await visibleButton(page, "바꾸기").first().waitFor();
    assert.equal((await chosen())[0], "5K", `${width}: 옛 주소의 거리`);
    await visibleButton(page, "취소").first().click();
    await visibleButton(page, "그만두기").first().waitFor();
    await page.goto(`${baseUrl}/plan/new/`, { waitUntil: "commit" });
    await page.waitForURL(/\/train\/#program$/);
    await visibleButton(page, "그만두기").first().waitFor();
    assert.deepEqual(errors, [], `${width}: 대회 → 프로그램 콘솔 오류 ${JSON.stringify(http)}`);
    await context.close();
  }
  console.log(`plan e2e: ${SIZES.map(([w]) => w).join("·")} 화면 한 벌 · 일곱 칸 · 러닝 + 근력 · 겹침 · 잘림 · 가운데 · 하단바 · 오늘 띠 0 · 옛 판 없음 · 키보드 담기 → 새로고침 · 단계 주소 · ✕ · Esc · 기기 저장 → 프로그램 탭 · 그만두기 · 대회 → 프로그램 · 옛 주소 넘김 · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
