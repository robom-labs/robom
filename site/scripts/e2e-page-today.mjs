// 오늘 화면(/today/) 쪽 전용 e2e — 시안 2판 TodayA · B · C.
// 1) 손님 · 폰과 PC: 날짜 · 동네 알약 · 큰 기온 · 하늘 · 체감 · 값 셋 · 옷걸이 줄 · 시간 칸, 시간 칸 누르면 그 시각, 옷차림 판, 동네 판.
// 2) 밤 10시 반(가짜 시계): 달리기 좋은 때는 내일 낮, 누르면 내일 날짜.
// 3) 미세먼지: 자료가 없으면 칸 없음(비로), 있으면 「먼지」(가짜 값 없음).
// 4) 덜컥 밀림: 날씨가 늦게 와도 폰 CLS 0.1 이하. 5) 로봄 앱 웹 화면: 왼쪽 메뉴 · 아래 탭 없이. 6) 폰 길이 2,400px 이하.
// 모든 단계에서 위치 요청 0번 · 회원에게 예시 러너 값 0. BROWSER=webkit 로 웹킷. E2E_TODAY_PORT 로 포트(기본 5000).
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { KMA_FILE, KMA_MID_FILE, midFixture } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_TODAY_PORT ?? 5000);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
/** 예시 러너(피리)의 글자·숫자 — 회원·확인 중에는 하나도 보이면 안 된다. */
/** 훈련 90 의 id → 이름 표(lib/train-week/library.ts ROWS). */
const PIRI = /피리|롱런 90분|롱런 90분|10K 50분 깨기|러너 엉덩이|6:20~6:50|주 연속|Lv\.24/;
/** 웹에서 아직 안 되는 일로 가던 버튼(막다른 길)·저장 안 되는 몸 상태. */
const DEAD = /앱에서 시작|앱에서 실내 훈련|휴대폰으로 보내기|실내 훈련 보내기|알림 받기|오늘 몸 어때요|내일로 옮기기/;
/** 그림 아래 범례·쓰는 법 풀이 글(v2 ④-1 · 1-1 C) — 하나도 없어야 한다. */
const EXPLAIN = /마우스를 올리면|막대를 누르면|위 막대 =|물방울이 있는 때만|새 앱에서 내 기록으로|띠를 누르면|그림을 누르면|자료:|출처|기상청 제공|범례/;
// 오늘 2차(T2-W): 옛 반원 게이지 · 24칸 막대 띠 · 시간별 막대 그래프 · 이번 주 막대 · 훈련 구간 막대 · 표 — 하나도 없어야 한다.
const OLD_BARS = "table, .sky-gauge, .sky-band, .sky-band .srow, .td-hch, .td-hcol, .td-bars, .td-segs .bar, .td-seg, .td-sense, .td-sits, [role=table], [role=grid]";
// 그림(svg · img · picture) 바로 다음 형제가 글이면 "그림 아래 풀이 줄"(scripts/check-copy caption 과 같은 기준, 클라이언트에서 그린 뒤 다시 본다).
const captionsUnder = (page) => page.evaluate(() => [...document.querySelectorAll(".t3 svg, .t3 img, .t3 picture")].map((art) => {
  const holder = art.closest("picture") ?? art;
  if (holder.closest("button, a, [role=slider]")) return null; // 단추 · 링크 안 작은 그림(아이콘)은 글과 한 덩이
  if (holder.closest("[aria-hidden=true]") && holder.closest("[aria-hidden=true]") !== holder) return null;
  const next = holder.nextElementSibling;
  if (!next || next.getAttribute("aria-hidden") === "true" || next.matches("svg, img, picture, button, a, ol, ul, form, input")) return null;
  const text = (next.textContent ?? "").trim();
  return /[가-힣]{2,}.*[.。]$|[가-힣]{6,}\s[가-힣]{2,}/.test(text) ? text : null;
}).filter(Boolean));

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];
let locAsks = 0;

