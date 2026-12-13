// 플랜(/plan) · 맞춤 플랜 만들기(/plan/new)를 정적 결과(dist/static)에서 브라우저로 눌러 본다.
// 고른 날 바꾸기·날 바꾸기·건너뛰기·주간 거리·플랜 고르기·플랜 없음 화면, 만들기 폼이 미리 보기를 다시 짜는지, 저장 창, 넘침·접근성·콘솔 오류.
// `npm run test:e2e` 가 프리렌더와 scripts/e2e.mjs 다음에 돌린다.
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

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  // 칩·버튼 색 바뀜(0.12초 전환)이 끝난 뒤 잰다.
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
const toastText = (page) => page.waitForFunction(() => document.querySelector(".ui-toasts")?.textContent ?? "", null, { timeout: 5000 }).then((handle) => handle.jsonValue());

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

try {
  for (const [width, height] of [[390, 844], [834, 1112], [1440, 1000]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(s4-weather 합친 뒤)
    const page = await context.newPage();
    const errors = [];
    page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
    page.on("pageerror", (error) => errors.push(error.message));
    const phone = width < 768;

    // ── /plan ──
    assert.equal((await open(page, "/plan/"))?.status(), 200);
    assert.equal(await page.locator("h1").innerText(), "플랜");
    assert.equal(await noOverflow(page), true, `${width}: /plan 가로 스크롤`);
    assert.equal(await page.locator(".plan-pcard").count(), 3, `${width}: 진행 중 플랜 카드`);
    const send = page.locator(phone ? ".plan-send-phone" : ".plan-send-wide");
    assert.equal(await send.isVisible(), true, `${width}: 보내기 버튼`);
    assert.equal(await page.locator(".ui-btn--primary:visible").count(), 1, `${width}: 보이는 코랄 버튼 하나`);
    const box = await send.boundingBox();
    assert.ok(box && box.height >= 44, `${width}: 보내기 버튼 높이`);
    // 휴대폰은 이번 주만 보이고 펼치면 10주.
    if (phone) {
      assert.equal(await page.locator(".plan-cal tbody tr:visible").count(), 1, `${width}: 이번 주만`);
      await page.locator(".plan-fold").click();
    }
    assert.equal(await page.locator(".plan-cal tbody tr:visible").count(), 10, `${width}: 10주 달력`);
    // 5주차 목요일(인터벌)을 고르면 오른쪽이 그 날로 바뀐다.
    const cell = page.locator(".plan-cal tbody tr").nth(4).locator("td button").nth(3);
    await cell.click();
    assert.equal(await page.locator(".plan-day-title").innerText(), "인터벌 1km × 5", `${width}: 고른 날`);
    assert.match(await page.locator(".plan-day-date-h").innerText(), /12월 10일 목 · 5주차/);
    // 날 바꾸기: 금요일로 → 달력과 오른쪽이 따라간다.
    await page.locator('.plan-acts button:has-text("날 바꾸기")').click();
    await page.locator("#plan-move button").nth(4).click();
    assert.match(await toastText(page), /금요일로 옮김/);
    assert.match(await page.locator(".plan-day-date-h").innerText(), /12월 11일 금/);
    assert.match(await page.locator(".plan-cal tbody tr").nth(4).locator("td button").nth(4).innerText(), /인터벌/);
    // 건너뛰기 → 건너뜀, 다시 넣기.
    await page.locator('.plan-acts button:has-text("건너뛰기")').click();
    assert.equal(await page.locator(".plan-st").innerText(), "건너뜀");
    await page.locator('.plan-acts button:has-text("다시 넣기")').click();
    assert.notEqual(await page.locator(".plan-st").innerText(), "건너뜀");
    // 지난 날은 기록을 보여 준다(1주차 화요일 이지런).
    await page.locator(".plan-cal tbody tr").nth(0).locator("td button").nth(1).click();
    assert.equal(await page.locator(".plan-rec").isVisible(), true, `${width}: 지난 기록`);
    assert.equal(await page.locator(".plan-acts").count(), 0, `${width}: 지난 날은 바꾸기 없음`);
    // 주간 거리: 7주차를 고르면 그 주 한 줄.
    await page.locator(".plan-bar").nth(6).click();
    assert.match(await page.locator(".plan-chart-pick").innerText(), /7주차 · 대회 연습/);
    // 진행 중 플랜 카드: 대회 맞춤 → 주 개요(잠금, 주 수는 오늘에 따라 달력 주로 셈), 헬스 → 다음 헬스 날.
    await page.locator(".plan-pcard").nth(1).click();
    const raceWeeks = Number((await page.locator("#plan-race-title small").innerText()).match(/(\d+)주 ·/)?.[1]);
    assert.ok(raceWeeks >= 1, `${width}: 대회 맞춤 주 수`);
    assert.equal(await page.locator(".plan-race-weeks li").count(), raceWeeks, `${width}: 대회 맞춤 ${raceWeeks}주`);
    await page.locator(".plan-pcard").nth(2).click();
    assert.match(await page.locator(".plan-day-title").innerText(), /헬스 A/);
    // 플랜 고르기: 하프 8개, 헬스 20개(열림이면 주차표가 있는 6개만 · 22-P1).
    await page.locator('.plan-gfilters button:has-text("하프")').click();
    assert.equal(await page.locator(".plan-gcard").count(), 8);
    await page.locator('.plan-gfilters button:has-text("헬스")').click();
    assert.equal(await page.locator(".plan-gcard").count(), premiumVisible ? 20 : 6);
    assert.equal(await noOverflow(page), true, `${width}: /plan 누른 뒤 가로 스크롤`);
    if (width !== 834) await axe(page, `/plan ${width}`);

    // ── 플랜 없음 ──
    await open(page, "/plan/?view=empty");
    assert.match(await page.locator(".ui-head-meta").innerText(), /아직 플랜이 없어요/);
    assert.equal(await page.locator(".ui-btn--primary:visible").count(), 1, `${width}: 플랜 없음 코랄 하나`);
    assert.equal((await page.locator(".plan-go--empty h2").innerText()).trim(), "아직 플랜이 없어요");
    assert.match(await page.locator(".plan-go--empty .ui-btn--primary").innerText(), /플랜 시작하기/);
    assert.equal(await page.locator(".plan-cal").count(), 0);
    assert.equal(await noOverflow(page), true, `${width}: 플랜 없음 가로 스크롤`);
    if (width === 390) await axe(page, "/plan 플랜 없음 390");
    // 플랜 시작하기(§57): 거리 → 실력 → 요일 → 시작. 오늘(/today/)로 넘어가지 않는다.
    await page.locator(".plan-go--empty .ui-btn--primary").click();
    await page.locator('.plan-go-opt:has(b:text-is("10K"))').click();
    await page.locator('.plan-go-opt:has(b:text-is("입문"))').click();
    assert.equal(await page.locator('.plan-go-day[aria-pressed="true"]').count(), 3, `${width}: 입문 추천 주 3번`);
    await page.locator('.plan-go-chip:has-text("주 4번")').click();
    assert.equal(await page.locator('.plan-go-day[aria-pressed="true"]').count(), 4);
    assert.equal(await noOverflow(page), true, `${width}: 플랜 시작 요일 가로 스크롤`);
    if (width === 390) await axe(page, "/plan 플랜 시작 요일 390");
    await page.locator('.plan-go .ui-btn--primary:has-text("다음")').click();
    assert.match(await page.locator(".plan-go-sum b").innerText(), /10K/);
    assert.match(await page.locator(".plan-go-sum").innerText(), /10주 · 주 4번/);
    assert.match(new URL(page.url()).pathname, /^\/plan\/?$/, `${width}: 안내 중 /plan/ 그대로`);

    // ── /plan/new ──
    assert.equal((await open(page, "/plan/new/"))?.status(), 200);
    assert.equal(await page.locator("h1").innerText(), "맞춤 플랜 만들기");
    const name = page.locator(".pn-prev-name");
    assert.equal(await name.innerText(), "하프 1:55 깨기");
    // 거리·목표·기간·횟수를 바꾸면 미리 보기를 다시 짠다.
    await page.locator('.pn-dist:has-text("10K")').click();
    assert.equal(await name.innerText(), "10K 50분 깨기");
    await page.locator('.pn-opt:has-text("기간으로 만들기")').click();
    await page.locator('.pn-chips .ui-chip:has-text("8주")').click();
    assert.equal(await page.locator(".pn-bars > span").count(), 8, `${width}: 8주 막대`);
    // 요일: 월요일을 더하면 주 5번.
    await page.locator('.pn-day[aria-label="월요일"]').click();
    assert.match(await page.locator(".pn-tags").innerText(), /주 5회/);
    const goal = page.locator(".pn-goal-input");
    await goal.fill("45:00");
    assert.equal(await name.innerText(), "10K 45분 깨기");
    await page.locator('.pn-step[aria-label="목표 기록 늦추기"]').click();
    assert.equal(await goal.inputValue(), "45:30");
    await goal.fill("abc");
    assert.equal(await page.locator(".pn-err").isVisible(), true, `${width}: 잘못된 기록 알림`);
    await goal.fill("45:00");
    // 대회 날이 너무 가까우면 짜지 않고 알려 준다.
    await page.locator('.pn-opt:has-text("대회 날짜에 맞추기")').click();
    const today = new Date(Date.now() + 9 * 3_600_000);
    const soon = new Date(today.getTime() + 14 * 86_400_000).toISOString().slice(0, 10);
    await page.locator('input[type="date"]').fill(soon);
    assert.match(await page.locator(".pn-error").innerText(), /이상 필요/);
    await page.locator(".pn-races button").first().click();
    assert.equal(await page.locator(".pn-error").count(), 0, `${width}: 대회 고르면 다시 짬`);
    // 목표 여러 개: 완주 더하고 기록·대회 빼기 → 완주 · 입문.
    await page.locator('.pn-chips .ui-chip:text-is("완주")').click();
    await page.locator('.pn-chips .ui-chip:text-is("기록")').click();
    await page.locator('.pn-chips .ui-chip:text-is("대회")').click();
    await page.locator('.pn-chips .ui-chip:has-text("입문")').click();
    assert.equal(await name.innerText(), "10K 완주");
    // 모든 주 보기.
    await page.locator(".pn-all-btn").click();
    assert.ok(await page.locator(".pn-all ol > li").count() >= 6, `${width}: 모든 주`);
    // 저장: (옛 길 무료 1/1) → "지금 플랜과 바꾸기" 창 → 미리 보기 토스트.
    await page.locator('.pn-acts button:has-text("저장하기")').click();
    const dialog = page.locator("dialog[open]");
    assert.match(await dialog.locator("h2").innerText(), /지금 플랜과 바꾸기/);
    await dialog.locator('button:has-text("지금 플랜과 바꾸기")').click();
    assert.match(await toastText(page), /저장은 새 로봄 앱에서/);
    assert.equal(await noOverflow(page), true, `${width}: /plan/new 가로 스크롤`);
    if (width !== 834) await axe(page, `/plan/new ${width}`);

    // 플랜 고르기에서 넘어온 값이 채워진다.
    await open(page, "/plan/new/?dist=5K&goal=none&mode=period&weeks=8&days=3&level=0");
    await page.waitForFunction(() => document.querySelector(".pn-prev-name")?.textContent === "5K 완주");
    assert.match(await page.locator(".pn-tags").innerText(), /주 3회/);

    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  console.log("plan e2e: 390·834·1440 · 고른 날·날 바꾸기·건너뛰기·주간 거리·플랜 카드·갤러리·플랜 없음·만들기 폼·저장 창 · axe 0 · console error 0");
} finally {
  await browser.close();
  server?.close();
}
