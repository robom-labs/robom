// 손님/회원 문·내 자료 창구·표시 설정(대개편 0-B 끝난 기준 "폰 탭 5칸 모두 손님이 열림" · 12/9 급한 것 4·5).
// 1) 손님(로그인 켜진 빌드처럼 가짜 창구 · 로그인 안 함): 오늘·훈련·대회·모임이 로그인 안내 없이 열리고 머리줄 프로필은 로그인(⑲ — "전체" 시트는 "나"로 합침).
//    기록·내 정보·설정은 로그인 안내. 저장할 때 뜨는 로그인 시트(신호 "login")는 지금 쪽으로 돌아오는 주소를 단다.
// 2) 회원 확인 중(로그인 표시 있음 · 창구가 늦게 옴): 설정·내 정보에 예시 러너(피리) 글·숫자 대신 뼈대. 확인 뒤에도 피리 숫자 없음.
// 3) 표시 설정 마일: 훈련 카드 거리가 mi 로. 4) 끊김 띠가 어느 쪽에서나 한 줄.
// BROWSER=webkit 로 웹킷. E2E_GATE_PORT 로 포트.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_GATE_PORT ?? 4198);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
const PIRI = /피리|352개|119개|갤럭시 S24|1곳 연결됨|1994년/;

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];

