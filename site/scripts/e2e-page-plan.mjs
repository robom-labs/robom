// 내 플랜 판(/plan, ⑱-3 · 4 · 16 · 18) · 플랜 만들기(/plan/new)를 정적 결과(dist/static)에서 브라우저로 눌러 본다.
// 1) 11폭(⑱-15): 화면 꼴(폰 · 태블릿 세로 · 가로 · PC 3단) · 하루 3개(⑱-13) · 가로 넘침 · 겹침 · 잘림(fitcheck) · 글자 가운데 · 하단바 가림 0
// 2) 키보드로 옮기기 → 새로고침 뒤 남음 · 되돌리기 · 서랍 ＋ → 칸 · 마우스로 서랍 카드 끌어 칸에 놓기 · 폰 미리보기 같은 자료
// 3) 플랜 1차 고침: 단계 주소(?step=) · 뒤로 · 새로고침 · ✕ · Esc · 기기 저장 → 판에 플랜 블록 · 그만두기(새로고침 뒤에도) · 예시 러너 없음 · 수준 이름
// `npm run test:e2e` 가 프리렌더와 scripts/e2e.mjs 다음에 돌린다. 축 · 콘솔 오류 0.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { premiumVisible } from "./site-routes.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_PLAN_PORT ?? 4195);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");

const DAYS_KEY = "robom:days:v1";
const PLAN_KEY = "robom:plan:v2";
const SIZES = [[320, 700], [360, 780], [390, 844], [430, 932], [768, 1024], [800, 1100], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900], [1680, 1000], [1920, 1080]];
const layoutOf = (w) => (w >= 1440 ? "pc" : w >= 1024 ? "wide" : w >= 600 ? "tall" : "phone");