/** 한국 시각 now 기준 오늘·내일 시간별 예보. tune(hour, dayIndex) 로 칸을 바꾼다. */
function forecast(now = Date.now(), tune = () => ({})) {
  const kst = (offsetH) => new Date(now + (9 + offsetH) * 3_600_000).toISOString().slice(0, 10);
  const wave = (hour) => Math.round(6 * Math.sin(((hour - 8) / 24) * Math.PI * 2));
  const hours = [kst(0), kst(24)].flatMap((date, dayIndex) => Array.from({ length: 24 }, (_, hour) => ({
    time: `${date}T${String(hour).padStart(2, "0")}:00`, hour, temp: 8 + wave(hour), feel: 6 + wave(hour), humidity: 55, dew: -3,
    pop: 0, rain: 0, wind: 2, uv: 1, code: 1, pm25: null, light: hour >= 8 && hour <= 17, ...tune(hour, dayIndex),
  })));
  return { v: 1, provider: "kma", base: `${kst(0)}T05:00+09:00`, fetchedAt: now, grid: { nx: 59, ny: 127 }, hours };
}

async function open({ width = 390, height = 844, userAgent, seed, hint = false, slowAuth = 0, display, region, clockAt, tune, weatherDelay = 0 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...(userAgent ? { userAgent } : {}), deviceScaleFactor: 1, reducedMotion: "reduce", locale: "ko-KR", timezoneId: "Asia/Seoul" });
  const now = clockAt ? clockAt.getTime() : Date.now();
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await context.route(KMA_FILE, async (route) => {
    if (weatherDelay) await new Promise((ok) => setTimeout(ok, weatherDelay));
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecast(now, tune)) });
  });
  await context.route(KMA_MID_FILE, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(midFixture(route.request().url())) }));
  // 위치 함수를 감싸 센다(쪽을 열 때 묻지 않아야 한다 · e2e-page-loc 과 같은 방식).
  await context.addInitScript(() => {
    const geo = {
      getCurrentPosition(_ok, fail) { window.__todayLoc = (window.__todayLoc ?? 0) + 1; setTimeout(() => fail?.({ code: 1, PERMISSION_DENIED: 1 }), 30); },
      watchPosition() { window.__todayLoc = (window.__todayLoc ?? 0) + 1; return 0; },
      clearWatch() {},
    };
    Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
    // 덜컥 밀림(CLS): 사람이 누르기 전의 밀림만 더한다. __clsShell = 그중 공용 틀(윗줄·미리 보기 띠가 사라지며 main 통째로 올라감) 몫.
    window.__cls = 0;
    window.__clsShell = 0;
    const shell = (node) => node?.nodeType === 1 && node.matches(".sh-page, .sh-top, .sh-top *, .sh-preview, .sh-preview *");
    // 밀림마다 무엇이 얼마나 움직였는지(sources)도 적어 둔다 — CLS 가 넘으면 시험 로그에 바로 보이게.
    window.__clsLog = [];
    const name = (node) => {
      if (!node) return "?";
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (!el) return "?";
      const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      return `${node.nodeType === 1 ? "" : "글@"}${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}`;
    };
    try { new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) {
      const inShell = entry.sources.some((source) => shell(source.node));
      window.__cls += entry.value;
      if (inShell) window.__clsShell += entry.value;
      window.__clsLog.push({ at: Math.round(entry.startTime), value: entry.value, shell: inShell, sources: entry.sources.map((source) => `${name(source.node)} y${Math.round(source.previousRect.y)}→${Math.round(source.currentRect.y)} h${Math.round(source.previousRect.height)}→${Math.round(source.currentRect.height)}`) });
    } }).observe({ type: "layout-shift", buffered: true }); } catch { /* 웹킷은 layout-shift 를 모름 */ }
  });
  if (seed) await context.addInitScript((value) => { window.__robomAuthMock = value; }, seed);
  if (hint) await context.addInitScript(() => { try { localStorage.setItem("robom-auth", "{}"); } catch { /* 없음 */ } });
  if (display) await context.addInitScript((value) => { try { localStorage.setItem("robom:display:v1", value); } catch { /* 없음 */ } }, JSON.stringify(display));
  if (region) await context.addInitScript((value) => { try { localStorage.setItem("robom:region:v1", value); } catch { /* 없음 */ } }, region);
  if (slowAuth) await context.route(/mock-backend-[^/]*\.js/, async (route) => { await new Promise((ok) => setTimeout(ok, slowAuth)); await route.continue(); });
  const page = await context.newPage();
  if (clockAt) await page.clock.install({ time: clockAt });
  page.on("console", (message) => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) errors.push(`${page.url()}: ${message.text()}`); });
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  return { context, page };
}

