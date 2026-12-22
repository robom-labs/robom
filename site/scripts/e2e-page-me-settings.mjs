// 내 정보(/me/)·설정(/settings/)을 정적 결과(dist/static)에서 브라우저로 눌러 본다.
// /me/: 1440 높이 약 3,000px, 배지 고르기 → 오른쪽 칸, 레벨 길 접힘. /settings/: 처음 알림, 연결 3줄 → QR 창, 표시 저장(localStorage)·바꾼 것 있을 때만 코랄 저장, 저장 막힌 브라우저, 휴대폰 목차 → 내용.
// 대개편 9(1단계): 가짜 로그인(window.__robomAuthMock, 시험 빌드만)으로 새 회원·기록 있는 회원·확인 중을 보고 예시 러너 값이 한 글자도 없는지,
// 마일·일요일 시작이 내 정보 숫자에 먹는지, 목표 저장 실패가 쉬운 말로 보이는지 본다. 포트 E2E_PORT(9번은 5060~5079).
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { premiumVisible } from "./site-routes.mjs";

const port = Number(process.env.E2E_PORT ?? 4197);
const baseUrl = (process.env.BASE_URL || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const shotDir = process.env.SHOT_DIR ? resolve(process.env.SHOT_DIR) : null;
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
// 날씨는 이 시험의 대상이 아니라 실패(503)로 답한다. 운영 제공처는 빌드 때 받은 기상청 파일(/weather-data/kma/<nx>-<ny>.json), 예전 Open-Meteo 도 막아 둔다.
const stubWeather = async (context) => {
  await context.route(/\/weather-data\/kma\/\d+-\d+\.json$/, (route) => route.fulfill({ status: 503, body: "" }));
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
};
function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  return errors;
}

const server = process.env.BASE_URL ? null : await startStaticServer({ port });
const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
if (shotDir) await mkdir(shotDir, { recursive: true });

