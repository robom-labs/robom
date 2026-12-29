// 가입(대개편 10)을 실제 배포 결과(dist/static)에서 브라우저로 확인한다. e2e-page-auth.mjs 에서 가입 부분을 떼어 왔다(검사는 줄이지 않고 더함).
// ① 로그인 값이 없는 빌드: 가입 단계 잠김("로그인 준비 중").
// ② 가짜 창구(window.__robomAuthMock, 서버에 아무것도 안 보냄): 카카오 → 약관 → 프로필 → 질문 4개 → 휴대폰 → 오늘 첫 방문,
//    다시 온 사람 / → /today/, 로그아웃까지(PC 1440·1280·1920·1024, 태블릿 820·768, 폰 390·360). 모든 상태에서 글자 맞춤 검사.
//    + 가입 중간에 나갔다 오면 빠진 단계부터, 끝낸 회원이 약관·프로필을 열면 오늘(또는 휴대폰 안내)로.
// 새로 지키는 것(대개편 10 1단계): 약관 위치 문구(누를 때만 · 좌표는 이 기기에서만 · 서버엔 시·군·구만), "다음"이 꺼지면 이유 한 줄,
//   질문 4개(목표 · 지금 실력 · 주 몇 번 · 요일), 쓰는 곳 안내는 알약 아닌 글자, 폰은 아래 버튼 하나와 "질문 n / 4" 숫자 하나,
//   답이 서버(가짜 창구)에 그대로, 마지막 단계에 "나중에"·"앱 준비 중" 없음, 용어 권하기가 보이고 사전(/dict/#beginner)으로 이어짐.
// BROWSER=webkit 로 웹킷. E2E_WELCOME_PORT 로 포트. SHOTS=1 이면 SHOTS_DIR(없으면 screenshots/welcome)에 쪽마다 사진.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browserType = browserName === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_WELCOME_PORT ?? 4212);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const shotsDir = process.env.SHOTS ? resolve(process.env.SHOTS_DIR ?? new URL("../screenshots/welcome", import.meta.url).pathname) : null;
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
// 글자 맞춤 검사기(lib/fitcheck.js, 저장소 안). 모든 상태·폭에서 돌리고 가입 쪽은 0개여야 한다.
const fitcheckSource = await readFile(process.env.FITCHECK ?? new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const fitIssues = [];
async function fit(page, name) {
  await page.evaluate(() => document.fonts?.ready);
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
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH && browserName === "chromium" ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
if (shotsDir) await mkdir(shotsDir, { recursive: true });

async function context({ width = 1440, height = 1000, mock = null, init = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(weatherFixture(route.request().url())) }));
  await stubKmaWeather(ctx);
  if (mock) await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, mock);
  if (init) await ctx.addInitScript(init);
  // 위치 요청 세기: 가입 화면은 누르기 전 0번이어야 한다(0-B 위치 한 창구).
  await ctx.addInitScript(() => {
    window.__geoAsks = 0;
    const geo = navigator.geolocation;
    if (geo) {
      const ask = geo.getCurrentPosition.bind(geo);
      geo.getCurrentPosition = (...args) => { window.__geoAsks += 1; return ask(...args); };
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  // 콘솔 오류가 어느 이동 사이에 났는지 보이게: 주 화면의 이동 요청 · 넘어감 · 오류를 차례로 적는다(실패 글에 끝 20줄).
  const timeline = [];
  const pushError = errors.push.bind(errors);
  Object.defineProperty(errors, "push", { enumerable: false, value: (...items) => { for (const item of items) timeline.push(`오류 ${String(item).split("\n")[0]}`); return pushError(...items); } });
  page.on("request", (request) => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) timeline.push(`이동 요청 ${request.url().replace(baseUrl, "")}`); });
  page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) timeline.push(`넘어감 ${frame.url().replace(baseUrl, "")}`); });
  page.timeline = () => timeline.slice(-20).join("\n");
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${message.text()}${message.location()?.url ? ` @ ${message.location().url}` : ""} (쪽 ${page.url().replace(baseUrl, "")})`); });
  page.on("response", (response) => { if (response.status() >= 400 && response.url().startsWith(baseUrl)) errors.push(`${response.status()} ${response.url().slice(baseUrl.length)}`); });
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
  await page.waitForTimeout(150);
  await page.screenshot({ path: resolve(shotsDir, `${browserName}-${name}-${page.viewportSize().width}.png`), fullPage: true });
}
async function go(page, path) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
}
/** 보이는 주 버튼(화면마다 하나). */
const visiblePrimaries = (page) => page.locator(".wc-actions .ds-btn--primary").evaluateAll((items) => items.filter((item) => item.offsetParent !== null).map((item) => item.textContent.trim()));
const mockDb = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("robom-auth-mock:v1") ?? "null"));

let flows = 0;
try {
  // ── ① 로그인 값이 없는 빌드: 가입 단계 잠김 ──
  for (const width of [1440, 360]) {
    const { ctx, page, errors } = await context({ width, height: width < 768 ? 800 : 1000 });
    for (const step of ["terms", "profile", "quiz", "app"]) {
      await go(page, `/welcome/${step}/`);
      await page.waitForSelector(".wc-hold h1");
      assert.equal((await page.locator(".wc-hold h1").innerText()).trim(), "로그인 준비 중", `${width} ${step}: 가입 단계 잠김`);
    }
    assert.match(await page.locator(".wc-hold").innerText(), /질문 4개/, `${width}: 준비 중 안내도 질문 4개`);
    await shot(page, "welcome-unconfigured");
    await axe(page, `가입 단계 잠김 ${width}`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류\n${page.timeline()}`);
    await ctx.close();
  }

  // ── ② 가짜 창구: 가입 4단계 끝까지 ──
  for (const [width, height] of [[1440, 1000], [1280, 800], [1920, 1080], [1024, 768], [820, 1180], [768, 1024], [390, 844], [360, 800]]) {
    const phone = width < 600;
    const { ctx, page, errors } = await context({ width, height, mock: { signedIn: false, takenNicknames: ["러너", "피리"] } });
    await go(page, "/login/");
    await page.waitForSelector('.au-card[data-state="ready"]');
    await page.locator('.au-btn[data-p="kakao"]').click();
    await page.waitForURL(/\/welcome\/terms\/$/);
    assert.equal(new URL(page.url()).search, "", `${width}: 콜백 주소가 지워짐`);

    // ① 약관
    await page.waitForSelector(".wc-step h1");
    assert.equal((await page.locator(".wc-step h1").innerText()).trim(), "약관 동의");
    assert.ok((await page.locator(".wc-term-lb").allInnerTexts()).includes("건강 정보 · 심박 · 몸무게"), `${width}: 건강 정보 줄`);
    assert.equal(await page.locator(".wc-terms .wc-term").count(), 6, `${width}: 필수 3 + 선택 3`);
    assert.equal(await page.getByText("위치기반서비스 이용약관", { exact: true }).count(), 1, `${width}: 위치정보는 안내 링크만(동의 줄 아님)`);
    // 위치 문구(법): 실제 동작 그대로(방침과 같은 뜻 · loc.auto 꺼짐) — 누를 때만 · 좌표는 이 기기에서만 · 서버엔 시·군·구만. "웹은 사용 안 함"(틀린 말) 없음.
    const loc = await page.locator(".wc-loc").innerText();
    assert.match(loc, /누를 때만/, `${width}: 위치는 누를 때만`);
    assert.match(loc, /좌표는 이 기기에서만/, `${width}: 좌표는 이 기기에서만`);
    assert.match(loc, /서버엔 시, 군, 구만/, `${width}: 서버엔 시·군·구만`);
    assert.doesNotMatch(loc, /시·군·구 이름만 이 브라우저에|서버로 보내거나 저장하지 않/, `${width}: 방침과 다른 옛 말 없음`);
    assert.doesNotMatch(loc, /쪽을 열 때 한 번/, `${width}: loc.auto 글은 켜는 날까지 없음`);
    assert.doesNotMatch(loc, /사용 안 함/, `${width}: 틀린 위치 문구 없음`);
    const next = page.locator(".wc-actions .wc-next");
    assert.equal(await next.isDisabled(), true, `${width}: 필수 전엔 잠김`);
    assert.match(await page.locator("#wc-need").innerText(), /필수 3개를 골라 주세요/, `${width}: 꺼진 이유 한 줄`);
    assert.equal(await next.getAttribute("aria-describedby"), "wc-need", `${width}: 버튼과 이유를 이음`);
    assert.equal(await page.locator(".wc-other .wc-link", { hasText: "다른 계정으로 시작하기" }).count(), 1, `${width}: 잘못 들어왔을 때 나갈 길`);
    await shot(page, "welcome-terms");
    await page.locator(".wc-term").first().locator(".wc-term-more").click();
    await page.locator(".wc-all").click();
    assert.equal(await next.isDisabled(), false);
    assert.equal(await page.locator("#wc-need").count(), 0, `${width}: 다 고르면 이유 없음`);
    await axe(page, `약관 ${width}`);
    await next.click();

    // ② 프로필
    await page.waitForURL(/\/welcome\/profile\/$/);
    await page.waitForSelector("#wc-nick");
    assert.equal(await page.evaluate(() => window.__geoAsks), 0, `${width}: 프로필은 누르기 전 위치 요청 0번`);
    assert.equal(await page.locator(".wc-actions .wc-next").isDisabled(), true, `${width}: 닉네임 확인 전 잠김`);
    assert.match(await page.locator("#wc-need").innerText(), /닉네임 중복 확인/, `${width}: 꺼진 이유(닉네임)`);
    assert.match(await page.locator(".wc-loc-say").innerText(), /누를 때만/, `${width}: 프로필 위치 안내도 실제 동작대로`);
    // ⑲ 62-3: 동네 칸 = 동네 고르기 3판(같은 부품 · 위치 찾기 버튼은 위 "내 위치 확인하기" 하나) — 찾기 칸 + 시·도 칩 · 예시 동네 0
    assert.equal(await page.locator(".wc-region .rg-find").count(), 0, `${width}: 위치 버튼은 하나`);
    assert.equal(await page.locator(".wc-region .rg-search input").count(), 1, `${width}: 찾기 칸`);
    assert.equal(await page.locator(".wc-region .rg-row").count(), 0, `${width}: 예시 동네 목록 없음`);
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
    // 사파리에서도 칸으로 보이는 출생연도(테두리·화살표)
    assert.equal(await page.locator(".wc-select-wrap svg").count(), 1, `${width}: 출생연도 칸 화살표`);
    // 확인한 닉네임은 오른쪽 미리 보기 카드에 바로(다음 단계 전까지 "?" 아님)
    if (width >= 1024) await page.waitForFunction(() => document.querySelector(".wc-pcard-name b")?.textContent === "새벽러너");
    // §57 · ⑲ 62-3: "내 위치 확인하기" → 지금 위치가 든 시·군·구(구로구 고척동 = 양천구청이 더 가까운 자리)로 채워지고 확인 카드 [맞아요]가 눌린 채
    await page.evaluate(() => {
      const geo = { getCurrentPosition(ok) { window.__geoAsks += 1; setTimeout(() => ok({ coords: { latitude: 37.4982, longitude: 126.8672 } }), 50); }, watchPosition() { return 0; }, clearWatch() {} };
      Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
    });
    await page.locator(".wc-loc-btn").click();
    await page.waitForFunction(() => document.querySelector(".wc-loc-say b")?.textContent === "서울 구로구");
    await page.locator(".wc-region .rg-card").waitFor();
    assert.match(await page.locator(".wc-region .rg-card-name").innerText(), /^서울 구로구/, `${width}: 확인 카드 = 서울 구로구(…동)`);
    assert.equal(await page.evaluate(() => window.__geoAsks), 1, `${width}: 누르면 1번`);
    assert.match(await page.locator(".wc-region-now").innerText(), /^서울 구로구/, `${width}: 위치로 동네가 채워짐`);
    assert.equal(await page.locator('.wc-region .rg-yes[aria-pressed="true"]').count(), 1, `${width}: 확인 카드 [맞아요]가 눌린 채`);
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), /(?<!\d\d:\d\d:)37\.49|126\.86/, `${width}: 좌표를 남기지 않음`);
    // 검사가 느슨해지지 않았는지: 시각(hh:mm:37.489Z)만 빼고 진짜 좌표(JSON 숫자 "lat":37.49 포함)는 여전히 잡는다.
    for (const real of ['{"p":"37.4982,126.8672"}', '{"lat":37.49}', '{"lng":126.867}', '"[37.498,126.867]"']) assert.match(real, /(?<!\d\d:\d\d:)37\.49|126\.86/, `좌표 검사: ${real}`);
    assert.doesNotMatch('{"at":"2026-12-11T04:59:37.489Z"}', /(?<!\d\d:\d\d:)37\.49|126\.86/, "좌표 검사: 시각은 좌표 아님");
    await shot(page, "welcome-profile-located");
    // 직접 고르기(위치를 못 쓰는 사람): [아니에요] → 찾기 칸 두 글자 → 구 줄(동 목록이 있으면 "제물포구 전체")
    await page.locator(".wc-region .rg-no").click();
    await page.locator(".wc-region .rg-search input").fill("제물포");
    await page.locator(".wc-region .rg-row", { hasText: "제물포구" }).first().click();
    await page.waitForFunction(() => /제물포구/.test(document.querySelector(".wc-region-now")?.textContent ?? "") || document.querySelector('.wc-region .rg-row[data-kind="all"]'));
    if (await page.locator('.wc-region .rg-row[data-kind="all"]').count()) await page.locator('.wc-region .rg-row[data-kind="all"]').click();
    assert.equal(await page.locator(".wc-region-now").innerText(), "인천 제물포구", `${width}: 찾기로 고른 동네`);
    const boundary = new Date().getFullYear() - 14;
    await page.selectOption("#wc-year", String(boundary));
    await page.waitForSelector(".wc-bday");
    assert.match(await page.locator("#wc-need").innerText(), /생일/, `${width}: 꺼진 이유(생일)`);
    await shot(page, "welcome-profile-birthday");
    await page.locator(".wc-bday .wc-chip", { hasText: "아니요" }).click();
    await page.waitForSelector("text=만 14세부터 가입");
    await shot(page, "welcome-profile-under14");
    await page.locator("button", { hasText: "출생연도 다시 선택" }).click();
    await page.waitForSelector("#wc-year");
    assert.match(await page.locator("#wc-need").innerText(), /출생연도/, `${width}: 꺼진 이유(출생연도)`);
    await page.selectOption("#wc-year", "1995");
    await page.waitForSelector('.nk-msg[data-s="ok"]');
    assert.equal(await page.locator("#wc-need").count(), 0, `${width}: 다 채우면 이유 없음`);
    await shot(page, "welcome-profile");
    await axe(page, `프로필 ${width}`);
    await page.locator(".wc-actions .wc-next").click();

    // ③ 질문 4개
    await page.waitForURL(/\/welcome\/quiz\/$/);
    await page.waitForSelector(".wc-goal");
    await page.waitForFunction(() => [...document.querySelectorAll(".wc-goal img")].filter((img) => img.complete && img.naturalWidth > 0).length === 5);
    assert.equal((await page.locator(".wc-quiz h1").innerText()).trim(), "네 가지만 알려 주세요");
    assert.deepEqual(await page.locator(".wc-q .wc-qn").allTextContents(), ["1", "2", "3", "4"], `${width}: 질문 4개`);
    assert.deepEqual(await page.locator(".wc-q legend").evaluateAll((items) => items.map((item) => item.childNodes[1]?.textContent?.trim())), ["어떤 러너가 되고 싶어요?", "지금 얼마나 달려요?", "일주일에 몇 번 달려요?", "무슨 요일에 달려요?"]);
    // 쓰는 곳 안내는 누르는 알약이 아니라 글자(배경·테두리 없음, 버튼 아님)
    const uses = await page.locator(".wc-use").evaluateAll((items) => items.map((item) => ({ tag: item.closest("button, a") ? "button" : "text", bg: getComputedStyle(item).backgroundColor, shadow: getComputedStyle(item).boxShadow })));
    assert.equal(uses.length, 4);
    for (const use of uses) assert.deepEqual(use, { tag: "text", bg: "rgba(0, 0, 0, 0)", shadow: "none" }, `${width}: 쓰는 곳 = 글자`);
    if (phone) {
      assert.match(await page.locator(".wc-qcount").innerText(), /질문\s*1\s*\/\s*4/, `${width}: 질문 1/4`);
      assert.equal(await page.locator(".wc-count").isVisible(), false, `${width}: 폰은 숫자 하나만(단계 숫자 숨김)`);
    } else {
      assert.match(await page.locator(".wc-count").innerText(), /3\s*\/\s*4/, `${width}: 3/4`);
      assert.equal(await page.locator(".wc-qcount").isVisible(), false);
    }
    assert.equal((await visiblePrimaries(page)).length, 1, `${width}: 보이는 주 버튼 하나`);
    // 아무것도 안 골랐을 때: 꺼진 이유
    const needSel = phone ? "#wc-qneed" : "#wc-need";
    assert.match(await page.locator(needSel).innerText(), phone ? /1번 목표/ : /1번 목표, 2번 실력을 골라 주세요/, `${width}: 꺼진 이유 한 줄`);
    // 목표는 1~3개(§15-3): 넷째는 눌리지 않는다.
    for (const goal of ["health", "record", "race"]) await page.locator(`.wc-goal[data-g="${goal}"]`).click();
    assert.equal(await page.locator('.wc-goal[aria-pressed="true"]').count(), 3, `${width}: 목표 3개까지`);
    assert.equal(await page.locator('.wc-goal[data-g="diet"]').getAttribute("aria-disabled"), "true", `${width}: 넷째 목표는 잠김`);
    await page.locator('.wc-goal[data-g="race"]').click();
    if (phone) {
      assert.deepEqual(await visiblePrimaries(page), ["다음 질문"], `${width}: 폰 아래 버튼 하나`);
      await page.locator(".wc-qnext").click();
      assert.match(await page.locator(".wc-qcount").innerText(), /질문\s*2\s*\/\s*4/);
      assert.equal(await page.locator(".wc-qnext").isDisabled(), true, `${width}: 실력 고르기 전 잠김`);
      assert.match(await page.locator("#wc-qneed").innerText(), /2번 실력/);
    } else {
      assert.match(await page.locator("#wc-need").innerText(), /^2번 실력을 골라 주세요$/, `${width}: 남은 것만`);
    }
    await page.locator(".wc-level", { hasText: "최근 기록" }).click();
    assert.doesNotMatch(await page.locator(".wc-q:has(.wc-levels) .wc-fb").innerText(), /기록 기준 페이스/, `${width}: 받지 않은 기록을 약속하지 않음`);
    await page.locator(".wc-level").first().click();
    if (phone) {
      await page.locator(".wc-qnext").click();
      assert.match(await page.locator(".wc-qcount").innerText(), /질문\s*3, 4\s*\/\s*4/);
      assert.deepEqual(await visiblePrimaries(page), ["다음"], `${width}: 마지막 화면은 "다음" 하나`);
    }
    // ③ 주 몇 번: 처음 3번(월·수·금) → 4번을 누르면 요일이 4개로 채워짐
    assert.equal((await page.locator('.wc-count-btn[aria-pressed="true"]').textContent()).trim(), "3번");
    await page.locator(".wc-count-btn", { hasText: "4번" }).click();
    assert.equal(await page.locator('.wc-day[aria-pressed="true"]').count(), 4, `${width}: 4번 → 요일 4개`);
    // ④ 요일: 주 시작 설정 순서(기본 월요일), 토 파랑·일 빨강 표시, 하나 빼면 횟수도 바뀜
    assert.deepEqual(await page.locator(".wc-day").allTextContents(), ["월", "화", "수", "목", "금", "토", "일"]);
    assert.equal(await page.locator(".wc-day[data-sat]").innerText(), "토");
    assert.equal(await page.locator(".wc-day[data-sun]").innerText(), "일");
    await page.locator('.wc-day[aria-pressed="true"]').first().click();
    assert.equal((await page.locator('.wc-count-btn[aria-pressed="true"]').textContent()).trim(), "3번", `${width}: 요일을 빼면 횟수도`);
    assert.match(await page.locator(".wc-q:has(.wc-counts) .wc-fb").innerText(), /쉬는 날/);
    await shot(page, "welcome-quiz");
    await axe(page, `질문 ${width}`);
    const picked = await page.locator('.wc-day[aria-pressed="true"]').allTextContents();
    await page.locator(".wc-actions .wc-save").click();

    // ④ 휴대폰 (플랜 단계 없음, §39)
    await page.waitForURL(/\/welcome\/app\/$/);
    await page.waitForSelector(".wc-app h1");
    // 답이 서버(가짜 창구)에 그대로: 목표 2개 · 실력 · 고른 요일(월 = 0)
    const saved = (await mockDb(page)).quiz;
    assert.deepEqual(saved.goals, ["health", "record"], `${width}: 목표 저장`);
    assert.equal(saved.level, "none", `${width}: 실력 저장`);
    assert.deepEqual(saved.days.map((day) => "월화수목금토일"[day]), picked, `${width}: 요일 저장`);
    if (!phone) assert.match(await page.locator(".wc-count").innerText(), /4\s*\/\s*4/, `${width}: 4/4`);
    assert.match(await page.locator(".wc-phone").innerText(), /앱에서도 이 계정으로 바로 로그인/);
    assert.doesNotMatch(await page.locator("main").innerText(), /앱 준비 중|새 앱 출시|애플워치/, "가입 마지막 단계: 앱은 이미 나와 있음(§47)");
    assert.equal(await page.locator(".wc-skip").count(), 0, `${width}: 마지막 단계엔 "나중에" 없음`);
    // 사전 화면이 열렸다(DICT_READY, 14번): 용어 권하기가 보이고 사전 초보 묶음으로 이어진다.
    assert.equal(await page.locator(".wc-dict").count(), 1, `${width}: 용어 권하기 칸 하나`);
    assert.equal(await page.locator(".wc-dict").isVisible(), true, `${width}: 용어 권하기가 보임`);
    assert.match(await page.locator(".wc-dict").innerText(), /처음이면 이 낱말부터[\s\S]*이지런[\s\S]*러닝 사전 초보 묶음/, `${width}: 용어 권하기 글`);
    assert.equal(await page.locator('.wc-dict a[href="/dict/#beginner"]').count(), 1, `${width}: 용어 보기 → /dict/#beginner`);
    assert.equal((await page.request.get(`${baseUrl}/dict/`)).status(), 200, `${width}: 사전 쪽이 열림`);
    assert.equal(await page.locator(".wc-qr").isVisible(), width >= 600, `${width}: QR 은 넓은 화면만`);
    assert.equal(await page.locator(".wc-play").isVisible(), width < 1024, `${width}: Play 버튼은 폰·태블릿`);
    if (width >= 1024) assert.equal(await page.locator(".wc-preview").isVisible(), true, `${width}: PC 오른쪽 미리 보기 카드`);
    assert.equal((await visiblePrimaries(page)).length, 1, `${width}: 주 버튼 하나`);
    await shot(page, "welcome-app");
    await axe(page, `휴대폰 ${width}`);
    await page.locator(".wc-actions .wc-next").click();

    // 오늘 첫 방문
    await page.waitForURL(/\/today\/$/);
    await page.waitForFunction(() => window.localStorage.getItem("robom:region:v1") === "인천 제물포구");
    await page.waitForSelector(".t3-hero");
    assert.doesNotMatch(await page.locator("main").innerText(), /같은 계정으로 로그인/, `${width}: 아직 못 하는 앱 로그인 할 일 없음`);
    assert.equal(await page.locator(".sh-preview").count(), 0, `${width}: 회원에게 미리 보기 띠 없음`);
    await page.locator(".t3-rail").filter({ visible: true }).first().waitFor();
    assert.doesNotMatch(await page.locator("main").innerText(), /처음 할 일|앱에서 첫 달리기|달리기 전 비 알림/, `${width}: 오늘에 처음 할 일·첫 달리기·비 알림 없음`);
    assert.equal(await page.locator(".mb-first, .mb-picks, .mb-check").count(), 0, `${width}: 플랜 없는 회원은 오늘 할 일 칸·플랜 고르기 없음`);
    await page.waitForFunction(() => /^-?\d+°$/.test(document.querySelector(".t3-hero .t3-temp")?.textContent ?? ""));
    assert.ok(await page.locator(".t3-h").filter({ visible: true }).count() >= 5, `${width}: 시간 칸(시안 TodayA)`);
    assert.equal(await noOverflow(page), true, `${width}: 오늘 가로 넘침`);
    await shot(page, "today-first");
    await axe(page, `오늘 첫 방문 ${width}`);

    // 끝낸 회원이 약관·프로필·질문을 다시 열면 오늘로(질문으로 끌고 가지 않음)
    for (const step of ["terms", "profile"]) {
      await page.goto(`${baseUrl}/welcome/${step}/`).catch(() => {});
      await page.waitForURL(/\/today\/$/);
    }
    // 다시 온 사람: / → /today/, /login/ → /today/
    // "/" 는 머리의 작은 스크립트(SignedInRedirect)가 그리기 전에 바로 /today/ 로 넘기는 버려지는 문서다. 그 문서가 미리 받던
    // 쪽 코드 조각은 넘어가며 끊기는데, WebKit 은 이미 실행을 시작한 시작 조각(index-*.js)의 import 가 끊기면 떠나는 문서에
    // "Importing a module script failed." 를 남긴다(받기가 깨진 게 아님: 12/10 실험에서 그 조각들은 모두 "cancelled", 바로 뒤
    // /today/ 에서는 같은 조각이 정상으로 받아짐). 그래서 이 확인 동안만 "/" 문서가 부른 /assets/ 조각은 /today/ 로 넘어간 뒤에
    // 놓아준다 → 버려지는 문서의 모듈은 실행되지 않고, 콘솔 오류 검사는 그대로 다 본다(거르지 않음).
    let holding = true;
    const holdLeaving = async (route) => {
      if (holding && route.request().frame().url() === `${baseUrl}/`) await page.waitForURL(/\/today\/$/, { timeout: 10_000 }).catch(() => {});
      await route.fallback().catch(() => {});
    };
    // 붙잡는 것은 쪽 코드 조각(.js)만. 넘김 스크립트는 머리 맨 앞(SIGNED_IN_HOME_SCRIPT)이라 무엇도 기다리지 않는다.
    await page.route(`${baseUrl}/assets/**/*.js`, holdLeaving);
    await page.goto(`${baseUrl}/`).catch(() => {});
    await page.waitForURL(/\/today\/$/);
    holding = false;
    await page.unroute(`${baseUrl}/assets/**/*.js`, holdLeaving);
    await page.goto(`${baseUrl}/login/`).catch(() => {});
    await page.waitForURL(/\/today\/$/);
    // 오늘이 다 그려지고 받던 조각이 끝난 뒤에 떠난다: 받는 중에 떠나면 WebKit 이 떠나는 문서에 "Importing a module script failed." 를
    // 남긴다(사람은 못 보는 오류). 기다릴 뿐 콘솔 검사는 그대로.
    await page.waitForFunction(() => /^-?\d+°$/.test(document.querySelector(".t3-hero .t3-temp")?.textContent ?? ""));
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
    await go(page, "/log/");
    // 내 자료를 다 읽은 뒤의 빈 화면까지 기다린다("내 자료 불러오는 중"을 읽고 떨어지던 것 — 12/11 #139 CI). 기대 글은 그대로.
    await page.locator(".mb-view", { hasText: "아직 기록이 없어요" }).waitFor();
    assert.match(await page.locator(".mb-view").innerText(), /아직 기록이 없어요/);
    // 설정 › 로그아웃 → 손님
    await go(page, "/settings/#leave");
    await page.waitForSelector("#st-leave .mb-account", { state: "visible" });
    assert.doesNotMatch(await page.locator(".st").innerText(), /예시 러너|2 \/ 3개 사용 중|참여 중인 톡방 3개/, `${width}: 회원 설정에 예시 러너 값 없음`);
    // 이 기기에 남은 기록이 있으면 나가기 전에 묻는다: 취소하면 그대로, 로그아웃을 누르면 지워진다.
    await page.evaluate(() => localStorage.setItem("robom:log:v1", JSON.stringify({ v: 1, runs: [{ id: "e2e", date: "2026-12-01", km: 5, sec: 1800, from: "typed" }] })));
    const leave = page.locator(".mb-account button", { hasText: "이 브라우저에서 로그아웃" }), asked = page.locator('dialog[open]:has-text("로그아웃할까요?")');
    await leave.click();
    await asked.waitFor();
    assert.match(await asked.innerText(), /이 기기의 기록과 훈련이 지워져요/, `${width}: 지워지는 것을 알림`);
    await asked.getByRole("button", { name: "취소", exact: true }).click();
    await asked.waitFor({ state: "hidden" });
    assert.ok(await page.evaluate(() => localStorage.getItem("robom:log:v1") && localStorage.getItem("robom-auth")), `${width}: 취소하면 기록도 로그인도 그대로`);
    await leave.click();
    await asked.getByRole("button", { name: "로그아웃", exact: true }).click();
    await page.waitForURL(`${baseUrl}/`);
    await page.waitForSelector(".ld-score"); // 첫 화면(손님): 점수 카드(11a 새 첫 화면)
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:log:v1")), null, `${width}: 기록 지움`);
    assert.equal(await page.evaluate(() => localStorage.getItem("robom-auth")), null, `${width}: 세션 표시 지움`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류\n${page.timeline()}`);
    flows += 1;
    await ctx.close();
  }

  // ── 약관 "다른 계정으로 시작하기": 이 브라우저에서 로그아웃 → 로그인 화면 ──
  {
    const { ctx, page } = await context({ mock: { signedIn: true } });
    await go(page, "/welcome/terms/");
    await page.waitForSelector(".wc-other .wc-link");
    await page.locator(".wc-other .wc-link").click();
    await page.waitForURL(/\/login\/$/);
    await page.waitForSelector('.au-card[data-state="ready"]');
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
  // ── 필수는 끝, 질문 전: 약관을 열면 질문으로 / 질문 끝·휴대폰 전: 휴대폰 안내로 ──
  {
    const { ctx, page } = await context({ mock: { signedIn: true, state: { termsOk: true, profileOk: true } } });
    await page.goto(`${baseUrl}/welcome/terms/`).catch(() => {});
    await page.waitForURL(/\/welcome\/quiz\/$/);
    // 질문을 건너뛰기("나중에") → 휴대폰 안내
    await page.waitForSelector(".wc-skip");
    await page.locator(".wc-skip").click();
    await page.waitForURL(/\/welcome\/app\/$/);
    await ctx.close();
  }
  {
    const { ctx, page } = await context({ mock: { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true } } });
    await page.goto(`${baseUrl}/welcome/profile/`).catch(() => {});
    await page.waitForURL(/\/welcome\/app\/$/);
    await ctx.close();
  }
  // ── 저장 실패: 쉬운 말 + 다시 누르기 ──
  {
    const { ctx, page } = await context({ width: 390, height: 844, mock: { signedIn: true, state: { termsOk: true, profileOk: true }, failRpc: ["save_welcome_quiz"] } });
    await go(page, "/welcome/quiz/");
    await page.waitForSelector(".wc-goal");
    await page.locator('.wc-goal[data-g="finish"]').click();
    await page.locator(".wc-qnext").click();
    await page.locator(".wc-level").nth(1).click();
    await page.locator(".wc-qnext").click();
    await page.locator(".wc-save").click();
    await page.waitForSelector(".wc-err");
    assert.match(await page.locator(".wc-err").innerText(), /저장하지 못했어요/);
    assert.equal(await page.locator(".wc-save").isDisabled(), false, "다시 누를 수 있음");
    await shot(page, "welcome-quiz-error");
    await ctx.close();
  }

  const mine = fitIssues.filter((item) => /^\/(login|welcome|auth)\//.test(item.path));
  await mkdir(new URL("../screenshots/", import.meta.url), { recursive: true }).catch(() => {});
  await writeFile(new URL(`../screenshots/welcome-fitcheck-${browserName}.json`, import.meta.url), `${JSON.stringify(fitIssues, null, 1)}\n`).catch(() => {});
  assert.deepEqual(mine, [], `글자 맞춤 문제 ${mine.length}개: ${JSON.stringify(mine.slice(0, 40))}`);
  console.log(`welcome e2e (${browserName}): 준비 중 잠김 · 가입 4단계 ${flows}폭(PC·태블릿·폰) · 약관 위치 문구 · 꺼진 이유 · 질문 4개 · 저장 값 · 다른 계정 · 이어 하기 · 끝낸 회원 · 저장 실패 · 글자 맞춤 0${shotsDir ? ` · 화면 ${shotsDir}` : ""}`);
} finally {
  await browser.close();
  server?.close();
}