const scoreShown = (page) => page.waitForFunction(() => /^-?\d+°$/.test(document.querySelector(".t3-hero .t3-temp")?.textContent ?? ""));
const countLoc = async (page) => { locAsks += await page.evaluate(() => window.__todayLoc ?? 0); };
const dateText = (page) => page.locator(".t3-date").innerText();
const clippedIn = (page) => page.evaluate(() => [...document.querySelectorAll(".t3-pill, .t3-vals li, .t3-h:not([hidden]), .t3-best, .t3-week li, .t3-tile span")].filter((el) => {
  if (!el.getClientRects().length) return false;
  return el.scrollWidth > el.clientWidth + 1;
}).map((el) => el.textContent));

// 1) 시안 TodayA: 손님 · 폰과 PC — 날짜 · 동네 알약 / 큰 기온 · 하늘 · 체감 / 달리기 좋은 때 / 바람 · 비 · 해넘이 / 옷걸이 줄 / 시간 칸
for (const [width, height] of [[390, 844], [1440, 900]]) {
  const { context, page } = await open({ width, height });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  const main = await page.locator("main").innerText();
  assert.match(await dateText(page), /^\d+월 \d+일 [월화수목금토일]요일$/, `${width}: 날짜 줄`);
  assert.match(await page.locator(".t3-dong").getAttribute("aria-label"), /^동네 \S+, 바꾸기$/, `${width}: 동네 알약`);
  assert.match(await page.locator(".t3-sky").innerText(), /(맑음|구름|흐림|비|눈|안개)[\s\S]*체감 -?\d+°/, `${width}: 하늘 · 체감`);
  assert.deepEqual(await page.locator(".t3-vals li span").allInnerTexts(), ["바람", "비", "해넘이"], `${width}: 값 셋(먼지 자료가 없으면 비)`);
  assert.equal(await page.locator(".t3-rail").filter({ visible: true }).count(), 1, `${width}: 옷걸이 줄 하나`);
  const hours = page.locator(width < 768 ? ".t3-strip-phone .t3-h" : ".t3-strip-pc .t3-h");
  if (width < 768) assert.equal(await hours.count(), 5, `${width}: 폰 시간 칸 = 지금 + 넷`);
  else assert.ok(await hours.count() >= 8, `${width}: PC 시간 칸 여덟 이상`);
  assert.equal(await hours.first().innerText().then((text) => text.split("\n")[0]), "지금", `${width}: 첫 칸은 지금`);
  assert.equal(await page.locator(`${width < 768 ? ".t3-strip-pc" : ".t3-strip-phone"}`).isVisible(), false, `${width}: 다른 폭 시간 칸은 숨김`);
  assert.equal(await page.locator(OLD_BARS).count(), 0, `${width}: 표 · 막대 띠 0`);
  assert.doesNotMatch(main, DEAD, `${width}: 막다른 버튼 없음`);
  assert.doesNotMatch(main, EXPLAIN, `${width}: 풀이 · 출처 글 없음`);
  assert.doesNotMatch(main, /미세먼지|초미세먼지/, `${width}: 먼지 자료가 없으면 가짜 값 없음`);
  assert.deepEqual(await clippedIn(page), [], `${width}: 잘린 글 없음`);
  assert.deepEqual(await captionsUnder(page), [], `${width}: 그림 아래 풀이 줄 0`);
  // 시간 칸을 누르면 날짜 줄이 그 시각, [지금] 알약이 생기고, 누르면 돌아옴
  await hours.nth(2).click();
  assert.match(await dateText(page), /^\d+월 \d+일 \d+시$/, `${width}: 고른 시각`);
  await page.locator(".t3-now").click();
  assert.match(await dateText(page), /요일$/, `${width}: 지금으로`);
  assert.equal(await page.locator(".t3-now").count(), 0, `${width}: 지금 알약은 고른 동안만`);
  // 시안 TodayB: 옷걸이 줄 → 옷차림(큰 옷 하나 + 나머지 타일) → 뒤로
  await page.locator(".t3-rail").filter({ visible: true }).click();
  const sheet = page.getByRole("dialog", { name: "옷차림" });
  await sheet.waitFor();
  assert.equal(await sheet.locator(".t3-tile--big").count(), 1, `${width}: 큰 옷 하나`);
  assert.ok(await sheet.locator(".t3-tiles .t3-tile").count() >= 1, `${width}: 나머지 옷 타일`);
  assert.deepEqual(await clippedIn(page), [], `${width}: 옷 이름 잘림 없음`);
  await sheet.getByRole("button", { name: "뒤로" }).click();
  await sheet.waitFor({ state: "detached" });
  // 시안 TodayC: 동네 알약 → 동네 판(찾기 · 내 동네 · 현재 위치로)
  await page.locator(".t3-dong").click();
  const region = page.getByRole("dialog", { name: "동네" });
  await region.waitFor();
  assert.equal(await region.getByRole("searchbox").or(region.locator("input")).count() >= 1, true, `${width}: 동네 찾기 칸`);
  assert.equal(await region.getByRole("button", { name: /현재 위치로/ }).count(), 1, `${width}: 현재 위치로`);
  await page.keyboard.press("Escape");
  await region.waitFor({ state: "detached" });
  if (width >= 1024) assert.equal(await page.locator(".t3-side .t3-week li").count(), 7, `${width}: PC 오른쪽 이번 주 일곱 날`);
  await countLoc(page);
  await context.close();
}