try {
  // ── 넓은 화면 1440 ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);

    await open(page, "/me/");
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(height >= 2400 && height <= 3700, `/me/ 1440 높이 약 3,000px: ${height}`);
    const [left, right] = await Promise.all([page.locator(".me-l").boundingBox(), page.locator(".me-r").boundingBox()]);
    assert.ok(left && right && right.x > left.x + left.width - 1 && Math.abs(left.y - right.y) < 2, "왼쪽·오른쪽 두 칸");
    assert.ok(left.width / (left.width + right.width) > 0.6, "왼쪽이 약 2/3");
    assert.equal(await page.locator(".ui-btn--primary:visible").count(), 0, "/me/ 코랄 없음(§56: 보는 화면)");
    assert.equal(await page.locator(".me-badge").count(), 38);
    await page.locator('.me-badge[aria-label^="첫 10K"]').click();
    await page.waitForFunction(() => document.querySelector(".me-bd-name")?.textContent === "첫 10K");
    assert.match(await page.locator(".me-bd").innerText(), /2025\. 4\. 19 받음/);
    await page.locator(".me-nx").nth(1).click();
    await page.waitForFunction(() => document.querySelector(".me-bd-name")?.textContent === "올해 1,300km");
    // 내 목표 바꾸기(§15-3): 목표 1~3개 · 실력 · 요일, 서버와 같은 모양으로 저장.
    await page.locator(".me-mg-edit").click();
    const goalDialog = page.locator("dialog[open]");
    await goalDialog.waitFor();
    assert.equal(await goalDialog.locator(".ui-btn--primary").isDisabled(), true, "바꾼 것 없으면 저장 꺼짐");
    await goalDialog.locator('.me-mg-opt:has-text("건강")').click();
    assert.equal(await goalDialog.locator('.me-mg-opt:has-text("완주")').isDisabled(), true, "목표는 3개까지");
    await goalDialog.locator('.me-mg-day:text-is("일")').click();
    await goalDialog.locator('.me-mg-day:text-is("월")').click();
    await axe(page, "/me/ 내 목표 창");
    await goalDialog.locator(".ui-btn--primary").click();
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    const savedGoals = JSON.parse(await page.evaluate(() => localStorage.getItem("robom:me-goals:v1")));
    assert.deepEqual(savedGoals, { goals: ["record", "health", "race"], level: "recent", days: [0, 1, 3, 5], race_id: "ahn-jung-geun-peace-marathon" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => /기록 · 건강 · 대회/.test(document.querySelector(".me-mg")?.textContent ?? ""));
    assert.match(await page.locator(".me-mg").innerText(), /주 4회 · 월화목토/);
    assert.equal(await page.locator("#me-level-road").evaluate((node) => node.open), false, "레벨 길 접힘");
    await page.locator("#me-level-road summary").click();
    assert.equal(await page.locator(".me-ladder li").count(), 7);
    await axe(page, "/me/ 1440");
    if (shotDir) await page.screenshot({ path: resolve(shotDir, "e2e-me-1440.png"), fullPage: true });

    await open(page, "/settings/");
    assert.equal(await page.locator("#st-account").isVisible(), true, "처음은 프로필(시안 2판 SetA)");
    assert.equal(await page.locator(".ui-btn--primary").count(), 0, "바꾼 것 없으면 코랄 없음");
    await page.locator('.st-toc a[href="#connect"]').click();
    await page.waitForURL(/#connect$/);
    await page.locator("#st-connect").waitFor({ state: "visible", timeout: 5000 }); // 주소 끝이 바뀐 뒤 그리기까지 기다림(느린 기계)
    assert.equal(await page.locator("#st-connect .st-conn").count(), 2);
    const garminRow = page.locator('#st-connect .st-conn:has-text("가민")');
    // ㉒ 22-W1: open 은 "앱에서 연결하기"(QR 창 · 가민 연결) · paid 는 옛 "오픈하면 알림 받기"(같은 QR 창). 두 갈래 모두 버튼 하나.
    assert.equal(await garminRow.count(), 1, "가민 줄 하나");
    assert.equal(await garminRow.locator("button").count(), 1, "가민 줄 버튼 하나");
    const garminText = await garminRow.innerText();
    if (!premiumVisible) {
      assert.match(garminText, /앱에서 연결/);
      assert.doesNotMatch(garminText, /프리미엄|오픈하면 알림|준비 중/, "open: 가민 줄에 프리미엄 · 오픈 알림 · 준비 중 글 없음");
    }
    await garminRow.locator("button").click();
    const dialog = page.locator("dialog[open]");
    await dialog.waitFor();
    assert.match(await dialog.locator("h2").innerText(), /가민 연결/);
    assert.equal(await dialog.locator('img[src="/install/qr/runningbom.svg"]').isVisible(), true, "QR");
    await axe(page, "/settings/ QR 창");
    await dialog.locator(".ui-modal-close").click();

    // 표시: 바꾸면 코랄 저장이 나오고, 저장하면 이 브라우저에 남는다.
    await page.locator('.st-toc a[href="#display"]').click();
    await page.locator("#st-display").waitFor({ state: "visible" });
    assert.equal(await page.locator("#st-display .st-save").count(), 0);
    // 어느 화면도 읽지 않는 줄(시간 표시·옷차림)은 없다(가짜 동작 금지).
    assert.equal(await page.locator('#st-display button:text-is("24시간")').count(), 0, "시간 표시 줄 없음");
    assert.equal(await page.locator('#st-display button:text-is("한결")').count(), 0, "옷차림 캐릭터 줄 없음");
    await page.locator('#st-display button:text-is("마일")').click();
    await page.locator('#st-display button:text-is("일요일")').click();
    assert.equal(await page.locator(".ui-btn--primary:visible").count(), 1, "바꾸면 코랄 저장 하나");
    assert.match(await page.locator(".st-pv").innerText(), /6\.21[\s\S]*mi/);
    assert.equal(await page.locator(".st-pv-week li").first().innerText(), "일", "미리 보기 한 주가 일요일부터");
    await page.locator('#st-display button:text-is("km")').click();
    await page.locator('#st-display button:text-is("월요일")').click();
    assert.equal(await page.locator("#st-display .st-save").count(), 0, "되돌려 같아지면 저장 버튼 사라짐");
    await page.locator('#st-display button:text-is("마일")').click();
    await page.locator('#st-display button:text-is("일요일")').click();
    await page.locator("#st-display .st-save").click();
    await page.waitForFunction(() => /저장 완료/.test(document.querySelector(".ui-toasts")?.textContent ?? ""));
    const stored = JSON.parse(await page.evaluate(() => localStorage.getItem("robom:display:v1")));
    assert.equal(stored.unit, "mile");
    assert.equal(stored.weekStart, "sun");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector('#st-display button[aria-pressed="true"]')?.textContent === "마일");
    assert.equal(await page.locator("#st-display").isVisible(), true, "주소 끝 #display 로 다시 열림");
    assert.equal(await page.locator(".ui-btn--primary").count(), 0, "저장 뒤 코랄 없음");
    await axe(page, "/settings/ 표시 1440");
    if (shotDir) await page.screenshot({ path: resolve(shotDir, "e2e-settings-display-1440.png"), fullPage: true });
    assert.deepEqual(errors, [], "1440 콘솔 오류");
    await context.close();
  }

  // ── 저장이 막힌 브라우저: 화면은 깨지지 않고 이번 화면에서만 바뀐다 ──
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await stubWeather(context);
    await context.addInitScript(() => {
      const fail = () => { throw new DOMException("blocked", "SecurityError"); };
      Object.defineProperty(window, "localStorage", { configurable: true, get: fail });
    });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/settings/#display");
    await page.locator("#st-display").waitFor({ state: "visible" });
    await page.locator('#st-display button:text-is("시속")').click();
    await page.locator("#st-display .st-save").click();
    await page.waitForFunction(() => /저장 막힘/.test(document.querySelector(".ui-toasts")?.textContent ?? ""));
    assert.equal(await page.locator('#st-display button:text-is("시속")').getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".st-err").isVisible(), true, "저장 실패 한 줄");
    assert.deepEqual(errors, [], "저장 막힘 콘솔 오류");
    await context.close();
  }

  // ── 휴대폰 390 · 태블릿 834 ──
  for (const [width, height] of [[390, 844], [834, 1112]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/me/");
    assert.equal(await noOverflow(page), true, `${width}: /me/ 가로 넘침`);
    const order = await page.evaluate(() => [...document.querySelectorAll(".me-b")].map((node) => [node.className.match(/me-b-(\w+)/)[1], node.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]).map(([key]) => key));
    if (width === 390) {
      // 시안 2판 FrameA: 폰은 사진 · 이번 달 · 메뉴 한 화면, 배지 · 레벨 칸은 [배지]를 눌러야 펼침(아래 순서는 펼친 뒤).
      assert.equal(await page.locator(".me-b:visible").count(), 0, "폰: 처음엔 배지 칸 접힘");
      assert.equal(await page.locator("h1").count(), 1, "제목 h1 은 남음");
      await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
      await page.locator('.me-hub-mine a:has-text("배지")').click();
      await page.locator(".me-b:visible").first().waitFor();
      const opened = await page.evaluate(() => [...document.querySelectorAll(".me-b")].map((node) => [node.className.match(/me-b-(\w+)/)[1], node.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]).map(([key]) => key));
      assert.equal(await noOverflow(page), true, "390: 배지 펼친 뒤 가로 넘침");
      // §56(MENU_SETTINGS_PLAN M3): 옛 순서(다음 할 일 → 목표 → 최고 기록)는 배지 뒤로.
      assert.deepEqual(opened.slice(0, 5), ["badges", "detail", "next", "goal", "bests"], `${width}: 폰 순서(배지부터 · 시안 2판 LogB)`);
      assert.equal(await page.locator(".me-fam:visible").count(), 4, "폰 배지는 네 묶음 먼저");
      // 배지 칸이 살아난(hydrate) 뒤에 누른다(느린 기계·웹킷에서 그 전에 누르면 눌림이 사라짐).
      await page.waitForFunction(() => { const button = document.querySelector(".me-badges-more"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
      await page.locator(".me-badges-more").click();
      await page.locator('.me-badges-more[aria-expanded="true"]').waitFor({ timeout: 5000 });
      assert.equal(await page.locator(".me-fam:visible").count(), 10, "모두 보기");
    }
    if (shotDir) await page.screenshot({ path: resolve(shotDir, `e2e-me-${width}.png`), fullPage: true });

    await open(page, "/settings/");
    assert.equal(await noOverflow(page), true, `${width}: /settings/ 가로 넘침`);
    if (width === 390) {
      assert.equal(await page.locator(".st-content").isVisible(), false, "폰 첫 화면은 목차");
      await page.locator('.st-toc a[href="#connect"]').click();
      assert.equal(await page.locator("#st-connect").isVisible(), true, "누르면 내용");
      assert.equal(await page.locator(".st-toc").isVisible(), false);
      await axe(page, "/settings/ 연결 390");
      await page.locator("#st-connect .st-back").click();
      assert.equal(await page.locator(".st-toc").isVisible(), true, "뒤로 → 목차");
    } else {
      assert.equal(await page.locator("#st-account").isVisible(), true, `${width}: 처음은 프로필(시안 2판 SetA)`);
    }
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 대개편 9: 회원(가짜 로그인) — 예시 러너 값 0 · 마일 · 확인 중 뼈대 · 오류 ──
  // 예시 러너(피리)의 글·숫자. 회원 화면 HTML(숨은 칸 포함)에 하나라도 있으면 실패.
  const EXAMPLE = /피리|Lv\.\s?23|2,416|352번|352개|119개|1곳 연결됨|1994년|162cm|52kg|38\.2°|안중근|화목토일|기록 · 대회|갤럭시 S24|망원한강공원|밤 10시 ~ 아침 7시|데일리 쿠션화|카카오 계정 메일/;
  const NEW_MEMBER = { signedIn: true, provider: "google", nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
  const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const plus = (n) => new Date(Date.parse(today) + n * 86_400_000).toISOString().slice(0, 10);
  const RICH_DB = {
    signedIn: true, userId: "00000000-0000-4000-8000-00000000b0b0", provider: "kakao",
    consents: ["TERMS", "PRIVACY", "AGE14"].map((t) => ({ consent_type: t, consent_version: "2026-12-v1", action: "ACCEPTED", occurred_at: new Date().toISOString() })),
    profile: { nickname: "한강러너", region_code: "서울 구로구", region_label: "서울 구로구", birth_year: 1988 },
    plans: [{ id: "p1", title: "10K 60분 안에 · 8주", status: "active", start_on: today, end_on: plus(55), plan_json: { week1: [{ date: today, day: (new Date(today).getUTCDay() + 6) % 7, title: "이지런", minutes: 30, detail: "편하게" }] } }],
    appSeen: true, quiz: { goals: ["record", "health"], level: "30min", days: [1, 3, 5, 6], race_id: null, month_km: 120 },
    deletionPending: false, taken: [], oauthOutcome: "ok", failRpc: [], raceNicknames: [],
  };
  async function memberContext({ width, seed, db, display, hint, slowAuth } = {}) {
    const context = await browser.newContext({ viewport: { width, height: width >= 1024 ? 900 : 844 }, reducedMotion: "reduce" });
    await stubWeather(context);
    await context.addInitScript(({ seed, db, display, hint }) => {
      window.__robomAuthMock = seed;
      try {
        if (db && !localStorage.getItem("robom-auth-mock:v1")) localStorage.setItem("robom-auth-mock:v1", JSON.stringify(db));
        if (hint) localStorage.setItem("robom-auth", "{}");
        if (display) localStorage.setItem("robom:display:v1", JSON.stringify(display));
      } catch { /* 없음 */ }
    }, { seed, db, display, hint });
    if (slowAuth) await context.route(/mock-backend-[^/]*\.js/, async (route) => { await new Promise((ok) => setTimeout(ok, slowAuth)); await route.continue(); });
    const page = await context.newPage();
    return { context, page, errors: watchErrors(page) };
  }
  const settled = (page) => page.waitForFunction(() => !document.querySelector('main [role="status"][aria-busy="true"]') && Boolean(document.querySelector("main h1")), null, { timeout: 20000 });

  // 새 회원: 내 정보 빈 상태 = 닉네임·동네·잠긴 배지 3개·할 일 하나(첫 플랜 시작하기) · 설정은 보조 버튼 · 목표는 가입 때 고른 답(가짜 로그인: 완주·처음·화목토)
  for (const width of [1440, 390]) {
    const { context, page, errors } = await memberContext({ width, seed: NEW_MEMBER });
    await open(page, "/me/");
    await page.locator(".me-first").waitFor();
    await settled(page);
    const main = page.locator("main");
    assert.doesNotMatch(await main.innerHTML(), EXAMPLE, `${width} 새 회원 /me/: 예시 러너 값 없음`);
    assert.match(await main.innerText(), /새벽러너[\s\S]*서울 마포구/, "내 닉네임·동네");
    assert.equal(await page.locator(".me-first-badges li").count(), 3, "처음 받을 배지 3개");
    assert.equal(await page.locator('.me-first-badges [data-got]').count(), 0, "배지는 아직 회색");
    const primary = page.locator("main .ds-btn--primary:visible, main .ui-btn--primary:visible");
    assert.equal(await primary.count(), 1, "할 일 버튼 하나");
    assert.equal((await primary.innerText()).trim(), "첫 플랜 시작하기");
    assert.equal(await primary.getAttribute("href"), "/plan/");
    assert.equal(await page.locator('.ui-head-actions a[href="/settings/"]').count(), 1, "설정은 머리줄 보조 버튼");
    await page.locator(".me-mg").waitFor();
    assert.match(await page.locator(".me-mg").innerText(), /완주[\s\S]*처음[\s\S]*주 3회 · 화목토(?!일)/, "목표는 내 답(예시 답 '기록 · 대회 · 화목토일' 아님)");
    assert.equal((await page.locator(".me-mg-edit").innerText()).trim(), "목표 바꾸기");
    assert.equal(await noOverflow(page), true, `${width} 새 회원 /me/ 가로 넘침`);
    await axe(page, `/me/ 새 회원 ${width}`);

    // 설정: 회원은 예시 값 대신 앱에서·로그인 방법 메일, 차단 줄은 버튼 없이 한 줄
    await open(page, "/settings/#privacy");
    await page.locator("#st-privacy").waitFor({ state: "visible" });
    await settled(page);
    assert.doesNotMatch(await main.innerHTML(), EXAMPLE, `${width} 새 회원 /settings/: 예시 러너 값 없음`);
    const privacy = await page.locator("#st-privacy").innerText();
    assert.doesNotMatch(privacy, /켜짐|친구만|없음/, "공개 범위: 지어낸 값 없음");
    assert.match(privacy, /앱에서/);
    const blockRow = page.locator('#st-privacy .st-row:has-text("차단한 러너")');
    assert.equal(await blockRow.locator("button, a").count(), 0, "차단 줄: 누를 것 없음(서버 창구 없음)");
    assert.match(await blockRow.innerText(), /준비 중/);
    const notify = await page.locator("#st-notify").evaluate((node) => node.textContent);
    assert.doesNotMatch(notify, /켜짐|꺼짐|밤 10시/, "알림: 켜짐·꺼짐 지어내지 않음");
    assert.match(await page.locator("#st-account").evaluate((node) => node.textContent), /Google 계정 메일/, "메일은 로그인 방법 이름");
    if (width === 390) assert.equal(await page.locator("#st-privacy").isVisible(), true, "폰: 주소 끝 #privacy 로 내용 화면");
    await axe(page, `/settings/ 개인정보 새 회원 ${width}`);
    assert.deepEqual(errors, [], `${width} 새 회원 콘솔 오류`);
    await context.close();
  }

  // 기록 있는 회원(플랜·목표·한 달 거리) + 마일·일요일 시작
  {
    const { context, page, errors } = await memberContext({ width: 820, seed: { signedIn: true }, db: RICH_DB, display: { unit: "mile", weekStart: "sun" } });
    await open(page, "/me/");
    await page.locator(".me-plan").waitFor();
    await settled(page);
    await page.waitForFunction(() => /기록 · 건강/.test(document.querySelector(".me-mg")?.textContent ?? ""));
    const main = page.locator("main");
    assert.doesNotMatch(await main.innerHTML(), EXAMPLE, "기록 있는 회원 /me/: 예시 러너 값 없음");
    assert.match(await page.locator(".me-plan").innerText(), /10K 60분 안에 · 8주[\s\S]*오늘[\s\S]*이지런/);
    assert.equal((await page.locator("main .ds-btn--primary").innerText()).trim(), "이번 주 훈련 보기");
    const goals = await page.locator(".me-mg").innerText();
    assert.match(goals, /주 4회 · 일화목토/, "요일은 일요일 시작 순서");
    assert.match(goals, /75mi/, "한 달 거리 120km → 75mi");
    await page.locator(".me-mg-edit").click();
    const dialog = page.locator("dialog[open]");
    await dialog.waitFor();
    assert.equal((await dialog.locator(".me-mg-day").first().innerText()).trim(), "일", "요일 버튼도 일요일부터");
    await dialog.locator(".me-mg-acts .ui-btn--secondary").click();
    assert.equal(await noOverflow(page), true, "820 기록 있는 회원 /me/ 가로 넘침");
    assert.deepEqual(errors, [], "기록 있는 회원 콘솔 오류");
    await context.close();
  }

  // 목표 저장 실패: 쉬운 말 한 줄, 창은 그대로(다시 누를 수 있음)
  {
    const { context, page } = await memberContext({ width: 1440, seed: { ...NEW_MEMBER, failRpc: ["save_welcome_quiz"] } });
    await open(page, "/me/");
    await page.locator(".me-mg-edit").waitFor();
    await page.locator(".me-mg-edit").click();
    const dialog = page.locator("dialog[open]");
    await dialog.locator('.me-mg-opt:has-text("건강")').click();
    await dialog.locator(".ui-btn--primary").click();
    await dialog.locator('.me-mg-err:has-text("저장 실패")').waitFor();
    assert.equal(await dialog.locator(".ui-btn--primary").isDisabled(), false, "다시 저장 누를 수 있음");
    await context.close();
  }

  // 확인 중(로그인 표시 있음 · 창구가 늦게 옴): 내 정보·설정 모두 예시 값 대신 뼈대
  for (const path of ["/me/", "/settings/"]) {
    const { context, page } = await memberContext({ width: 390, seed: NEW_MEMBER, hint: true, slowAuth: 2500 });
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
    await page.waitForTimeout(300);
    // 보이는 글에 예시 값이 없어야 한다(정적 HTML 의 예시 칸은 로그인 표시가 있으면 visibility:hidden).
    assert.doesNotMatch(await page.locator("main").innerText(), EXAMPLE, `${path} 확인 중: 보이는 예시 값 없음`);
    await page.locator('main [role="status"][aria-busy="true"]').first().waitFor();
    await settled(page);
    assert.doesNotMatch(await page.locator("main").innerHTML(), EXAMPLE, `${path} 확인 뒤: 예시 값 없음`);
    await context.close();
  }

  // 손님 미리 보기 + 마일 · 시속: 내 정보 숫자가 설정을 따른다(km 글자 없음)
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    await stubWeather(context);
    await context.addInitScript(() => { try { localStorage.setItem("robom:display:v1", JSON.stringify({ unit: "mile", pace: "per" })); } catch { /* 없음 */ } });
    const page = await context.newPage();
    await open(page, "/me/");
    await page.waitForFunction(() => /mi/.test(document.querySelector(".me-prof-tot")?.textContent ?? ""));
    assert.match(await page.locator(".me-prof-tot").innerText(), /1,501\s*mi/, "누적 2,416km → 1,501mi");
    assert.match(await page.locator(".me-bests-t").innerText(), /8:24\s*\/mi/, "10K 페이스 5:13/km → 8:24/mi");
    for (const sel of [".me-prof-tot", ".me-bests-t", ".me-tot", ".me-year-big", ".me-shoes", ".me-season-km"]) assert.doesNotMatch(await page.locator(sel).innerText(), /\bkm\b|\/km/, `${sel}: km 없음`);
    await context.close();
  }
  console.log(`me·settings e2e (${process.env.BROWSER === "webkit" ? "webkit" : "chromium"}): 1440·1280·834·390 · 새 회원·기록 있는 회원·확인 중 예시 값 0 · 마일 통과`);
} finally {
  await browser.close();
  server?.close();
}
