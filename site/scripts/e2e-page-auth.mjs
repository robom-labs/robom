// 로그인·가입을 실제 배포 결과(dist/static)에서 브라우저로 확인한다(R5 §6-1).
// ① 로그인 값이 없는 빌드(지금 시험 빌드): 로그인 준비 중 · 가입 단계 잠김 · 콜백 주소 지우기.
// ② 가짜 창구(window.__robomAuthMock, 서버에 아무것도 안 보냄): 버튼 상태(취소·오류·다른 브라우저·앱 안 브라우저·다른 방법으로 가입된 계정)와
//    카카오 → 약관 → 프로필 → 질문 → 휴대폰 → 오늘 첫 방문(플랜 고르기), 다시 온 사람 / → /today/, 로그아웃까지. 모든 상태에서 글자 맞춤 검사.
// SHOTS=1 이면 PC 1024·1280·1440·1920 과 768·360 화면을 /Volumes/러닝봄작업/임시/site-shots-s4/auth/ (또는 SHOTS_DIR) 에 남긴다.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const port = Number(process.env.E2E_AUTH_PORT ?? 4194);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const shotsDir = process.env.SHOTS ? (process.env.SHOTS_DIR ?? "/Volumes/러닝봄작업/임시/site-shots-s4/auth") : null;
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
// 글자 맞춤 검사기(MASTER_PLAN §3-2 §9-2). 작업 폴더에 있으면 모든 상태·폭에서 돌리고 0개여야 한다(CI 처럼 없으면 건너뜀).
const fitcheckPath = process.env.FITCHECK ?? "/Volumes/러닝봄작업/robom-site-work/tools/fitcheck.js";
const fitcheckSource = await readFile(fitcheckPath, "utf8").catch(() => null);
const fitIssues = [];
async function fit(page, name) {
  if (!fitcheckSource) return;
  await page.evaluate(() => document.fonts?.ready);
  // fitcheck-run 과 같이 화면 높이를 쪽 전체로 늘려서 본다(덮임 검사가 화면 안만 보므로).
  const size = page.viewportSize();
  const full = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
  if (full > size.height) { await page.setViewportSize({ width: size.width, height: full }); await page.waitForTimeout(300); }
  await page.evaluate(fitcheckSource);
  const found = await page.evaluate(() => window.__fitcheck());
  if (full > size.height) await page.setViewportSize(size);
  const path = new URL(page.url()).pathname;
  for (const item of found) fitIssues.push({ page: name, path, width: size.width, ...item });
}

function weatherFixture(url) {
  const base = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const next = new Date(Date.now() + 33 * 3_600_000).toISOString().slice(0, 10);
  const time = [base, next].flatMap((day) => Array.from({ length: 24 }, (_, hour) => `${day}T${String(hour).padStart(2, "0")}:00`));
  const fill = (make) => time.map((_, index) => make(index % 24));
  if (url.includes("air-quality")) return { hourly: { time, pm2_5: fill(() => 12) } };
  return {
    hourly: {
      time, temperature_2m: fill((hour) => 4 + Math.round(6 * Math.sin(((hour - 8) / 24) * Math.PI * 2))), apparent_temperature: fill((hour) => 2 + Math.round(6 * Math.sin(((hour - 8) / 24) * Math.PI * 2))),
      relative_humidity_2m: fill(() => 55), dew_point_2m: fill(() => -3), precipitation_probability: fill(() => 0), precipitation: fill(() => 0), wind_speed_10m: fill(() => 2), uv_index: fill(() => 1), weather_code: fill(() => 1),
    },
    daily: { sunrise: [`${base}T07:30`, `${next}T07:31`], sunset: [`${base}T17:15`, `${next}T17:15`] },
  };
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
if (shotsDir) await mkdir(shotsDir, { recursive: true });

async function context({ width = 1440, height = 1000, mock = null, userAgent } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", ...(userAgent ? { userAgent } : {}) });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(weatherFixture(route.request().url())) }));
  await stubKmaWeather(ctx); // 날씨: 기상청 예보 파일(s4-weather 합친 뒤)
  if (mock) await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, mock);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  // 로그인·가입 쪽은 바깥 주소를 부르지 않는다(날씨만 예외, 시험에서는 가짜로 답함). Supabase 도 가짜라 나가는 요청이 없어야 한다.
  page.on("request", (request) => { const url = request.url(); if (/^https?:/.test(url) && !url.startsWith(baseUrl) && !/open-meteo\.com/.test(url) && request.resourceType() !== "document") errors.push(`external request: ${url}`); });
  return { ctx, page, errors };
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 4).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function shot(page, name) {
  await fit(page, name);
  if (!shotsDir) return;
  const width = page.viewportSize().width;
  await page.waitForTimeout(150);
  await page.screenshot({ path: resolve(shotsDir, `${name}-${width}.png`), fullPage: true });
}
async function go(page, path) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
}