async function contextFor({ seed, hint = false, slowAuth = 0, display } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await stubKmaWeather(context);
  if (seed) await context.addInitScript((value) => { window.__robomAuthMock = value; }, seed);
  if (hint) await context.addInitScript(() => { try { localStorage.setItem("robom-auth", "{}"); } catch { /* 없음 */ } });
  if (display) await context.addInitScript((value) => { try { localStorage.setItem("robom:display:v1", value); } catch { /* 없음 */ } }, JSON.stringify(display));
  // 회원 확인이 늦는 경우: 가짜 창구 조각을 늦게 준다(실제로는 느린 망에서 Supabase 확인이 늦을 때).
  if (slowAuth) await context.route(/mock-backend-[^/]*\.js/, async (route) => { await new Promise((ok) => setTimeout(ok, slowAuth)); await route.continue(); });
  const page = await context.newPage();
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${page.url()}: ${message.text()}`); });
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  return { context, page };
}

// 1) 손님
{
  const { context, page } = await contextFor({ seed: { signedIn: false } });
  for (const [path, label] of [["/today/", "오늘"], ["/plan/", "훈련"], ["/races/", "대회"], ["/meet/", "모임"]]) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
    await page.waitForTimeout(600);
    assert.equal(await page.locator(".mb-login-first").count(), 0, `손님 ${label}: 로그인 안내 없이 열림`);
    assert.ok((await page.locator("main").innerText()).trim().length > 40, `손님 ${label}: 내용 있음`);
    assert.equal(await page.locator(`.sh-tabs a[href="${path}"][aria-current="page"]`).count(), 1, `손님 ${label}: 아래 칸 켜짐`);
  }
  // ⑲ 62-2: "전체" 칸 대신 머리줄 프로필 — 손님은 사람 동그라미 → 로그인(레벨 · 닉네임 0).
  assert.equal(await page.locator(".sh-tabs button").count(), 0, "손님: 아래 탭에 전체 단추 없음");
  assert.equal(await page.locator('.sh-top .sh-me[href="/login/"][aria-label="로그인"]').count(), 1, "손님 머리줄 프로필 = 로그인");
  assert.equal(await page.locator(".sh-top .sh-me-lv, .sh-top .sh-me .me-frame").count(), 0, "손님 머리줄: 레벨 0");
  for (const path of ["/log/", "/me/", "/settings/"]) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
    await page.locator(".mb-login-first").waitFor();
    assert.doesNotMatch(await page.locator("main").innerText(), PIRI, `손님 ${path}: 예시 러너 숫자 없음`);
  }
  // 저장할 때만 로그인 시트: 화면이 openLogin("…") 을 부르면 셸이 띄운다(여기서는 같은 신호를 직접).
  await page.goto(`${baseUrl}/train/`, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "login" })));
  const sheet = page.locator('dialog[open]:has-text("로그인하고 저장해요")');
  await sheet.waitFor();
  assert.equal(await sheet.locator('a[href="/login/?next=%2Ftrain%2F"]').count(), 1, "로그인 시트: 지금 쪽으로 돌아오는 주소");
  await page.keyboard.press("Escape");
  await context.close();
}

// 2) 회원 확인 중 → 회원
for (const path of ["/settings/", "/me/"]) {
  // 쪽마다 새 브라우저(창구 조각이 캐시에서 바로 오면 "확인 중"이 없으니)
  const { context, page } = await contextFor({ seed: MEMBER, hint: true, slowAuth: 2500 });
  {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
    await page.waitForTimeout(400);
    const early = await page.locator("main").innerText();
    assert.equal(early.match(PIRI)?.[0] ?? null, null, `${path} 확인 중: 예시 러너 글·숫자 없음`);
    assert.ok(await page.locator('main [role="status"][aria-busy="true"]').count() >= 1, `${path} 확인 중: 뼈대`);
    await page.waitForFunction(() => !document.querySelector('main [role="status"][aria-busy="true"]'), null, { timeout: 15000 });
    const html = await page.locator("main").innerHTML();
    assert.equal(html.match(PIRI)?.[0] ?? null, null, `${path} 회원: 숨은 칸까지 예시 러너 숫자 없음`);
    if (path === "/me/") assert.match(await page.locator("main").innerText(), /새벽러너/, "내 정보: 내 닉네임");
    // ⑲ 62-2: 회원 머리줄 프로필(레벨은 내 정보의 레벨과 같음) → "나"(1번) → 설정(2번).
    const me = page.locator(".sh-top .sh-me[data-member]");
    await me.waitFor();
    assert.equal(await me.getAttribute("href"), "/me/", "프로필 한 번 = 나");
    // 시안 2판 FrameA: 40px 동그라미는 내 사진(숫자 딱지 없음) · 레벨은 읽어 주는 이름에.
    assert.equal(await me.locator(".sh-me-ava").count(), 1, "머리줄 프로필 = 내 사진");
    const tab = (/Lv(\d+)/.exec((await me.getAttribute("aria-label")) ?? "") ?? [])[1] ?? "";
    assert.match(tab, /^\d+$/, "읽어 주는 이름에 레벨 숫자");
    if (path === "/me/") {
      assert.match(await page.locator("main").innerText(), new RegExp(`Lv\\. ${tab}\\b`), "머리줄 레벨 = 내 정보 레벨");
      assert.equal(await page.locator('.me-hub-foot a[href="/settings/"]').count(), 1, "나 → 설정(2번)");
      assert.equal(await page.locator(".me-hub-card h2").innerText(), "새벽러너", "나 프로필 카드: 내 닉네임");
    }
  }
  await context.close();
}

// 4) 끊김 띠: 틀이 모든 쪽에 한 번만(오늘·설정·대회)
{
  const { context, page } = await contextFor({});
  for (const path of ["/today/", "/settings/", "/races/"]) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
    await context.setOffline(true);
    await page.locator(".st-offline").waitFor();
    assert.equal(await page.locator(".st-offline").count(), 1, `${path}: 끊김 띠 한 줄`);
    await context.setOffline(false);
    await page.locator(".st-offline").waitFor({ state: "detached" });
  }
  await context.close();
}

// 3) 표시 설정: 마일
{
  const { context, page } = await contextFor({ display: { unit: "mile" } });
  await context.addInitScript(() => { try { localStorage.setItem("robom:me:v1", JSON.stringify({ race: { km: 10, sec: 3120 } })); } catch { /* 없음 */ } });
  await page.goto(`${baseUrl}/train/`, { waitUntil: "load" });
  // 훈련(시안 2판 TrainC · 폰): 기록을 넣은 러너가 이지런 줄을 누르면 상세의 페이스가 /mi.
  const row = page.locator(".t3t-row").filter({ hasText: "이지런" }).first();
  await row.waitFor();
  await row.click();
  const detail = page.locator(".t3d").filter({ visible: true }).first();
  await detail.waitFor();
  await page.waitForFunction(() => /\d:\d\d\s*\/mi/.test(document.querySelector(".t3d-rows")?.textContent ?? ""));
  assert.doesNotMatch(await detail.innerText(), /\/km/, "마일 설정: 훈련 상세에 /km 없음");
  await context.close();
}

await browser.close();
await server?.close?.();
assert.deepEqual(errors.filter((text) => !/Failed to load resource|net::ERR|favicon/.test(text)), [], "콘솔 오류 없음");
console.log(`gate e2e (${process.env.BROWSER || "chromium"}): 손님 5칸·프로필 로그인·로그인 안내 3쪽·로그인 시트 · 회원 확인 중 뼈대(피리 0) · 회원 머리줄 레벨 = 내 정보 · 끊김 띠 · 마일 — 통과`);
process.exit(0);