// 이번 주(일 ~ 토) · 오늘(한국)
const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const dayNum = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const isoOf = (n) => new Date(n * 86_400_000).toISOString().slice(0, 10);
const sunday = isoOf(dayNum(today) - new Date(`${today}T00:00:00Z`).getUTCDay());
const other = today === sunday ? isoOf(dayNum(sunday) + 1) : sunday; // 같은 주 다른 날
const tempo = { mode: "run", kind: "tempo", min: 30, steps: [{ kind: "jog", min: 5, effort: 1 }, { kind: "tempo", min: 20, effort: 3 }, { kind: "jog", min: 5, effort: 1 }], source: "fit" };
const SEED = JSON.stringify({
  v: 1,
  lines: [
    { id: "l-today", date: today, slot: null, updatedAt: 1, blocks: [
      { id: "b-tempo", kind: "run", title: "템포런", min: 30, workout: tempo },
      { id: "b-gym", kind: "strength", title: "근력 10분", min: 15, moves: [{ moveId: "squat", reps: 12, sets: 2, restSec: 45 }] },
      { id: "b-cool", kind: "cooldown", title: "마무리 5분", min: 5 },
    ] },
    { id: "l-other", date: other, slot: null, updatedAt: 1, blocks: [{ id: "b-easy", kind: "run", title: "이지런", min: 40, workout: { ...tempo, kind: "easy", min: 40, steps: [{ kind: "easy", min: 40, effort: 1 }] } }] },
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
  return response;
}
async function openBoard(page) {
  const response = await open(page, "/plan/");
  await page.locator(".pd-grid").waitFor();
  return response;
}
/** 겹침: 누르는 것 · 칩 · 카드끼리 1px 넘게 겹치면 안 됨(안팎 관계는 빼고). */
const overlaps = (page) => page.evaluate(() => {
  const sel = ".pd-chip, .pd-day-h, .pd-more, .pd-row, .pd-btn, .pd-seg, .pd-icon, .pd-tab, .pd-card, .pd-time, .pd-add, .pd-strip-d, .pd-prow, .pd-day-f, .pd-slot";
  const els = [...document.querySelectorAll(sel)].filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden"; });
  const out = [];
  for (let i = 0; i < els.length; i += 1) {
    const a = els[i].getBoundingClientRect();
    for (let j = i + 1; j < els.length; j += 1) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const b = els[j].getBoundingClientRect();
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) out.push(`${els[i].className} × ${els[j].className}`);
    }
  }
  return out.slice(0, 5);
});
/** 글자 가운데: 칩 · 단추 안 글자 묶음의 가운데가 상자 가운데와 1.5px 안. */
const offCenter = (page) => page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll(".pd-chip-t, .pd-day-h, .pd-btn, .pd-seg, .pd-time, .pd-tab, .pd-more, .pd-day-f, .pd-phone-start")) {
    const box = el.getBoundingClientRect();
    if (!box.width || getComputedStyle(el).visibility === "hidden") continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect();
    if (!text.width) continue;
    const dx = Math.abs(text.left + text.width / 2 - (box.left + box.width / 2));
    if (dx > 1.5) out.push(`${el.className} "${el.textContent}" ${dx.toFixed(1)}px`);
  }
  return out.slice(0, 5);
});
/** 하단바 · ＋ 가 블록 줄을 덮지 않음: 줄마다 화면 가운데로 굴려 그 점이 줄 안인지 + ＋ 는 하단바 위 + 쪽 끝까지 굴리면 마지막 줄이 하단바 위. */
const covered = (page) => page.evaluate(async () => {
  const out = [];
  const frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  for (const row of document.querySelectorAll(".pd-line .pd-row, .pd-line .pd-foot, .pd-day, .pd-strip-d")) {
    row.scrollIntoView({ block: "center" });
    await frame();
    const r = row.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 20));
    if (!hit || !row.contains(hit)) out.push(`${row.className} ← ${hit?.className ?? "없음"}`);
  }
  const tabs = document.querySelector(".sh-tabs");
  const tabsTop = tabs && getComputedStyle(tabs).display !== "none" ? tabs.getBoundingClientRect().top : innerHeight;
  const fab = document.querySelector(".pd-fab")?.getBoundingClientRect();
  if (fab && fab.bottom > tabsTop + 0.5) out.push("＋ 가 하단바에 걸림");
  window.scrollTo(0, document.documentElement.scrollHeight);
  await frame();
  const last = [...document.querySelectorAll("main *")].filter((el) => el.getBoundingClientRect().height > 0).at(-1)?.getBoundingClientRect();
  if (last && last.bottom > tabsTop + 0.5) out.push("쪽 끝이 하단바 밑");
  window.scrollTo(0, 0);
  return out;
});
async function fit(page, name) {
  await page.evaluate(fitSource);
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector(".pd")).filter((item) => item.type !== "cover"));
  assert.deepEqual(found, [], `${name} 글자 맞춤: ${JSON.stringify(found.slice(0, 5))}`);
}
const todayCount = (page, layout) => (layout === "phone" ? page.locator(".pd-line .pd-row").count() : page.locator(".pd-day[data-today] .pd-cell > .drag-row").count());

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function newPage(width, height, { seed = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(context);
  // 처음 한 번만 심어요(새로고침 뒤에는 고친 값이 남아야 하니까).
  if (seed) await context.addInitScript(([key, value]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, value); } catch { /* 없음 */ } }, [DAYS_KEY, SEED]);
  const page = await context.newPage();
  const errors = [];
  // 오류 글 뒤에 그 요청 주소를 붙여요(거르는 것 없음 — 알려 주기만). 400 넘는 응답은 따로 모아 오류 단언 글에 같이 보여요.
  const http = [];
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.location()?.url ? `${message.text()} @ ${message.location().url}` : message.text()); });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => { if (response.status() >= 400) http.push(`${response.status()} ${response.url()}`); });
  return { context, page, errors, http };
}

