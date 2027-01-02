// 로그인·가입을 실제 배포 결과(dist/static)에서 브라우저로 확인한다(R5 §6-1).
// ① 로그인 값이 없는 빌드(지금 시험 빌드): 로그인 준비 중 · 가입 단계 잠김 · 콜백 주소 지우기.
// ② 가짜 창구(window.__robomAuthMock, 서버에 아무것도 안 보냄): 버튼 상태(취소·오류·다른 브라우저·앱 안 브라우저·다른 방법으로 가입된 계정)와
//    카카오 → 약관 → 프로필 → 질문 → 휴대폰 → 오늘 첫 방문(플랜 고르기), 다시 온 사람 / → /today/, 로그아웃까지. 모든 상태에서 글자 맞춤 검사.
// 가입 단계(약관 → 프로필 → 질문 → 휴대폰 → 첫 오늘)는 e2e-page-welcome.mjs 로 떼어 냈다(대개편 10). BROWSER=webkit 로 웹킷.
// SHOTS=1 이면 PC 1024·1280·1440·1920 과 768·360 화면을 /Volumes/러닝봄작업/임시/site-shots-s4/auth/ (또는 SHOTS_DIR) 에 남긴다.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const port = Number(process.env.E2E_AUTH_PORT ?? 4194);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const shotsDir = process.env.SHOTS ? (process.env.SHOTS_DIR ?? "/Volumes/러닝봄작업/임시/site-shots-s4/auth") : null;
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
// 글자 맞춤 검사기(MASTER_PLAN §3-2 §9-2, 저장소 안 scripts/lib/fitcheck.js). 모든 상태·폭에서 돌리고 0개여야 한다(외장 하드 없이도 같은 검사).
const fitcheckPath = process.env.FITCHECK ?? new URL("./lib/fitcheck.js", import.meta.url);
const fitcheckSource = await readFile(fitcheckPath, "utf8").catch(() => null);
const fitIssues = [];
const fitReport = new URL(`../screenshots/auth-fitcheck-${browserName}.json`, import.meta.url);
const saveFitReport = () => mkdir(new URL("../screenshots/", import.meta.url), { recursive: true }).then(() => writeFile(fitReport, `${JSON.stringify(fitIssues, null, 1)}\n`)).catch(() => {});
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
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH && browserName === "chromium" ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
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
    // 가입 단계 잠김(4단계 모두)은 e2e-page-welcome.mjs
    await go(page, "/auth/callback/?code=must-not-render&state=x");
    await page.waitForFunction(() => location.search === "");
    assert.equal((await page.locator("body").innerText()).includes("must-not-render"), false);
    await go(page, "/today/");
    await page.waitForSelector(".sh-preview");
    assert.match(await page.locator(".sh-preview").innerText(), /예시 러너의 화면, 앱에서 달리면 내 기록으로/);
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
    await page.waitForSelector('.au-card[data-state="ready"]');
    // 안드로이드의 앱 안 브라우저: 글로 시키지 않고, Google 을 누르면 이 쪽이 Chrome 에서 열린다
    assert.equal(await page.locator(".au-inapp").count(), 0);
    await page.locator('.au-btn[data-p="google"]').click();
    await page.waitForTimeout(500);
    assert.doesNotMatch(await page.locator(".au-card").innerText(), /연결 중|Chrome이나 Safari/);
    await ctx.close();
  }
  {
    // 아이폰의 앱 안 브라우저: 다른 브라우저를 대신 열 수 없어 글로 알린다
    const { ctx, page } = await context({ width: 390, height: 844, mock: { signedIn: false }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.8.0" });
    await go(page, "/login/");
    await page.waitForSelector(".au-inapp");
    assert.match(await page.locator(".au-inapp").innerText(), /Chrome이나 Safari에서 열어 주세요/);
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
    assert.match(await page.locator(".au-card").innerText(), /지난번에는 카카오로 로그인했어요/);
    assert.match(await page.locator(".au-card").innerText(), /카카오로 계속하기/);
    await shot(page, "login-other-provider");
    await ctx.close();
  }

  // ── ② 가짜 창구: 로그인 → 카카오 연결 중 → 콜백 주소 지움 → 약관(PC 1280·1440·1920·1024, 768·360) ──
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

    // 약관 → 프로필 → 질문 4개 → 휴대폰 → 오늘 첫 방문 · 다시 온 사람 · 로그아웃은 e2e-page-welcome.mjs(가입 묶음 10)가 같은 폭으로 이어서 본다.
    await page.waitForSelector(".wc-step h1");
    assert.equal((await page.locator(".wc-step h1").innerText()).trim(), "약관 동의", `${width}: 처음 가입은 약관부터`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await ctx.close();
  }

  // (가입 중간에 나갔다 오면 빠진 단계부터 → e2e-page-welcome.mjs)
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
    await page.locator(".t3-rail").filter({ visible: true }).first().waitFor();
    assert.equal(await page.locator(".mb-first, .mb-picks").count(), 0, `${width}: 플랜 없는 회원 오늘에 플랜 고르기 없음(§57)`);
    await page.waitForFunction(() => /^-?\d+°$/.test(document.querySelector(".t3-hero .t3-temp")?.textContent ?? ""));
    await shot(page, "today-first-noplan");
    await ctx.close();
  }
  if (fitcheckSource) {
    await saveFitReport();
    // 이 가지가 맡은 쪽(/login/·/welcome/·/auth/callback/)은 0개여야 한다. 다른 쪽(오늘·설정 틀 등)은 기록만 남겨 합치기 담당에게 넘긴다.
    const mine = fitIssues.filter((item) => /^\/(login|welcome|auth)\//.test(item.path));
    assert.deepEqual(mine, [], `글자 맞춤 문제 ${mine.length}개: ${JSON.stringify(mine.slice(0, 40))}`);
  }
  console.log(`auth e2e (${browserName}): 준비 중 상태 · 로그인 상태 5종 · 로그인→약관(1280·1440·1920·1024·768·360) · 필수 끝낸 사람 · 미리 보기 회원 · 글자 맞춤 ${fitcheckSource ? "0" : "건너뜀"}${shotsDir ? ` · 화면 ${shotsDir}` : ""}`);
} finally {
  if (fitcheckSource) await saveFitReport();
  await browser.close();
  server?.close();
}