// 2) 밤 10시 반: 달리기 좋은 때는 내일 아침, 누르면 내일 날짜 · 그 시각
{
  // 「달리기 좋은 때」 카드는 PC 판(시안 2판 PcB). 폰은 시간 띠의 좋은 칸 테두리(TodayA)라 넓은 화면에서 본다.
  const clockAt = new Date("2026-12-21T22:30:00+09:00");
  const { context, page } = await open({ clockAt, width: 1440, height: 900 });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  const best = page.locator(".t3-best");
  assert.equal(await best.count(), 1, "밤: 달리기 좋은 때");
  const hour = Number((await best.locator("span b").innerText()).replace("시", ""));
  assert.ok(hour >= 5 && hour <= 21, `밤: 지난 밤 시각이 아니라 내일 낮(${hour}시)`);
  await best.click();
  assert.equal(await dateText(page), `12월 22일 ${hour}시`, "밤: 누르면 내일 날짜 · 그 시각");
  await countLoc(page);
  await context.close();
}

// 회원: 예시 러너 값(피리 · 예시 훈련) 0
{
  const { context, page } = await open({ seed: MEMBER, hint: true, width: 1440, height: 900 });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  assert.doesNotMatch(await page.locator("main").innerText(), PIRI, "회원에게 예시 러너 값 없음");
  await countLoc(page);
  await context.close();
}

// 3) 미세먼지 자료가 있으면 그대로 「먼지」(가짜 값 없음의 반대쪽)
{
  const { context, page } = await open({ tune: () => ({ pm25: 12 }) });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  assert.deepEqual(await page.locator(".t3-vals li span").allInnerTexts(), ["바람", "먼지", "해넘이"], "먼지 자료가 있으면 먼지");
  assert.equal(await page.locator(".t3-vals li b").nth(1).innerText(), "좋음", "pm2.5 12 = 좋음");
  await countLoc(page);
  await context.close();
}

// 6) 덜컥 밀림: 날씨가 1.2초 늦게 와도 폰 CLS 0.1 이하(크로미움만 잼)
if (browserType === chromium) {
  for (const [label, options] of [["손님", {}], ["회원", { seed: MEMBER, hint: true }]]) {
    const { context, page } = await open({ weatherDelay: 1200, ...options });
    await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
    await scoreShown(page);
    await page.waitForTimeout(1500);
    const { all, shell, log } = await page.evaluate(() => ({ all: window.__cls, shell: window.__clsShell, log: window.__clsLog }));
    const mine = all - shell;
    console.log(`  ${label} 폰 CLS ${all.toFixed(3)} (오늘 화면 ${mine.toFixed(3)} · 공용 틀 ${shell.toFixed(3)})`);
    // 밀림 하나하나(0.001 이상): 시각 · 값 · 틀 몫인지 · 움직인 요소(위치 y · 높이 h 전→후)
    const shifts = log.filter((entry) => entry.value >= 0.001).map((entry) => `    ${entry.at}ms ${entry.value.toFixed(3)}${entry.shell ? " [틀]" : ""} ${entry.sources.join(" | ")}`);
    if (shifts.length) console.log(shifts.join("\n"));
    assert.ok(mine <= 0.1, `${label}: 오늘 화면 CLS ${mine.toFixed(3)} > 0.1\n${shifts.filter((line) => !line.includes("[틀]")).join("\n")}`);
    // 손님은 틀도 그대로라 전체가 0.1 이하여야 한다. 회원(로그인 표시)은 미리 보기 띠가 하이드레이션 뒤 사라지는 틀 몫이 있어 REQUESTS(0-B)로.
    if (label === "손님") assert.ok(all <= 0.1, `${label}: 폰 CLS ${all.toFixed(3)} > 0.1`);
    await countLoc(page);
    await context.close();
  }
}