try {
  // ── ① 로그인 값이 없는 빌드 ──
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await context({ width, height: width < 768 ? 800 : 1000 });
    await go(page, "/login/");
    await page.waitForSelector('.au-card[data-state="unconfigured"]');
    assert.equal(await page.locator(".au-btn[disabled]").count(), 3, `${width}: 잠긴 버튼 3개`);
    assert.match(await page.locator(".au-card").innerText(), /로그인 준비 중/);
    assert.equal(await noOverflow(page), true, `${width}: 로그인 가로 넘침`);
    await axe(page, `로그인 준비 중 ${width}`);
    await shot(page, "login-unconfigured");
    await go(page, "/welcome/terms/");
    await page.waitForSelector(".wc-hold h1");
    assert.equal((await page.locator(".wc-hold h1").innerText()).trim(), "로그인 준비 중", `${width}: 가입 단계 잠김`);
    await shot(page, "welcome-unconfigured");
    await axe(page, `가입 단계 잠김 ${width}`);
    await go(page, "/auth/callback/?code=must-not-render&state=x");
    await page.waitForFunction(() => location.search === "");
    assert.equal((await page.locator("body").innerText()).includes("must-not-render"), false);
    await go(page, "/today/");
    await page.waitForSelector(".sh-preview");
    assert.match(await page.locator(".sh-preview").innerText(), /예시 러너의 화면 · 앱에서 달리면 내 기록으로/);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await ctx.close();
  }

  // ── ② 가짜 창구: 로그인 화면 상태 ──
  {
    const { ctx, page, errors } = await context({ mock: { signedIn: false } });
    await go(page, "/login/");
    await page.waitForSelector('.au-card[data-state="ready"]');
    assert.deepEqual(await page.locator(".au-btn").evaluateAll((items) => items.map((item) => item.dataset.p)), ["kakao", "naver", "google"]);
    for (const [e, text] of [["cancelled", /로그인 취소/], ["error", /연결 실패/], ["other-browser", /처음 연 브라우저에서 다시 시도/], ["storage", /로그인 저장 불가/]]) {
      await go(page, `/login/?e=${e}`);
      await page.waitForSelector(".au-notice");
      assert.match(await page.locator(".au-notice").innerText(), text, e);
      await shot(page, `login-${e}`);
    }
    await go(page, "/login/?e=cancelled");
    await page.waitForSelector(".au-notice");
    await axe(page, "로그인 취소 상태");
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  {
    const { ctx, page } = await context({ width: 390, height: 844, mock: { signedIn: false }, userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 KAKAOTALK 10.8.0" });
    await go(page, "/login/");
    await page.waitForSelector(".au-inapp");
    assert.match(await page.locator(".au-inapp").innerText(), /Chrome·Safari에서 열기/);
    await ctx.close();
  }
  {
    // 다른 방법으로 가입된 계정: 이 브라우저는 카카오를 썼는데 Google 로 빈 계정이 생김.
    const { ctx, page } = await context({ mock: { signedIn: false } });
    await go(page, "/login/");
    await page.evaluate(() => localStorage.setItem("robom:last-provider", "kakao"));
    await page.locator('.au-btn[data-p="google"]').click();
    await page.waitForURL(/\/login\/\?e=other-provider&p=kakao/);
    await page.waitForSelector('.au-card[data-state="other-provider"]');
    // data-state 가 먼저 바뀌고 글은 다음 그림에서 바뀔 수 있다(CI에서 한 번 기본 카드 글을 읽음) → 글이 바뀔 때까지 기다린다.
    await page.waitForFunction(() => /이미 가입한 계정이 있어요/.test(document.querySelector(".au-card")?.innerText ?? ""));
    assert.match(await page.locator(".au-card").innerText(), /이미 가입한 계정이 있어요/);
    assert.match(await page.locator(".au-card").innerText(), /지난 로그인 · 카카오/);
    assert.match(await page.locator(".au-card").innerText(), /카카오로 계속하기/);
    await shot(page, "login-other-provider");
    await ctx.close();
  }

  // ── ② 가짜 창구: 가입 4단계 끝까지(PC 1280·1440·1920·1024 먼저, 그다음 768·360) ──
  for (const [width, height] of [[1440, 1000], [1280, 800], [1920, 1080], [1024, 768], [768, 1024], [360, 800]]) {
    const { ctx, page, errors } = await context({ width, height, mock: { signedIn: false, takenNicknames: ["러너", "피리"] } });
    await go(page, "/login/");
    await page.waitForSelector('.au-card[data-state="ready"]');
    await shot(page, "login");
    await page.locator('.au-btn[data-p="kakao"]').click();
    await page.waitForSelector('.au-card[data-state="connecting"]');
    assert.match(await page.locator('.au-btn[data-p="kakao"]').innerText(), /카카오 연결 중/);
    assert.equal(await page.locator('.au-btn[data-p="naver"]').isDisabled(), true, `${width}: 연결 중 다른 버튼 잠금`);
    await shot(page, "login-connecting");
    await page.waitForURL(/\/welcome\/terms\/$/);
    assert.equal(new URL(page.url()).search, "", `${width}: 콜백 주소가 지워짐`);

    // ① 약관
    await page.waitForSelector(".wc-step h1");
    assert.equal((await page.locator(".wc-step h1").innerText()).trim(), "약관 동의");
    assert.ok((await page.locator(".wc-term-lb").allInnerTexts()).includes("건강 정보 · 심박 · 몸무게"), `${width}: 건강 정보 줄`);
    assert.equal(await page.locator(".wc-terms .wc-term").count(), 6, `${width}: 필수 3 + 선택 3`);
    assert.equal(await page.getByText("위치기반서비스 이용약관", { exact: true }).count(), 1, `${width}: 위치정보는 안내 링크만(동의 줄 아님)`);
    const next = page.locator(".wc-actions .ui-btn--primary");
    assert.equal(await next.isDisabled(), true, `${width}: 필수 전엔 잠김`);
    await shot(page, "welcome-terms");
    await page.locator(".wc-term").first().locator(".wc-term-more").click();
    await page.locator(".wc-all").click();
    assert.equal(await next.isDisabled(), false);
    await axe(page, `약관 ${width}`);
    await next.click();

    // ② 프로필
    await page.waitForURL(/\/welcome\/profile\/$/);
    await page.waitForSelector("#wc-nick");
    // 닉네임은 "중복 확인"을 눌러야 결과(§15-24) — 자세한 상태는 e2e-page-nickname.mjs
    await page.fill("#wc-nick", "피리");
    assert.equal(await page.locator('.nk-msg[data-s="idle"]').count(), 1, `${width}: 확인 전`);
    await page.locator(".nk-check").click();
    await page.waitForSelector('.nk-msg[data-s="taken"]');
    await page.fill("#wc-nick", "새벽러너");
    await page.press("#wc-nick", "Enter");
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    // §57: 출생연도 처음 값 1990 · "나만 보기"·"시군구 231곳 · 설정에서 변경" 글 없음
    assert.equal(await page.locator("#wc-year").inputValue(), "1990", `${width}: 출생연도 기본 1990`);
    assert.doesNotMatch(await page.locator(".wc-step").innerText(), /나만 보기|설정에서 변경/, `${width}: 지운 글`);
    // §57: "내 위치 확인하기" → 지금 위치가 든 시·군·구(구로구 고척동 = 양천구청이 더 가까운 자리)로 동네가 채워짐
    await page.evaluate(() => {
      const geo = { getCurrentPosition(ok) { setTimeout(() => ok({ coords: { latitude: 37.4982, longitude: 126.8672 } }), 50); }, watchPosition() { return 0; }, clearWatch() {} };
      Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
    });
    await page.locator(".wc-loc-btn").click();
    await page.waitForFunction(() => document.querySelector(".wc-loc-say b")?.textContent === "서울 구로구");
    assert.equal(await page.locator('.wc-sgg .wc-chip[aria-pressed="true"]').innerText(), "구로구", `${width}: 위치로 고른 동네가 눌린 칩`);
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), /37\.49|126\.86/, `${width}: 좌표를 남기지 않음`);
    await shot(page, "welcome-profile-located");
    // 직접 고르기도 그대로(위치를 못 쓰는 사람)
    await page.locator(".wc-sido .wc-chip", { hasText: "인천" }).click();
    await page.locator(".wc-sgg .wc-chip", { hasText: "제물포구" }).click();
    const boundary = new Date().getFullYear() - 14;
    await page.selectOption("#wc-year", String(boundary));
    await page.waitForSelector(".wc-bday");
    await shot(page, "welcome-profile-birthday");
    await page.locator(".wc-bday .wc-chip", { hasText: "아니요" }).click();
    await page.waitForSelector("text=만 14세부터 가입");
    await shot(page, "welcome-profile-under14");
    await page.locator("button", { hasText: "출생연도 다시 선택" }).click();
    await page.selectOption("#wc-year", "1995");
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    await shot(page, "welcome-profile");
    await axe(page, `프로필 ${width}`);
    await page.locator(".wc-actions .ui-btn--primary").click();

    // ③ 질문
    await page.waitForURL(/\/welcome\/quiz\/$/);
    await page.waitForSelector(".wc-goal");
    // §57: 목표 칸 사진 5장이 실제로 보임
    await page.waitForFunction(() => [...document.querySelectorAll(".wc-goal img")].filter((img) => img.complete && img.naturalWidth > 0).length === 5);
    assert.equal((await page.locator(".wc-quiz .wc-why").innerText()).trim(), "나중에 변경 가능");
    assert.deepEqual(await page.locator(".wc-use").allInnerTexts(), ["→ 추천 플랜 · 훈련", "→ 페이스 구간", "→ 플랜 요일 · 알림"]);
    assert.match(await page.locator(".wc-count").innerText(), /3\s*\/\s*4/, `${width}: 3/4`);
    // 목표는 1~3개(§15-3): 넷째는 눌리지 않는다.
    for (const goal of ["health", "record", "race"]) await page.locator(`.wc-goal[data-g="${goal}"]`).click();
    assert.equal(await page.locator('.wc-goal[aria-pressed="true"]').count(), 3, `${width}: 목표 3개까지`);
    assert.equal(await page.locator('.wc-goal[data-g="diet"]').getAttribute("aria-disabled"), "true", `${width}: 넷째 목표는 잠김`);
    await page.locator('.wc-goal[data-g="race"]').click();
    if (width < 768) await page.locator(".wc-q[data-focus] .wc-qnext").click();
    await page.locator(".wc-level").first().click();
    if (width < 768) await page.locator(".wc-q[data-focus] .wc-qnext").click();
    assert.match(await page.locator(".wc-q:has(.wc-days) .wc-fb").innerText(), /쉬는 날/);
    await shot(page, "welcome-quiz");
    await axe(page, `질문 ${width}`);
    await page.locator(".wc-actions .ui-btn--primary").click();

    // ④ 휴대폰 (플랜 단계 없음, §39)
    await page.waitForURL(/\/welcome\/app\/$/);
    await page.waitForSelector(".wc-app h1");
    assert.match(await page.locator(".wc-count").innerText(), /4\s*\/\s*4/, `${width}: 4/4`);
    assert.match(await page.locator(".wc-phone").innerText(), /앱에서도 이 계정으로 바로 로그인/);
    assert.doesNotMatch(await page.locator(".wc-phone").innerText(), /앱 준비 중|새 앱 출시|애플워치/, "가입 마지막 단계: 앱은 이미 나와 있음(§47)");
    assert.equal(await page.locator(".wc-qr").isVisible(), width >= 768, `${width}: QR 은 넓은 화면만`);
    assert.equal(await page.locator(".wc-play").isVisible(), width < 1100, `${width}: Play 버튼은 폰·태블릿`);
    if (width >= 1280) assert.equal(await page.locator(".wc-preview").isVisible(), true, `${width}: PC 오른쪽 미리 보기 카드`);
    await shot(page, "welcome-app");
    await axe(page, `휴대폰 ${width}`);
    await page.locator(".wc-actions .ui-btn--primary").click();

    // 오늘 첫 방문
    await page.waitForURL(/\/today\/$/);
    // §4-17: 오늘 화면 위 띠 그대로(비 한 줄 · 답 문장 · 큰 점수 · 24시간 띠), 동네는 가입 때 고른 곳.
    await page.waitForFunction(() => window.localStorage.getItem("robom:region:v1") === "인천 제물포구");
    await page.waitForSelector(".td-rain");
    assert.doesNotMatch(await page.locator("main").innerText(), /같은 계정으로 로그인/, `${width}: 아직 못 하는 앱 로그인 할 일 없음`);
    assert.equal(await page.locator(".sh-preview").count(), 0, `${width}: 회원에게 미리 보기 띠 없음`);
    assert.equal(await page.locator(".mb-check li[data-done]").count(), 0, `${width}: 플랜은 아직 없음(가입에 플랜 단계 없음)`);
    await page.waitForFunction(() => document.querySelector(".mb-first h2")?.innerText.trim() === "첫 달리기 20분 걷뛰기");
    await page.waitForFunction(() => /^\d+$/.test(document.querySelector(".td-hero .sky-gin .num")?.textContent ?? ""));
    assert.equal(await page.locator(".td-hero .sky-band").count(), 1, `${width}: 24시간 띠`);
    assert.equal(await noOverflow(page), true, `${width}: 오늘 가로 넘침`);
    await shot(page, "today-first");
    await axe(page, `오늘 첫 방문 ${width}`);
    // 원하는 사람만 플랜 고르기 → 이번 주가 보인다. 목표(건강·기록)에 맞춰 10K 가 먼저(§15-3).
    assert.deepEqual(await page.locator(".mb-picks b").allInnerTexts(), ["10K 60분", "첫 5K", "하프"]);
    await page.locator(".mb-picks button", { hasText: "첫 5K" }).click();
    await page.waitForSelector(".mb-week");
    assert.equal(await page.locator(".mb-check li[data-done]").count(), 1, `${width}: 첫 플랜 체크`);
    assert.ok(await page.locator(".mb-week li[data-run]").count() >= 2, `${width}: 이번 주 달리는 날`);
    await page.waitForFunction(() => /^\d+$/.test(document.querySelector(".td-hero .sky-gin .num")?.textContent ?? ""));
    await shot(page, "today-first-plan");
    await axe(page, `오늘 플랜 고른 뒤 ${width}`);

    // 다시 온 사람: / → /today/, /login/ → /today/ (그리기 전에 주소가 바뀌므로 goto 가 끊겨도 된다)
    await page.goto(`${baseUrl}/`).catch(() => {});
    await page.waitForURL(/\/today\/$/);
    await page.goto(`${baseUrl}/login/`).catch(() => {});
    await page.waitForURL(/\/today\/$/);
    // 다른 회원 화면은 예시 자료 대신 빈 상태
    await go(page, "/log/");
    await page.waitForSelector(".mb-view");
    assert.match(await page.locator(".mb-view").innerText(), /아직 기록이 없어요/);
    // 설정 › 로그아웃·탈퇴 칸(계정 카드가 제목 위가 아니라 이 칸 안, QA 13) → 로그아웃 → 손님
    await go(page, "/settings/#leave");
    await page.waitForSelector("#st-leave .mb-account", { state: "visible" });
    assert.doesNotMatch(await page.locator(".st").innerText(), /예시 러너|2 \/ 3개 사용 중|참여 중인 톡방 3개/, `${width}: 회원 설정에 예시 러너 값 없음`);
    await shot(page, "settings-account");
    await page.locator(".mb-account button", { hasText: "이 브라우저에서 로그아웃" }).click();
    await page.waitForURL(`${baseUrl}/`);
    await page.waitForSelector(".ld-top");
    assert.equal(await page.evaluate(() => localStorage.getItem("robom-auth")), null, `${width}: 세션 표시 지움`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await ctx.close();
  }

  // ── 가입 중간에 나갔다 오면 빠진 단계부터 ──
  {
    const { ctx, page } = await context({ mock: { signedIn: true, state: { termsOk: true } } });
    await page.goto(`${baseUrl}/today/`).catch(() => {});
    await page.waitForURL(/\/welcome\/profile\/$/);
    await page.goto(`${baseUrl}/welcome/app/`).catch(() => {});
    await page.waitForURL(/\/welcome\/profile\/$/);
    await ctx.close();
  }
  // ── 필수를 끝낸 사람은 질문을 건너뛰었어도 로그인하면 바로 오늘로. 플랜 단계 주소는 없다(§39) ──
  {
    const { ctx, page } = await context({ mock: { signedIn: false, state: { termsOk: true, profileOk: true } } });
    await go(page, "/login/");
    await page.waitForSelector('.au-card[data-state="ready"]');
    await page.locator('.au-btn[data-p="kakao"]').click();
    await page.waitForURL(/\/today\/$/);
    const status = await page.goto(`${baseUrl}/welcome/plan/`).then((response) => response?.status());
    assert.equal(status, 404, "플랜 단계 주소는 없다");
    await ctx.close();
  }
  // ── 미리 보기 화면을 바로 연 회원(가입 마침, 플랜 없음) ──
  for (const [width, height] of [[1440, 1000], [1280, 800], [1920, 1080], [1024, 768], [768, 1024], [360, 800]]) {
    const { ctx, page } = await context({ width, height, mock: { signedIn: true, provider: "naver", nickname: "주말러너", regionLabel: "전남광주 순천시", state: { termsOk: true, profileOk: true } } });
    await go(page, "/today/");
    await page.waitForSelector(".mb-first h2");
    await page.waitForFunction(() => document.querySelector(".mb-first h2")?.innerText.trim() === "첫 달리기 20분 걷뛰기");
    assert.equal(await page.locator(".mb-picks button").count(), 3, `${width}: 플랜 고르기 3개`);
    await page.waitForFunction(() => /^\d+$/.test(document.querySelector(".td-hero .sky-gin .num")?.textContent ?? ""));
    await shot(page, "today-first-noplan");
    await ctx.close();
  }
  if (fitcheckSource) {
    await writeFile("/Volumes/러닝봄작업/임시/auth-fitcheck.json", `${JSON.stringify(fitIssues, null, 1)}\n`).catch(() => {});
    // 이 가지가 맡은 쪽(/login/·/welcome/·/auth/callback/)은 0개여야 한다. 다른 쪽(오늘·설정 틀 등)은 기록만 남겨 합치기 담당에게 넘긴다.
    const mine = fitIssues.filter((item) => /^\/(login|welcome|auth)\//.test(item.path));
    assert.deepEqual(mine, [], `글자 맞춤 문제 ${mine.length}개: ${JSON.stringify(mine.slice(0, 40))}`);
  }
  console.log(`auth e2e: 준비 중 상태 · 로그인 상태 5종 · 가입 4단계(1280·1440·1920·1024·768·360) · 플랜 고르기 · 이어 하기 · 로그아웃 통과 · 글자 맞춤 ${fitcheckSource ? "0" : "건너뜀"}${shotsDir ? ` · 화면 ${shotsDir}` : ""}`);
} finally {
  if (fitcheckSource) await writeFile("/Volumes/러닝봄작업/임시/auth-fitcheck.json", `${JSON.stringify(fitIssues, null, 1)}\n`).catch(() => {});
  await browser.close();
  server?.close();
}
