// 닉네임 "중복 확인"(MASTER_PLAN §15-24)을 실제 배포 결과(dist/static)에서 브라우저로 확인한다.
// ① 가입 ②(가짜 창구 window.__robomAuthMock, 서버에 아무것도 안 보냄): 확인 전 "다음" 잠김 · 규칙 어김 · 금지어 · 이미 쓰는 닉네임(+추천) ·
//    쓸 수 있는 닉네임 → "다음" 열림 · 글자를 바꾸면 다시 잠김 · Enter · 결과 한 줄 aria-live · 저장 때 남이 먼저(방금 다른 분이…) → 질문 단계.
// ② 설정 › 계정 › 닉네임: 손님 미리 보기(피리 · 흉내 목록 · 저장 안 함 · 30일 잠김 줄) / 회원(가짜 창구: 바꾸기 → 30일 잠김, 새로 고침해도 잠김).
// 모든 상태에서 axe 0 · 가로 넘침 0 · 콘솔 오류 0 · 글자 맞춤(fitcheck) 0. 폭: PC 1440·1280·1024·1920 먼저, 그다음 768·390·360.
// SHOTS=1 이면 /Volumes/러닝봄작업/임시/site-shots-s4/nickname/ (또는 SHOTS_DIR) 에 화면을 남긴다.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const port = Number(process.env.E2E_NICK_PORT ?? 4196);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const shotsDir = process.env.SHOTS ? (process.env.SHOTS_DIR ?? "/Volumes/러닝봄작업/임시/site-shots-s4/nickname") : null;
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitcheckPath = process.env.FITCHECK ?? "/Volumes/러닝봄작업/robom-site-work/tools/fitcheck.js";
const fitcheckSource = await readFile(fitcheckPath, "utf8").catch(() => null);
const fitIssues = [];
const WIDTHS = [[1440, 1000], [1280, 800], [1024, 768], [1920, 1080], [768, 1024], [390, 844], [360, 800]];

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
if (shotsDir) await mkdir(shotsDir, { recursive: true });

async function context({ width, height, mock = null }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ hourly: { time: [] }, daily: { sunrise: [], sunset: [] } }) }));
  await stubKmaWeather(ctx);
  if (mock) await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, mock);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("request", (request) => { const url = request.url(); if (/^https?:/.test(url) && !url.startsWith(baseUrl) && !/open-meteo\.com/.test(url) && request.resourceType() !== "document") errors.push(`external request: ${url}`); });
  return { ctx, page, errors };
}
async function go(page, path) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 4).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function fit(page, name) {
  if (!fitcheckSource) return;
  await page.evaluate(() => document.fonts?.ready);
  const size = page.viewportSize();
  const full = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
  if (full > size.height) { await page.setViewportSize({ width: size.width, height: full }); await page.waitForTimeout(300); }
  await page.evaluate(fitcheckSource);
  const found = await page.evaluate(() => window.__fitcheck());
  if (full > size.height) await page.setViewportSize(size);
  for (const item of found) fitIssues.push({ page: name, path: new URL(page.url()).pathname, width: size.width, ...item });
}
async function check(page, name) {
  await page.waitForTimeout(250);   // 버튼 바탕 바뀜(.12s) 끝난 뒤 대비를 잰다
  assert.equal(await noOverflow(page), true, `${name}: 가로 넘침`);
  await axe(page, name);
  await fit(page, name);
  if (shotsDir) await page.screenshot({ path: resolve(shotsDir, `${name}.png`), fullPage: true });
}
const msg = (page) => page.locator(".nk-msg > span").first().innerText();
async function typeNick(page, id, value) {
  await page.fill(id, value);
  await page.waitForSelector('.nk-msg[data-s="idle"]');
}