// 8) 로봄 앱 웹 화면: 태블릿 폭에서도 왼쪽 메뉴 줄·보내기 버튼 없음(앱이 자기 아래 탭을 가짐). 같은 폭 보통 브라우저는 그대로.
{
  const TABLET_UA = "Mozilla/5.0 (Linux; Android 14; SM-X710N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
  for (const app of [true, false]) {
    const { context, page } = await open({ width: 800, height: 1280, userAgent: app ? `${TABLET_UA} RobomApp/1` : TABLET_UA });
    await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
    await scoreShown(page);
    const label = app ? "앱 800" : "브라우저 800";
    assert.equal(await page.evaluate(() => document.documentElement.dataset.robomApp ?? null), app ? "1" : null, `${label}: html data-robom-app`);
    assert.equal(await page.locator(".sh-side").isVisible(), !app, `${label}: 왼쪽 메뉴 줄`);
    const left = await page.locator(".sh-main").evaluate((node) => Math.round(node.getBoundingClientRect().left));
    if (app) assert.equal(left, 0, `${label}: 본문이 왼쪽 끝까지`); else assert.ok(left > 0, `${label}: 레일 옆 본문`);
    if (app) {
      assert.equal(await page.getByText("휴대폰으로 보내기").filter({ visible: true }).count(), 0, `${label}: 휴대폰으로 보내기 없음`);
      assert.equal(await page.locator('[data-overlay="phone"]').filter({ visible: true }).count(), 0, `${label}: QR·앱 받기 버튼 없음`);
      assert.ok(await page.locator(".sh-top").isVisible(), `${label}: 위쪽 줄은 그대로`);
    }
    await countLoc(page);
    await context.close();
  }
  // 휴대폰 폭 390×844: 앱이면 사이트 아래 탭이 없고, 본문 아래 여백(.sh-main padding-bottom)도 탭 높이만큼 남지 않는다.
  const pad = {};
  for (const app of [true, false]) {
    const { context, page } = await open({ userAgent: app ? `${TABLET_UA} RobomApp/1` : TABLET_UA });
    await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
    await scoreShown(page);
    assert.equal(await page.locator(".sh-tabs").isVisible(), !app, `${app ? "앱" : "브라우저"} 390: 사이트 아래 탭`);
    pad[app ? "app" : "web"] = await page.locator(".sh-main").evaluate((node) => parseFloat(getComputedStyle(node).paddingBottom));
    await countLoc(page);
    await context.close();
  }
  assert.ok(pad.web >= 60 && pad.app < pad.web - 60, `앱 390: 본문 아래 여백 ${pad.app}px (브라우저 ${pad.web}px) — 탭 몫 빈 띠 없음`);
}


// 4) 폰 길이: 머리줄 · 하단바까지 쪽 전체 2,400px 이하
for (const [width, height] of [[360, 780], [390, 844], [430, 932]]) {
  const { context, page } = await open({ width, height });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  const tall = await page.evaluate(() => document.scrollingElement.scrollHeight);
  assert.ok(tall <= 2400, `${width}: 쪽 길이 ${tall}px`);
  assert.deepEqual(await clippedIn(page), [], `${width}: 잘린 글 없음`);
  assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth), `${width}: 옆으로 넘침 없음`);
  await countLoc(page);
  await context.close();
}

assert.deepEqual(errors, [], "콘솔 오류 없음");
await browser.close();
await server?.close();
console.log(`e2e-page-today: 통과 (${process.env.BROWSER ?? "chromium"})`);