try {
  // ── 1) 11폭 화면 꼴 · 하루 3개 · 겹침 · 잘림 · 가운데 · 하단바 ──
  for (const [width, height] of SIZES) {
    const { context, page, errors, http } = await newPage(width, height);
    const layout = layoutOf(width);
    assert.equal((await openBoard(page))?.status(), 200);
    assert.equal(await page.locator("h1").innerText(), "내 플랜");
    assert.equal(await page.locator(".pd-grid").getAttribute("data-layout"), layout, `${width}: 화면 꼴`);
    assert.equal(await page.locator(".pd-drawer").count(), layout === "pc" ? 1 : 0, `${width}: 왼쪽 서랍은 PC만`);
    assert.equal(await page.locator(".pd-phone").count(), layout === "pc" || layout === "wide" ? 1 : 0, `${width}: 폰 미리보기(폰 · 태블릿 세로 없음)`);
    assert.equal(await page.locator(".pd-week").count(), layout === "phone" ? 0 : 1, `${width}: 주간 판`);
    assert.equal(await page.locator(".pd-strip").count(), layout === "phone" ? 1 : 0, `${width}: 날짜 칩 줄`);
    assert.equal(await todayCount(page, layout), 3, `${width}: 오늘 블록 3개`);
    assert.equal(await page.locator(".pd-line .pd-row").count(), 3, `${width}: 오늘 블록 줄 3개`);
    assert.match(await page.locator(".pd-line-total").innerText(), /50\s*분/, `${width}: 하루 합계 30 + 15 + 5`);
    if (layout === "pc") {
      // 3단(⑱-15 ㄹ): 서랍 248 · 주간 판 · 폰 미리보기 304 가 다 보이고, 판은 가로로 넘치지 않아요.
      const boxes = await page.evaluate(() => [".pd-drawer", ".pd-center", ".pd-phone"].map((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { left: r.left, right: r.right, w: r.width }; }));
      assert.ok(boxes.every((box) => box.left >= 0 && box.right <= width + 0.5), `${width}: 세 칸이 화면 안 ${JSON.stringify(boxes)}`);
      assert.ok(boxes[0].right <= boxes[1].left && boxes[1].right <= boxes[2].left, `${width}: 세 칸 나란히`);
      assert.equal(Math.round(boxes[0].w), 248, `${width}: 서랍 248`);
      assert.equal(Math.round(boxes[2].w), 304, `${width}: 미리보기 304`);
      assert.equal(await page.evaluate(() => { const el = document.querySelector(".pd-week-scroll"); return el.scrollWidth <= el.clientWidth + 1; }), true, `${width}: 주간 판 가로 넘침 0`);
    }
    if (layout !== "phone") {
      const chips = page.locator(".pd-day[data-today] .pd-chip");
      for (let i = 0; i < 3; i += 1) assert.equal(await chips.nth(i).isVisible(), true, `${width}: 칩 ${i + 1} 보임`);
      const art = await chips.first().locator(".pd-art").boundingBox();
      assert.ok(art && Math.round(art.width) === 56 && Math.round(art.height) === 36, `${width}: 칩 그림 56×36`);
    }
    if (layout === "pc" || layout === "wide") {
      assert.match(await page.locator(".pd-phone-flow").innerText(), /① 템포런 30\s*분 → ② 근력 15\s*분/, `${width}: 폰 미리보기 첫 화면`);
      assert.equal(await page.locator(".pd-phone-start").isVisible(), true);
    }
    assert.equal(await page.locator(".ui-btn--primary:visible").count(), 1, `${width}: 보이는 코랄 단추 하나`);
    assert.equal(await noOverflow(page), true, `${width}: 가로 넘침`);
    assert.deepEqual(await overlaps(page), [], `${width}: 겹침`);
    assert.deepEqual(await offCenter(page), [], `${width}: 글자 가운데`);
    assert.deepEqual(await covered(page), [], `${width}: 하단바 · ＋ 가림`);
    const small = await page.evaluate(() => [...document.querySelectorAll(".pd button, .pd [role='tab'], .pd-fab")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.width < 43.5 || r.height < 43.5); }).map((el) => `${el.className} ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`));
    assert.deepEqual(small, [], `${width}: 누르는 곳 44px`);
    if (layout === "phone") {
      const minFont = await page.evaluate(() => Math.min(...[...document.querySelectorAll(".pd *")].filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getBoundingClientRect().width > 0).map((el) => parseFloat(getComputedStyle(el).fontSize))));
      assert.ok(minFont >= 13, `${width}: 폰 글자 13px 이상(${minFont})`);
    }
    // 플랜 고르기: 내 답이 없으면 추천 딱지 없이 수준 순서 + [목표 고르기]
    assert.equal(await page.locator('.plan-gask a[href="/plan/new/"]').count(), 1, `${width}: 목표 고르기`);
    assert.equal(await page.locator('.plan-gfilters button:has-text("추천")').count(), 0, `${width}: 답이 없으면 추천 없음`);
    assert.equal(await page.locator('.plan-g-tags .ui-chip:has-text("내 등급")').count(), 0, `${width}: 내 등급 딱지 0`);
    await fit(page, `/plan ${width}`);
    if (width === 1440 || width === 1920 || width === 390 || width === 820) await axe(page, `/plan ${width}`);
    // 22-P1(§65-1): 헬스 고르기는 열림이면 주차표가 있는 6개만(이름뿐인 14개 숨김) · 옛 길(paid)이면 20개.
    await page.locator('.plan-gfilters button:has-text("헬스")').click();
    assert.equal(await page.locator(".plan-gcard").count(), premiumVisible ? 20 : 6, `${width}: 헬스 고르기`);
    if (!premiumVisible) assert.equal(await page.locator(".plan-gallery .ui-pchip").count(), 0, `${width}: 헬스 고르기 프리미엄 칩 0`);
    assert.equal(await noOverflow(page), true, `${width}: 헬스 고르기 뒤 가로 넘침`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
    await context.close();
  }

  // ── 2) 옮기기 · 되돌리기 · 서랍 넣기 · 마우스 끌기 ──
  for (const [width, height] of [[1440, 900], [1180, 820], [820, 1180], [390, 844]]) {
    const { context, page, errors, http } = await newPage(width, height);
    const layout = layoutOf(width);
    await openBoard(page);
    const names = () => page.locator(".pd-line .pd-row .pd-row-t b").allInnerTexts();
    assert.deepEqual(await names(), ["템포런", "근력 10분", "마무리 5분"], `${width}: 처음 순서`);

    // 키보드: 첫 블록을 들어 한 칸 아래로 → 놓기(PC · 태블릿은 칩, 폰은 ≡ 손잡이)
    const handle = layout === "phone" ? page.locator(".pd-line .pd-row .drag-handle").first() : page.locator(".pd-day[data-today] .pd-chip").first();
    await handle.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await page.waitForFunction(() => document.querySelector(".pd-line .pd-row .pd-row-t b")?.textContent === "근력 10분");
    assert.deepEqual(await names(), ["근력 10분", "템포런", "마무리 5분"], `${width}: 키보드로 옮김`);
    if (layout === "pc" || layout === "wide") assert.match(await page.locator(".pd-phone-flow").innerText(), /① 근력 15\s*분 → ② 템포런/, `${width}: 폰 미리보기도 곧바로`);
    if (layout === "pc" || layout === "wide") assert.match(await page.locator(".pd-sync").innerText(), /이 기기에 저장됨/, `${width}: 사실대로 기기 저장`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".pd-grid").waitFor();
    assert.deepEqual(await names(), ["근력 10분", "템포런", "마무리 5분"], `${width}: 새로고침 뒤 남음`);

    // 되돌리기(5초 띠)
    await handle.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await page.waitForFunction(() => document.querySelector(".pd-line .pd-row .pd-row-t b")?.textContent === "템포런");
    await page.locator(".drag-undo:not(.pd-undo) .drag-undo-btn").click();
    await page.waitForFunction(() => document.querySelector(".pd-line .pd-row .pd-row-t b")?.textContent === "근력 10분");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".pd-grid").waitFor();
    assert.deepEqual(await names(), ["근력 10분", "템포런", "마무리 5분"], `${width}: 되돌린 것이 남음`);

    // 서랍 ＋ → 고른 날(오늘) 끝
    if (layout === "wide" || layout === "tall") await page.locator('.pd-btn--drawer').click();
    if (layout === "phone") await page.locator(".pd-fab").click();
    const drawer = page.locator(layout === "phone" ? "dialog[open]" : layout === "pc" ? ".pd-drawer" : ".pd-panel");
    await drawer.locator('.pd-tab:text-is("근력")').click();
    await drawer.locator(".pd-card").first().locator(".pd-add").click();
    await page.waitForFunction(() => document.querySelectorAll(".pd-line .pd-row").length === 4);
    if (layout !== "phone") assert.equal(await page.locator(".pd-day[data-today] .pd-more").innerText(), "+1", `${width}: 넘치면 +1`);
    if (layout === "phone") await page.keyboard.press("Escape");
    else if (layout !== "pc") await page.locator('.pd-panel [aria-label="닫기"]').click();
    assert.equal(await page.locator(".pd-panel").count(), 0, `${width}: 서랍 닫힘`);

    // 마우스 끌기: PC 서랍 카드 → 다른 날 칸
    if (layout === "pc") {
      const card = page.locator('.pd-drawer .pd-card').first();
      const before = await page.locator(`.pd-day:not([data-today]) .pd-cell`).first().locator("> .drag-row").count();
      const target = page.locator(".pd-day:not([data-today]) .pd-cell").first();
      const a = await card.boundingBox();
      const b = await target.boundingBox();
      const [tx, ty] = [b.x + b.width / 2, b.y + Math.min(b.height - 8, 30)];
      // 실패하면 무엇이 막았는지 남겨요: 끌기 상태 · 칸 테두리(data-drop) · 놓는 점 아래 요소 · 읽어 준 말 · 토스트.
      const state = () => page.evaluate(([x, y]) => {
        const cell = document.querySelector(".pd-day:not([data-today]) .pd-cell");
        const path = [];
        for (let el = document.elementFromPoint(x, y); el && path.length < 4; el = el.parentElement) path.push(`${el.tagName.toLowerCase()}.${String(el.className).trim().replace(/\s+/g, ".")}`);
        return {
          dragging: !!document.querySelector(".drag-board[data-dragging]"), ghost: !!document.querySelector(".drag-ghost"),
          drop: cell?.getAttribute("data-drop") ?? null, rows: cell?.querySelectorAll(":scope > .drag-row").length ?? -1, at: path.join(" < "),
          said: document.querySelector('.drag-board p[role="status"]')?.textContent ?? "", toast: [...document.querySelectorAll(".ui-toast")].map((el) => el.textContent).join(" | "),
          scroll: [window.scrollX, window.scrollY], point: [x, y],
        };
      }, [tx, ty]);
      const step = async (what, fn, arg) => {
        try { await page.waitForFunction(fn, arg); } catch (error) { throw new Error(`${width}: 마우스 끌기 — ${what}: ${JSON.stringify(await state())}`, { cause: error }); }
      };
      await page.mouse.move(a.x + a.width / 3, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(a.x + a.width / 3 + 20, a.y + a.height / 2 + 10, { steps: 4 });
      // 사람처럼: 카드가 들린 것을 보고 옮기고, 칸이 놓일 곳으로 밝아진 것을 보고 손을 떼요.
      await step("끌기 시작", () => !!document.querySelector(".drag-board[data-dragging] .drag-ghost"));
      await page.mouse.move(tx, ty, { steps: 12 });
      await step("칸 위", () => document.querySelector(".pd-day:not([data-today]) .pd-cell")?.getAttribute("data-drop") === "over");
      await page.mouse.up();
      await step("놓은 뒤 한 줄 더", ([n]) => document.querySelector(".pd-day:not([data-today]) .pd-cell").querySelectorAll(":scope > .drag-row").length === n + 1, [before]);
    }
    assert.equal(await noOverflow(page), true, `${width}: 넣은 뒤 가로 넘침`);
    assert.deepEqual(await overlaps(page), [], `${width}: 넣은 뒤 겹침`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
    await context.close();
  }

  // ── 3) 플랜 1차 고침: 단계 주소 · ✕ · Esc · 기기 저장 · 그만두기 · 예시 러너 · 수준 이름 ──
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const { context, page, errors, http } = await newPage(width, height, { seed: false });
    await openBoard(page);
    assert.equal(await page.locator(".pd-line .pd-row").count(), 0, `${width}: 빈 판`);
    await page.locator('.ui-head a:has-text("플랜 시작하기")').click();
    await page.waitForURL(/\/plan\/new\/\?step=1/);
    await page.locator(".plan-go").waitFor();
    assert.equal(await page.locator('.plan-go-opt b:text-is("처음")').count(), 0, "옛 수준 이름 없음");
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
    await page.locator(".pd-grid").waitFor();
    await page.waitForFunction(() => /10K/.test(document.querySelector(".pd-head-meta")?.textContent ?? ""));
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), PLAN_KEY);
    await page.locator('.plan-gfilters button:has-text("추천")').waitFor();
    assert.equal(await page.locator(".plan-gask").count(), 0, `${width}: 내 답이 있으면 추천`);
    assert.equal(stored?.v, 2, `${width}: 기기 플랜 저장`);
    const programBlocks = await page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? "{}").lines ?? []).flatMap((line) => line.blocks).filter((block) => block.program).length, DAYS_KEY);
    const thisWeek = stored.plan.weeks.find((week) => week.sunday === sunday)?.sessions.length ?? 0;
    assert.equal(programBlocks, thisWeek, `${width}: 이번 주 플랜 훈련이 판에 들어감`);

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
    await page.waitForFunction(() => /5K/.test(document.querySelector(".pd-head-meta")?.textContent ?? ""));

    // 그만두기 → 새로고침 뒤에도 없음, 플랜 블록도 빠짐
    await page.locator('.ui-head button:has-text("그만두기")').click();
    await page.locator('dialog[open] button.pd-quit-go').click();
    await page.locator('.ui-head a:has-text("플랜 시작하기")').waitFor();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".pd-grid").waitFor();
    assert.equal(await page.locator('.ui-head button:has-text("그만두기")').count(), 0, `${width}: 그만둔 뒤 새로고침`);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), PLAN_KEY), null);
    assert.equal(await page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? "{}").lines ?? []).flatMap((line) => line.blocks).filter((block) => block.program).length, DAYS_KEY), 0, `${width}: 플랜 블록 빠짐`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
    await context.close();
  }
  console.log("plan e2e: 11폭 화면 꼴 · 하루 3개 · 겹침 · 잘림 · 가운데 · 하단바 0 · 키보드 옮기기 → 새로고침 · 되돌리기 · 서랍 ＋ · 마우스 끌기 · 단계 주소 · ✕ · Esc · 기기 저장 · 그만두기 · axe 0 · console error 0");
} finally {
  await browser.close();
  server?.close();
}