try {
  // ── ① 가입 ② 프로필 ──
  for (const [width, height] of WIDTHS) {
    const tag = `가입 ${width}`;
    const { ctx, page, errors } = await context({ width, height, mock: { signedIn: true, provider: "kakao", state: { termsOk: true }, raceNicknames: ["경주피리"] } });
    await go(page, "/welcome/profile/");
    await page.waitForSelector("#wc-nick");
    const next = page.locator(".wc-actions .wc-next");
    // 동네·출생연도를 먼저 채워 "다음"이 닉네임 하나로만 잠기게
    // 동네 고르기 3판(⑲ 62-3): 찾기 칸 → 줄. 동 목록이 있으면 "해운대구 전체".
    await page.locator(".wc-region .rg-search input").fill("해운대");
    await page.locator(".wc-region .rg-row", { hasText: "해운대구" }).first().click();
    await page.waitForFunction(() => /해운대구/.test(document.querySelector(".wc-region-now")?.textContent ?? "") || document.querySelector('.wc-region .rg-row[data-kind="all"]'));
    if (await page.locator('.wc-region .rg-row[data-kind="all"]').count()) await page.locator('.wc-region .rg-row[data-kind="all"]').click();
    await page.selectOption("#wc-year", "1994");
    assert.equal(await page.locator(".nk-msg").getAttribute("aria-live"), "polite", `${tag}: 결과 한 줄은 aria-live`);
    assert.equal(await page.locator(".nk-msg").getAttribute("role"), "status");
    assert.equal(await page.locator(".nk-check").innerText(), "중복 확인");
    assert.equal(await page.locator(".nk-check").isDisabled(), true, `${tag}: 빈 칸이면 확인 버튼 잠김`);
    assert.equal(await next.isDisabled(), true, `${tag}: 확인 전 다음 잠김`);
    assert.equal((await page.locator(".wc-need").innerText()).trim(), "닉네임 중복 확인을 눌러 주세요");

    // 규칙 어김(1자 · 가운데 빈칸)
    await typeNick(page, "#wc-nick", "피");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="invalid"]');
    assert.equal(await msg(page), "2~10자, 한글·영문·숫자만");
    assert.equal(await page.locator("#wc-nick").getAttribute("aria-invalid"), "true");
    await typeNick(page, "#wc-nick", "피리 런");
    await page.press("#wc-nick", "Enter");
    await page.waitForSelector('.nk-msg[data-s="invalid"]');
    assert.equal(await next.isDisabled(), true, `${tag}: 규칙 어김이면 잠김`);
    await check(page, `signup-invalid-${width}`);

    // 금지어
    await typeNick(page, "#wc-nick", "로봄러너");
    await page.press("#wc-nick", "Enter");
    await page.waitForSelector('.nk-msg[data-s="banned"]');
    assert.equal(await msg(page), "쓸 수 없는 말");
    await typeNick(page, "#wc-nick", "Admin7");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="banned"]');
    assert.equal(await next.isDisabled(), true);

    // 이미 쓰는 닉네임(대소문자·앞뒤 빈칸 같음) + 추천
    await typeNick(page, "#wc-nick", "시험러너비");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="taken"]');
    assert.equal(await msg(page), "이미 쓰는 닉네임");
    assert.ok(await page.locator(".wc-tips .wc-chip").count() >= 1, `${tag}: 이미 쓰면 추천`);
    await typeNick(page, "#wc-nick", " RUNNER ");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="taken"]');
    assert.equal(await next.isDisabled(), true);
    await check(page, `signup-taken-${width}`);

    // 쓸 수 있는 닉네임 → 다음 열림 · 확인 버튼 끝남
    await typeNick(page, "#wc-nick", "새벽피리");
    assert.equal(await msg(page), "중복 확인을 눌러 주세요");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    assert.equal(await msg(page), "쓸 수 있는 닉네임");
    assert.equal(await page.locator(".nk-check").getAttribute("data-done"), "true");
    assert.equal(await next.isDisabled(), false, `${tag}: 확인 뒤 다음 열림`);
    assert.equal(await page.locator(".wc-need").count(), 0);
    await check(page, `signup-ok-${width}`);
    // 확인 뒤 글자를 바꾸면 다시 잠김
    await page.press("#wc-nick", "End");
    await page.keyboard.type("2");
    await page.waitForSelector('.nk-msg[data-s="idle"]');
    assert.equal(await next.isDisabled(), true, `${tag}: 확인 뒤 바꾸면 잠김`);
    assert.equal((await page.locator(".wc-need").innerText()).trim(), "닉네임 중복 확인을 눌러 주세요");

    // 추천 누르면 바로 확인
    if (width === 1440) {
      await typeNick(page, "#wc-nick", "피리");
      await page.press("#wc-nick", "Enter");
      await page.waitForSelector('.nk-msg[data-s="taken"]');
      const tip = (await page.locator(".wc-tips .wc-chip").first().innerText()).trim();
      await page.locator(".wc-tips .wc-chip").first().click();
      await page.waitForSelector('.nk-msg[data-s="ok"]');
      assert.equal(await page.locator("#wc-nick").inputValue(), tip);
    }

    // 저장 때 남이 먼저 가져감(경쟁) → "방금 다른 분이…" · 다음 잠김 → 다른 이름으로 저장 → 질문 단계
    await typeNick(page, "#wc-nick", "경주피리");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    await next.click();
    await page.waitForSelector('.nk-msg[data-s="race"]');
    assert.equal(await msg(page), "방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로");
    assert.equal(await next.isDisabled(), true, `${tag}: 먼저 가져가면 잠김`);
    await check(page, `signup-race-${width}`);
    await typeNick(page, "#wc-nick", "새벽피리");
    await page.press("#wc-nick", "Enter");
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    await next.click();
    await page.waitForURL(/\/welcome\/quiz\/$/);
    assert.deepEqual(errors, [], `${tag}: 콘솔 오류`);
    await ctx.close();
  }

  // ── ② 설정 › 계정 › 닉네임: 손님(미리 보기) ──
  for (const [width, height] of WIDTHS) {
    const tag = `설정 손님 ${width}`;
    const { ctx, page, errors } = await context({ width, height });
    await go(page, "/settings/#account");
    await page.waitForSelector("#st-nick");
    assert.equal(await page.locator("#st-nick").inputValue(), "피리", `${tag}: 예시 러너 닉네임`);
    assert.equal(await msg(page), "지금 쓰는 닉네임");
    assert.equal(await page.locator(".nk-check").isDisabled(), true, `${tag}: 지금 이름은 확인 안 함`);
    const change = page.locator(".st-nick-foot .ui-btn");
    assert.equal(await change.isDisabled(), true);
    assert.match(await page.locator(".st-nick-rule").innerText(), /30일에 한 번 바꿀 수 있어요 · 예전 닉네임은 30일 동안 다른 분이 못 써요/);
    await check(page, `settings-guest-${width}`);
    await typeNick(page, "#st-nick", "시험러너비");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="taken"]');
    assert.equal(await change.isDisabled(), true, `${tag}: 이미 쓰면 바꾸기 잠김`);
    await typeNick(page, "#st-nick", "관리자피리");
    await page.press("#st-nick", "Enter");
    await page.waitForSelector('.nk-msg[data-s="banned"]');
    await typeNick(page, "#st-nick", "새벽피리");
    assert.equal(await change.isDisabled(), true, `${tag}: 확인 전 바꾸기 잠김`);
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    assert.equal(await change.isDisabled(), false);
    await check(page, `settings-guest-ok-${width}`);
    await change.click();
    await page.waitForSelector(".ui-toast");
    assert.match(await page.locator(".ui-toast").last().innerText(), /미리 보기 · 실제 저장 안 함/);
    await page.waitForSelector('.st-nick-rule[data-lock="true"]');
    assert.match(await page.locator(".st-nick-rule").innerText(), /다음 변경은 \d{4}\. \d{1,2}\. \d{1,2}부터 · 예전 닉네임은 그때까지 다른 분이 못 써요/);
    assert.equal(await msg(page), "지금 쓰는 닉네임 · 아직 못 바꿔요");
    assert.equal(await page.locator("#st-nick").getAttribute("readonly"), "", `${tag}: 30일 안은 칸 잠김`);
    await page.waitForSelector(".ui-toast", { state: "detached", timeout: 6000 });   // 떠 있는 알림(잠깐)이 사라진 뒤 글자 맞춤
    await check(page, `settings-guest-locked-${width}`);
    assert.deepEqual(errors, [], `${tag}: 콘솔 오류`);
    await ctx.close();
  }

  // ── ③ 설정: 회원(가짜 창구) — 바꾸기 → 30일 잠김, 새로 고침해도 잠김 ──
  for (const [width, height] of [[1440, 1000], [1280, 800], [390, 844]]) {
    const tag = `설정 회원 ${width}`;
    const { ctx, page, errors } = await context({ width, height, mock: { signedIn: true, provider: "kakao", nickname: "주말러너", state: { termsOk: true, profileOk: true, quizOk: true } } });
    await go(page, "/settings/#account");
    await page.waitForFunction(() => document.querySelector("#st-nick")?.value === "주말러너");
    const change = page.locator(".st-nick-foot .ui-btn");
    await typeNick(page, "#st-nick", "피리");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="taken"]');
    await typeNick(page, "#st-nick", "주말피리");
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    await change.click();
    await page.waitForSelector('.st-nick-rule[data-lock="true"]');
    assert.match(await page.locator(".ui-toast").last().innerText(), /닉네임 바꿈/);
    assert.equal(await page.locator("#st-nick").inputValue(), "주말피리");
    await page.waitForSelector(".ui-toast", { state: "detached", timeout: 6000 });
    await check(page, `settings-member-locked-${width}`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector("#st-nick")?.value === "주말피리");
    await page.waitForSelector('.st-nick-rule[data-lock="true"]');
    assert.equal(await page.locator(".st-nick-foot .ui-btn").isDisabled(), true, `${tag}: 새로 고침해도 30일 잠김`);
    assert.deepEqual(errors, [], `${tag}: 콘솔 오류`);
    await ctx.close();
  }

  if (fitcheckSource) {
    await writeFile("/Volumes/러닝봄작업/임시/nickname-fitcheck.json", `${JSON.stringify(fitIssues, null, 1)}\n`).catch(() => {});
    assert.deepEqual(fitIssues, [], `글자 맞춤 문제 ${fitIssues.length}개: ${JSON.stringify(fitIssues.slice(0, 30))}`);
  }
  console.log(`nickname e2e: 가입(규칙·금지어·이미 씀·쓸 수 있음·다시 잠김·Enter·추천·먼저 가져감) ${WIDTHS.length}폭 · 설정 손님 ${WIDTHS.length}폭 · 설정 회원 3폭 통과 · 글자 맞춤 ${fitcheckSource ? "0" : "건너뜀"}`);
} finally {
  await browser.close();
  server?.close();
}
