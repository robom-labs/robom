// 오늘 화면(/today/) 쪽 전용 e2e — 대개편 묶음 1 1단계.
// 1) 손님·동네 안 고름: 기본 동네(서울 마포구)로 바로 점수·옷차림, 위치는 묻지 않음, 큰 버튼은 진짜 갈 곳(/train/#훈련)으로, 안 되는 버튼 없음.
// 2) 밤 10시 반(가짜 시계): 지난 시각이 아니라 "내일 아침 …"을 권한다.
// 3) 회원(플랜 없음): 예시 러너 값 0, 주 버튼은 "플랜 시작하기". 회원 확인 중: 예시 대신 뼈대.
// 4) 표시 설정 마일: 오늘 화면 거리·페이스가 mi.
// 5) 미세먼지: 자료가 없으면(지금 기상청 파일 pm25: null) 칸이 없고, 자료가 있으면 보인다(가짜 값 없음).
// 6) 덜컥 밀림: 날씨가 늦게 와도 폰 CLS 0.1 이하.
// 7) 오늘 훈련 블록 줄 카드: 바로 넣기 → ① ② ③ · 했어요 · 큰 시작(?run=) → 진행 화면.
// 8) 로봄 앱 웹 화면(UA RobomApp/) 태블릿 800×1280: 왼쪽 메뉴 줄·휴대폰으로 보내기·앱 받기 없이 본문이 왼쪽 끝까지,
//    휴대폰 390×844: 사이트 아래 탭과 그 몫 아래 여백 없음. 보통 브라우저는 그대로.
// 9) 오늘 2차 하루 하늘 띠: 누르면 풍선 · 화살표 키 · 화면 읽기 · [숫자] 줄 단추(표 아님) · 고른 시각 = 옷차림 시각 · 챙길 것.
// 10) 오늘 2차: 폰 360 · 390 · 430 에서 쪽 전체 길이(머리줄 · 하단바 · 바닥글 포함) 2,400px 이하.
// 12) 하루 하늘 띠 누른 상태: 360 · 390 · 768 · 1440 × 24시각 모두 — 풍선이 알약 줄 · 기온 · 깃발 · 시간 글자와 겹침 0, 화면 · 카드 밖 0.
//     카드 바깥 누름은 풍선만 닫음(고른 시각 · 누른 것 그대로), 같은 시각 다시 누름 = 닫혔으면 다시 열기 · 열렸으면 풀기, Esc · Enter/Space 로 풀림, 알약 · [숫자] 줄도 같은 규칙(aria-pressed).
// v2 1차: 그림 아래 범례·쓰는 법 글 0 · 코치 말은 눌렀을 때만 · 알약 잘림 0(1번 단계에서).
// 오늘 2차: 하늘 창(점수 한 줄 · 알약 3 · 로봄 러너 · 첫 화면 그림 한 장) · 마네킹 이름표 5 · 챙길 것 3 · 표 · 막대 · 반원 0 · 그림 아래 풀이 줄 0(1번 단계에서).
// 모든 단계에서 위치 요청 0번. BROWSER=webkit 로 웹킷. E2E_TODAY_PORT 로 포트(기본 5000).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
const LIBRARY_SOURCE = await readFile(new URL("../lib/train-week/library.ts", import.meta.url), "utf8");
const PIRI = /피리|LSD 90분|롱런 90분|10K 50분 깨기|러너 엉덩이|6:20~6:50|주 연속|Lv\.24/;
/** 웹에서 아직 안 되는 일로 가던 버튼(막다른 길)·저장 안 되는 몸 상태. */
const DEAD = /앱에서 시작|앱에서 실내 훈련|휴대폰으로 보내기|실내 훈련 보내기|알림 받기|오늘 몸 어때요|내일로 옮기기/;
/** 그림 아래 범례·쓰는 법 풀이 글(v2 ④-1 · 1-1 C) — 하나도 없어야 한다. */
const EXPLAIN = /마우스를 올리면|막대를 누르면|위 막대 =|물방울이 있는 때만|새 앱에서 내 기록으로|띠를 누르면|그림을 누르면|자료:|출처|기상청 제공|범례/;
// 오늘 2차(T2-W): 옛 반원 게이지 · 24칸 막대 띠 · 시간별 막대 그래프 · 이번 주 막대 · 훈련 구간 막대 · 표 — 하나도 없어야 한다.
const OLD_BARS = "table, .sky-gauge, .sky-band, .sky-band .srow, .td-hch, .td-hcol, .td-bars, .td-segs .bar, .td-seg, .td-sense, .td-sits, [role=table], [role=grid]";
// 그림(svg · img · picture) 바로 다음 형제가 글이면 "그림 아래 풀이 줄"(scripts/check-copy caption 과 같은 기준, 클라이언트에서 그린 뒤 다시 본다).
const captionsUnder = (page) => page.evaluate(() => [...document.querySelectorAll(".td svg, .td img, .td picture")].map((art) => {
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

const scoreShown = (page) => page.waitForFunction(() => /^\d+$/.test(document.querySelector(".td-sky .tw-score .num")?.textContent ?? ""));
const countLoc = async (page) => { locAsks += await page.evaluate(() => window.__todayLoc ?? 0); };

// 1) 손님 · 동네 안 고름 · 폰과 PC
for (const [width, height] of [[390, 844], [1440, 900]]) {
  const { context, page } = await open({ width, height });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  await page.waitForSelector(".td-wear .mq-tags li");
  const main = await page.locator("main").innerText();
  // 하늘 창 = 점수 한 줄 + 알약(기온 · 바람 · 비) + 로봄 러너, 하루 하늘 띠, 마네킹 이름표 5 · 챙길 것 알약 3
  // 점수 줄은 flex(숫자 · "점 · 등급" 두 칸)라 innerText 는 칸마다 줄을 바꿔 읽는다 → 글은 textContent, 한 줄은 실제 자리로 본다.
  const score = page.locator(".td-sky .tw-score");
  assert.match(((await score.textContent()) ?? "").trim(), /^\d+점 · \S+/, `${width}: 점수 글`);
  const scoreRows = await score.evaluate((el) => { const boxes = [...el.children].map((child) => child.getBoundingClientRect()); return boxes.length === 2 && boxes.every((box) => box.top < boxes[0].bottom && box.bottom > boxes[0].top) && boxes[1].left >= boxes[0].right - 1; });
  assert.ok(scoreRows, `${width}: 점수 한 줄(숫자 옆에 "점 · 등급")`);
  assert.equal(await page.locator(".td-sky .tw-pills .tw-t, .td-sky .tw-pills .tw-w, .td-sky .tw-pills .tw-rain").count(), 3, `${width}: 하늘 창 알약 3`);
  assert.equal(await page.locator(".td-sky .tw-mascot").count(), 1, `${width}: 로봄 러너`);
  assert.equal(await page.locator(".td-sky .tw-art img[fetchpriority=high]").count(), 1, `${width}: 첫 화면 하늘 그림 한 장만 먼저`);
  assert.equal(await page.locator(".db [role=slider]").count(), 1, `${width}: 하루 하늘 띠`);
  assert.equal(await page.locator(".td-wear .mq-tags li").count(), 5, `${width}: 이름표 5`);
  assert.deepEqual(await page.locator(".td-wear .mq-tags li span").allInnerTexts(), ["머리", "윗옷", "장갑", "아래", "양말"], `${width}: 이름표 차례`);
  assert.ok(await page.locator(".td-wear .td-carry li:not([data-mine]) .td-carry-pill").count() >= 3, `${width}: 챙길 것 알약 3`);
  assert.equal(await page.locator(OLD_BARS).count(), 0, `${width}: 표 · 막대 띠 · 반원 0`);
  // 기획 순서(MASTER 3-4): 하늘 창 → 하루 띠 → 오늘 할 일 → 옷차림 → 이번 주 → 가까운 코스(· 주말 대회는 그 주말 대회가 있을 때만)
  const order = await page.evaluate(() => [".td-sky", ".db", ".td-day", ".td-wear", ".td-sum", ".td-near"].map((sel) => Math.round(document.querySelector(sel)?.getBoundingClientRect().top ?? -1)));
  assert.ok(order.every((top) => top >= 0), `${width}: 여섯 칸 다 있음 (${order})`);
  assert.deepEqual([...order].sort((a, b) => a - b), order, `${width}: 칸 차례 (${order})`);
  if (width < 768) {
    // "오늘 할 일"은 한 카드: 예시 훈련 한 줄이 블록 카드 맨 위(오른쪽 훈련 카드는 폰에 없음)
    assert.equal(await page.locator(".td-day .td-day-lead:visible").count(), 1, `${width}: 예시 훈련 한 줄은 블록 카드 안`);
    assert.equal(await page.locator(".td-work:visible").count(), 0, `${width}: 훈련 카드는 따로 두 번 보이지 않음`);
    const lead = await page.locator(".td-day-lead").evaluate((el) => Math.round(el.getBoundingClientRect().top));
    assert.ok(lead > order[2] && lead < order[3], `${width}: 예시 훈련(오늘 할 일)은 옷차림 앞`);
    assert.equal(await page.locator(".td-next:visible, .td-near-map:visible").count(), 0, `${width}: 폰은 배지 칸 · 코스 지도 없음`);
    assert.equal(await page.locator(".td-near-list li:visible").count(), 1, `${width}: 폰은 가까운 코스 한 곳`);
  }
  assert.deepEqual(await captionsUnder(page), [], `${width}: 그림 아래 풀이 줄 0`);
  // 옷 그림은 첫 화면 밖이라 늦게, 하늘 그림 말고 먼저 받는 그림 없음
  assert.equal(await page.locator(".td-wear img[loading=eager]").count(), 0, `${width}: 옷 그림은 lazy`);
  // ⑲ 62-1: 동네가 없으면 그 자리에 동네 고르기 3판 첫 칸([현재 위치로 찾기] + 찾기 칸)만 · 예시 동네 목록 0
  assert.equal(await page.locator(".td-pick .rg-find").count(), 1, `${width}: 첫 칸 [현재 위치로 찾기]`);
  assert.equal(await page.locator(".td-pick .rg-search input").count(), 1, `${width}: 첫 칸 찾기 칸`);
  assert.equal(await page.locator(".td-pick .rg-sido, .td-pick .rg-row").count(), 0, `${width}: 첫 칸에는 시·도 칩 · 예시 동네 없음`);
  assert.equal(await page.locator(".td-fail").count(), 0, `${width}: 동네 고르기·실패 안내 없이 점수`);
  assert.doesNotMatch(main, DEAD, `${width}: 막다른 버튼 없음`);
  assert.doesNotMatch(main, EXPLAIN, `${width}: 그림 아래 풀이·범례 글 없음`);
  assert.equal(await page.locator(".sky-rleg, .td-wxleg").count(), 0, `${width}: 범례 칸 없음`);
  assert.equal(await page.locator(".td-coach[open]").count(), 0, `${width}: 코치 말은 눌렀을 때만`);
  // 알약 잘림 0: 점수 카드 알약·1·2·3등 알약 글이 칸 밖으로 넘치거나 말줄임 되지 않음
  const clipped = await page.evaluate(() => [...document.querySelectorAll(".td-sky .tw-pills li, .td-sky .tw-score, .db-rank, .db-seg button, .db-axis span, .mq-tags li, .td-carry-pill, .td-work-chips span, .td-pick .rg-find")].filter((el) => {
    const box = el.getBoundingClientRect();
    const card = (el.closest("section, header") ?? document.body).getBoundingClientRect();
    return el.scrollWidth > el.clientWidth + 1 || box.right > card.right + 1 || box.left < card.left - 1;
  }).map((el) => el.textContent));
  assert.deepEqual(clipped, [], `${width}: 잘린 알약 없음`);
  assert.equal(await page.locator(".td-body, .td-hd .ui-btn--primary").count(), 0, `${width}: 몸 상태 칸·머리줄 앱 버튼 없음`);
  assert.doesNotMatch(main, /미세먼지 (좋음|보통|나쁨|매우 나쁨)|초미세먼지/, `${width}: 미세먼지 자료가 없으면 칸 없음(가짜 값 없음)`);
  const h1 = (await page.locator(".td-hd h1").innerText()).trim();
  assert.doesNotMatch(h1, /\.\s\S/, `${width}: 추천은 한 문장 (${h1})`);
  assert.equal(await page.locator("main .ds-btn--primary:visible, main .ui-btn--primary:visible").count(), 1, `${width}: 주 버튼은 하나`);
  // 큰 버튼: PC = 훈련 카드 [이 훈련 하는 법], 폰 = 블록 카드 맨 위 한 줄의 [이 훈련 하는 법]
  const start = page.locator(width < 768 ? ".td-day-lead .td-lead-go" : ".td-main .td-work .td-start");
  assert.equal(await start.count(), 1, `${width}: 하는 법 단추 하나`);
  assert.ok(await start.evaluate((el) => el.classList.contains("ds-btn--primary")), `${width}: 하는 법 단추가 주 버튼`);
  if (width >= 768) assert.equal(await page.locator(".td-day-lead").filter({ visible: true }).count(), 0, `${width}: PC 는 블록 카드 안 한 줄 없음`);
  const href = await start.getAttribute("href");
  assert.match(href ?? "", /^\/train\/#[a-z0-9-]+$/, `${width}: 훈련 하는 법은 훈련 사전으로 (${href})`);
  // 첫 칸 찾기: 두 글자 → 줄 → 고르면 내 동네로 고정되고 첫 칸이 사라짐(위치는 묻지 않음)
  await page.locator(".td-pick .rg-search input").fill("마포");
  await page.locator(".td-pick .rg-row").first().waitFor();
  assert.match(await page.locator(".td-pick .rg-row").first().innerText(), /마포구/, `${width}: 마포 → 마포구`);
  await page.locator(".td-pick .rg-row").first().click();
  // 동 목록(19-D1)이 있으면 동 줄로 넘어감 → "마포구 전체", 없으면 바로 고정.
  await page.waitForFunction(() => !document.querySelector(".td-pick") || document.querySelector('.td-pick .rg-row[data-kind="all"]'));
  if (await page.locator('.td-pick .rg-row[data-kind="all"]').count()) await page.locator('.td-pick .rg-row[data-kind="all"]').click();
  await page.waitForFunction(() => !document.querySelector(".td-pick"));
  assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:v1")), "서울 마포구", `${width}: 내 동네로 고정`);
  await countLoc(page);
  // 큰 버튼을 누르면 훈련 화면에서 바로 그 훈련의 상세가 열린다(막다른 길 아님 · 옛 창 없음). 이름은 훈련 90 의 그 id 이름과 같아야 한다.
  const id = href.split("#")[1];
  const name = LIBRARY_SOURCE.match(new RegExp(`\\["${id}", "[a-z]+", "([^"]+)"`))?.[1];
  assert.ok(name, `${width}: ${href} 는 지금 훈련 90 에 있음`);
  await start.click();
  await page.waitForURL((url) => url.pathname === "/train/" && url.hash === `#${id}`);
  const detail = page.locator(".tw-det").filter({ visible: true }).first();
  await detail.waitFor();
  assert.equal((await detail.locator(".tw-det-name").innerText()).trim(), name, `${width}: 그 훈련의 상세가 열림`);
  assert.equal(await detail.getByRole("button", { name: /^(폰|오늘)에 담기$/ }).count(), 1, `${width}: 담기 단추`);
  assert.equal(await page.locator("dialog[open]").count(), 0, `${width}: 옛 훈련 창은 안 뜸`);
  await countLoc(page);
  await context.close();
}

// 2) 밤 10시 반: 내일 아침을 권한다(지난 시각 "밤 10~11시" 아님)
{
  const clockAt = new Date("2026-12-10T13:30:00Z"); // 한국 22:30
  const morning = (hour, dayIndex) => (dayIndex === 1 && hour >= 6 && hour <= 8 ? { feel: 10, temp: 12, wind: 1 } : {});
  const { context, page } = await open({ clockAt, tune: morning, region: "서울 마포구" });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  const h1 = (await page.locator(".td-hd h1").innerText()).trim();
  assert.match(h1, /^내일 (새벽|오전) \d+시에 /, `밤: 내일 아침 (${h1})`);
  assert.doesNotMatch(h1, /밤 1[01]시|오늘/, `밤: 지난 시각을 권하지 않음 (${h1})`);
  assert.equal(await page.locator(".td-hd h1[data-night]").count(), 1, "밤: 추천 줄은 밤 모습");
  assert.match(await page.locator(".td-bh").innerText(), /내일 하루/, "밤: 하루 띠는 내일 하루");
  assert.match(await page.locator(".td-vd").innerText(), /오늘은 푹 쉬어요/, "밤: 하늘 창 한마디");
  assert.match(await page.locator(".td-wear-at").innerText(), /^내일 /, "밤: 옷차림도 내일 그 시간");
  assert.equal(await page.locator(".db-now").count(), 0, "밤: 내일 띠에는 지금 바늘 없음");
  assert.equal(await page.locator(".td-sky[data-time=night]").count(), 1, "밤 10시 반: 하늘 창은 밤");
  await countLoc(page);
  await context.close();
}

// 3) 회원(플랜 없음) · 회원 확인 중
{
  const { context, page } = await open({ seed: MEMBER, hint: true });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await page.waitForSelector(".mb-view .td-hd");
  await scoreShown(page);
  const main = await page.locator("main").innerText();
  assert.doesNotMatch(main, PIRI, "회원: 예시 러너 값 없음");
  assert.doesNotMatch(main, DEAD, "회원: 막다른 버튼 없음");
  assert.equal(await page.locator(".td-work, .td-day-lead").count(), 0, "회원: 예시 훈련 카드 · 한 줄 없음");
  const action = page.locator(".td-acts .ds-btn--primary");
  assert.equal(await action.innerText(), "플랜 시작하기");
  assert.equal(await action.getAttribute("href"), "/plan/");
  assert.match(await page.locator(".td-hd h1").innerText(), /가볍게 20분|오늘 날씨/, "회원: 추천 한 문장");
  await countLoc(page);
  await context.close();
}
{
  const { context, page } = await open({ seed: MEMBER, hint: true, slowAuth: 2500 });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.member === "1");
  await page.waitForTimeout(600);
  const visible = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((el) => el.children.length === 0 && getComputedStyle(el).visibility !== "hidden" && el.getClientRects().length).map((el) => el.textContent).join(" "));
  assert.doesNotMatch(visible, PIRI, "확인 중: 예시 러너 값이 보이지 않음");
  await page.waitForSelector(".mb-view .td-hd", { timeout: 15000 });
  assert.doesNotMatch(await page.locator("main").innerText(), PIRI, "확인 뒤: 예시 러너 값 없음");
  await countLoc(page);
  await context.close();
}

// 4) 표시 설정 마일
{
  const { context, page } = await open({ display: { unit: "mile", pace: "per", weekStart: "sun", clock: "ampm", coach: "bom", outfit: "fit" } });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  // 폰: 예시 훈련은 블록 카드 맨 위 한 줄(.td-lead-p)
  await page.waitForSelector(".td-day-lead .td-lead-p");
  assert.match(await page.locator(".td-lead-p").innerText(), /\/mi/, "마일: 페이스 /mi");
  assert.match(await page.locator(".td-lead-p").innerText(), /약 [\d.]+mi/, "마일: 거리 mi");
  // 폰: 이번 주 통계 줄은 맨 아래 [더 보기] 안
  await page.locator(".td-fold-btn").click();
  assert.match(await page.locator(".td-fold .td-stats").innerText(), /mi/, "마일: 이번 주 거리");
  assert.match(await page.locator(".td-near-list").innerText(), /mi/, "마일: 가까운 코스 거리");
  assert.doesNotMatch(await page.locator(".td-near-list").innerText(), /\dkm/, "마일: km 없음");
  await countLoc(page);
  await context.close();
}

// 5) 미세먼지 자료가 있으면 보인다(자료 길이 생겼을 때 그대로 쓰는지)
{
  const { context, page } = await open({ region: "서울 마포구", tune: () => ({ pm25: 60 }) });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  assert.match(await page.locator(".td-sky .tw-air").innerText(), /미세먼지 나쁨/, "미세먼지 자료가 있으면 알약");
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

// 7) 오늘 훈련 = 블록 줄 카드(⑱-3 · ⑱-16): 빈 날은 초보 바로 넣기 → 블록 ① ② ③ + [했어요] + 큰 [시작](?run=today-<오늘>) → 진행 화면
for (const [width, height] of [[390, 844], [1440, 900]]) {
  const { context, page } = await open({ width, height });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  const card = page.locator(".td-day");
  await card.locator(".td-day-quick button").first().click();
  await card.locator(".td-day-blocks li").first().waitFor();
  const kinds = await card.locator(".td-day-blocks li").evaluateAll((items) => items.map((item) => item.getAttribute("data-color")));
  assert.deepEqual(kinds, ["yellow", "green", "teal"], `${width}: 준비 → 걷기 → 마무리`);
  assert.deepEqual(await card.locator(".td-day-no").allInnerTexts(), ["1", "2", "3"], `${width}: ① ② ③`);
  // [했어요] → ✓, 다시 누르면 되돌림(새로 읽어도 남음 · 이 기기)
  await card.locator(".td-day-act").first().click();
  assert.equal(await card.locator(".td-day-no").first().innerText(), "✓", `${width}: 끝냄 표시`);
  await page.reload({ waitUntil: "load" });
  await card.locator(".td-day-blocks li").first().waitFor();
  assert.equal(await card.locator(".td-day-no").first().innerText(), "✓", `${width}: 새로 읽어도 끝냄 남음`);
  // 큰 시작: ?run=today-<오늘> (폰 · 타이머와 같은 오늘 할 것 한 줄) → 진행 화면(SequenceHost)
  const go = card.locator(".td-day-go");
  if (width >= 768) { // 타이머와 [시작]은 휴대폰에서만
    assert.equal(await go.count(), 0, `${width}: 시작 없음`);
    await countLoc(page);
    await context.close();
    continue;
  }
  const href = await go.getAttribute("href");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("robom:days:v1")).lines);
  assert.equal(saved.length, 1, `${width}: 넣은 줄 하나`);
  assert.equal(href, `/today/?run=today-${saved[0].date}`, `${width}: 시작 = ?run=today-<넣은 날>`);
  const box = await go.boundingBox();
  assert.ok(box && box.height >= 48, `${width}: 큰 시작 버튼`);
  await go.click();
  await page.waitForSelector(".sq[role=dialog]");
  assert.doesNotMatch(page.url(), /run=/, `${width}: 진행 화면은 주소에 남지 않음`);
  await countLoc(page);
  await context.close();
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

// 9) 오늘 2차: 하루 하늘 띠 — 누르면 그 시각 풍선(시각 · 점수 · 기온 · 바람 · 비), 화살표 키 · 화면 읽기, [숫자]는 표가 아닌 줄 단추, 고른 시각 = 옷차림 시각
for (const [width, height] of [[390, 844], [1440, 900]]) {
  const clockAt = new Date("2026-12-10T01:10:00Z"); // 한국 오전 10:10
  const { context, page } = await open({ width, height, clockAt, region: "서울 마포구" });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  const band = page.locator(".db [role=slider]");
  assert.equal(await page.locator(".db-tip").count(), 0, `${width}: 처음엔 풍선 없음`);
  assert.equal(await page.locator(".db-now").count(), 1, `${width}: 지금 바늘`);
  assert.equal(await page.locator(".td-sky[data-time=day]").count(), 1, `${width}: 오전 10시 맑은 날 하늘 창은 낮`);
  const box = await band.boundingBox();
  await page.mouse.click(box.x + box.width * (15.5 / 24), box.y + box.height / 2);
  await page.locator(".db-tip").waitFor();
  const tip = await page.locator(".db-tip").innerText();
  assert.match(tip, /오후 3시/, `${width}: 누른 시각 (${tip})`);
  assert.match(tip, /\d+점/, `${width}: 점수`);
  assert.match(tip, /-?\d+°/, `${width}: 기온`);
  assert.match(tip, /바람 \d+m\/s/, `${width}: 바람`);
  assert.match(tip, /비 \d+%/, `${width}: 비`);
  assert.equal(await band.getAttribute("aria-valuenow"), "15", `${width}: 누른 시각 = 슬라이더 값`);
  assert.match(await band.getAttribute("aria-valuetext") ?? "", /^오후 3시 \d+점 .+, 기온 -?\d+도, 바람 [\d.]+m\/s, 비 \d+%$/, `${width}: 화면 읽기 글`);
  assert.match(await page.locator(".td-wear-at").innerText(), /오후 3시/, `${width}: 옷차림도 그 시각`);
  // 풍선이 화면 · 카드 밖으로 넘치지 않음
  const spill = await page.evaluate(() => { const tipBox = document.querySelector(".db-tip").getBoundingClientRect(); const card = document.querySelector(".db").getBoundingClientRect(); return tipBox.left < card.left - 1 || tipBox.right > card.right + 1 || tipBox.right > innerWidth; });
  assert.equal(spill, false, `${width}: 풍선 넘침 없음`);
  // 키보드: → 한 칸 · End 23시 · Home 0시
  await band.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await band.getAttribute("aria-valuenow"), "16", `${width}: → 한 시간`);
  await page.keyboard.press("End");
  assert.equal(await band.getAttribute("aria-valuenow"), "23", `${width}: End`);
  await page.keyboard.press("Home");
  assert.equal(await band.getAttribute("aria-valuenow"), "0", `${width}: Home`);
  // [숫자]: 3시간마다 줄 단추(표 아님), 누르면 그 시각
  await page.locator(".db-seg button", { hasText: "숫자" }).click();
  const rows = page.locator(".db-rows button.db-row");
  assert.ok(await rows.count() >= 2, `${width}: 숫자 줄`);
  assert.equal(await page.locator(".db table, .db [role=table], .db [role=grid]").count(), 0, `${width}: 숫자 보기도 표 아님`);
  const rowHours = await rows.locator("b").allInnerTexts();
  await rows.nth(1).click();
  assert.deepEqual(await rows.locator("b").allInnerTexts(), rowHours, `${width}: 줄을 눌러도 줄 목록은 그대로(밀림 없음)`);
  assert.equal(await rows.nth(1).getAttribute("aria-pressed"), "true", `${width}: 누른 줄(${rowHours[1]})이 골라짐`);
  assert.equal(await page.locator(".db-rows button.db-row[aria-pressed=true]").count(), 1, `${width}: 고른 줄은 하나`);
  assert.equal(await page.locator(OLD_BARS).count(), 0, `${width}: 눌러 본 뒤에도 표 · 막대 0`);
  assert.deepEqual(await captionsUnder(page), [], `${width}: 눌러 본 뒤에도 그림 아래 풀이 줄 0`);
  // 챙길 것: 알약을 누르면 챙김, [+] → 적어서 더하기
  const pill = page.locator(".td-carry li:not([data-mine]) .td-carry-pill").first();
  await pill.click();
  assert.equal(await pill.getAttribute("aria-pressed"), "true", `${width}: 챙김`);
  await page.locator(".td-carry-plus").click();
  await page.locator("#td-carry-in").fill("이어폰");
  await page.locator(".td-carry-add button[type=submit]").click();
  await page.locator(".td-carry li[data-mine]").first().waitFor();
  assert.match(await page.locator(".td-carry li[data-mine]").first().innerText(), /이어폰/, `${width}: 적은 챙길 것이 알약으로`);
  await countLoc(page);
  await context.close();
}

// 10) 오늘 2차: 폰 길이 2,400px 이하(MASTER 3-4) — 머리줄 · 하단바 · 바닥글까지 쪽 전체(document.scrollingElement.scrollHeight), 동네를 고른 손님 · 날씨 받은 뒤
for (const [width, height] of [[360, 780], [390, 844], [430, 932]]) {
  const { context, page } = await open({ width, height, region: "서울 마포구" });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  await page.waitForSelector(".td-wear .mq-tags li");
  await page.waitForSelector(".td-near-list");
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  const { tall, parts } = await page.evaluate(() => ({
    tall: document.scrollingElement.scrollHeight,
    parts: [...document.querySelectorAll(".td > *, .td-main > *, .td-side > *")].map((el) => `${(el.className || el.tagName).toString().split(" ").find((name) => name.startsWith("td") || name === "tw" || name === "db") ?? el.tagName}:${Math.round(el.getBoundingClientRect().height)}`).join(" "),
  }));
  console.log(`  폰 ${width}: 쪽 전체 길이 ${tall}px (${parts})`);
  assert.equal(await page.locator(".td-fold-btn[aria-expanded=false]").count(), 1, `폰 ${width}: [더 보기]는 접힌 채로 잼`);
  assert.equal(await page.locator(".td-fold-in").count(), 0, `폰 ${width}: 접힌 칸은 그리지 않은 채로 잼`);
  assert.ok(tall <= 2400, `폰 ${width}: 쪽 전체 길이 ${tall}px > 2400`);
  await context.close();
}

// 11) 오늘 2차: 폰은 맨 아래 접힌 [더 보기] 하나 — 펼치면 6칸(배지 · 코스 지도 · 준비도 · 코치 말 · 이번 주 통계 · 옷 모두 보기), 접힌 동안 지도 0.
//     PC · 태블릿은 [더 보기] 없이 6칸이 원래 자리.
const MAP_URL = /oapi\.map\.naver\.com|navermaps|map\.pstatic\.net/;
const MAP_DOM = ".wmap, .kmap, .wmap-canvas";
for (const [width, height] of [[360, 780], [390, 844], [430, 932]]) {
  const { context, page } = await open({ width, height, region: "서울 마포구" });
  const mapAsks = [];
  page.on("request", (request) => { if (MAP_URL.test(request.url())) mapAsks.push(request.url()); });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  await page.waitForSelector(".td-near-list");
  await page.waitForSelector(".td-day .td-day-lead");
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  const fold = page.locator(".td-fold");
  assert.equal(await fold.count(), 1, `폰 ${width}: [더 보기] 하나`);
  const foldBtn = fold.locator(".td-fold-btn");
  assert.equal(await foldBtn.count(), 1, `폰 ${width}: [더 보기] 단추 하나`);
  assert.equal(((await foldBtn.textContent()) ?? "").trim(), "더 보기", `폰 ${width}: 설명 없이 "더 보기" 한 낱말`);
  assert.equal(await foldBtn.getAttribute("aria-expanded"), "false", `폰 ${width}: 처음은 접힘(화면 읽기)`);
  assert.equal(await foldBtn.getAttribute("aria-controls"), "td-fold-in", `폰 ${width}: 펼칠 칸을 가리킴`);
  assert.equal(await page.locator(".td-fold-in").count(), 0, `폰 ${width}: 처음은 접힘`);
  const foldTop = await fold.evaluate((el) => el.getBoundingClientRect().top);
  for (const sel of [".td-near", ".td-wear", ".td-sum"]) assert.ok(foldTop > await page.locator(sel).first().evaluate((el) => el.getBoundingClientRect().bottom), `폰 ${width}: [더 보기]는 맨 아래(${sel} 다음)`);
  if (await page.locator(".td-race").count()) assert.ok(foldTop > await page.locator(".td-race").evaluate((el) => el.getBoundingClientRect().bottom), `폰 ${width}: 주말 대회 다음`);
  // 접힌 동안 지도 · 큰 그림 요청 0, 6칸은 어디에도 보이지 않음
  assert.equal(await page.locator(MAP_DOM).count(), 0, `폰 ${width}: 접힌 동안 지도 그리지 않음`);
  assert.deepEqual(mapAsks, [], `폰 ${width}: 접힌 동안 지도 요청 0`);
  // 오늘 화면(.td) 안만 본다 — 바닥글의 "기온별 러닝 복장"(/guide/what-to-wear/) 링크는 공용 틀이라 셈 밖.
  const shownFolded = await page.locator(".td :is(.td-next, .td-near-map, .ins-rdl, .td-coach, .td-stats, .td-tail, .td-work, a[href='/guide/what-to-wear/'], a[href='/places/'])").filter({ visible: true })
    .evaluateAll((els) => els.map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}${el.getAttribute("href") ? `[${el.getAttribute("href")}]` : ""}`));
  assert.deepEqual(shownFolded, [], `폰 ${width}: 접힌 동안 6칸 · 훈련 카드 안 보임`);
  // 키보드로 펼치기(단추에 초점 → Enter)
  await foldBtn.focus();
  await page.keyboard.press("Enter");
  await page.locator("#td-fold-in.td-fold-in").waitFor();
  assert.equal(await foldBtn.getAttribute("aria-expanded"), "true", `폰 ${width}: 펼침(화면 읽기)`);
  const inFold = (sel) => page.locator(`.td-fold .td-fold-in ${sel}`).filter({ visible: true }).count();
  assert.equal(await inFold(".td-next"), 1, `폰 ${width}: 펼치면 배지 칸`);
  await page.locator(`.td-fold .td-near-map :is(${MAP_DOM})`).first().waitFor();
  assert.equal(await inFold(".td-near-map"), 1, `폰 ${width}: 펼치면 코스 지도`);
  const indoorNow = await page.locator(".td-day-lead[data-indoor]").count();
  assert.equal(await inFold(".td-work-chips"), 1, `폰 ${width}: 펼치면 훈련 칩(플랜 · 주차)`);
  assert.equal(await inFold(".ins-rdl"), indoorNow ? 0 : 1, `폰 ${width}: 펼치면 준비도 줄(실내로 바꾼 날은 없음)`);
  assert.equal(await inFold(".td-coach"), 1, `폰 ${width}: 펼치면 코치 말`);
  assert.equal(await inFold(".td-coach[open]"), 0, `폰 ${width}: 코치 말은 눌렀을 때만`);
  assert.equal(await inFold(".td-tail"), 1, `폰 ${width}: 펼치면 헬스·식단`);
  assert.equal(await inFold(".td-stats"), 1, `폰 ${width}: 펼치면 이번 주 통계 줄`);
  assert.equal(await inFold("a[href='/guide/what-to-wear/']"), 1, `폰 ${width}: 펼치면 옷 모두 보기`);
  assert.equal(await inFold("a[href='/places/']"), 1, `폰 ${width}: 펼치면 러닝 코스 더 보기`);
  assert.equal(await page.locator(".td-near .td-near-more:visible").count(), 0, `폰 ${width}: 코스 더 보기는 [더 보기] 안에만`);
  assert.equal(await page.locator(".td-main .td-coach:visible, .td-main .td-stats:visible, .td-near > .td-near-in .td-near-map:visible, .td-wear .td-more:visible").count(), 0, `폰 ${width}: 원래 자리에는 그대로 없음`);
  assert.equal(await page.locator("main .ds-btn--primary:visible, main .ui-btn--primary:visible").count(), 1, `폰 ${width}: 펼쳐도 주 버튼은 하나`);
  // 다시 누르면(Space) 접힘
  await foldBtn.focus();
  await page.keyboard.press("Space");
  await page.locator(".td-fold-in").waitFor({ state: "detached" });
  assert.equal(await foldBtn.getAttribute("aria-expanded"), "false", `폰 ${width}: 다시 누르면 접힘`);
  await countLoc(page);
  await context.close();
}
for (const [width, height] of [[768, 1024], [1440, 900]]) {
  const { context, page } = await open({ width, height, region: "서울 마포구" });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  await page.waitForSelector(".td-main .td-work");
  await page.locator(`.td-near .td-near-map :is(${MAP_DOM})`).first().waitFor();
  assert.equal(await page.locator(".td-fold, .td-fold-btn, .td-fold-link").count(), 0, `${width}: [더 보기] 없음`);
  const placed = async (sel) => page.locator(sel).filter({ visible: true }).count();
  assert.equal(await placed(".td-side > .td-next"), 1, `${width}: 배지 칸 원래 자리`);
  assert.equal(await placed(".td-near > .td-near-in > .td-near-map"), 1, `${width}: 코스 지도 원래 자리`);
  const indoorNow = await page.locator(".td-main .td-work[data-indoor]").count();
  assert.equal(await placed(".td-main .td-work .ins-rdl"), indoorNow ? 0 : 1, `${width}: 준비도 줄 원래 자리`);
  assert.equal(await placed(".td-main .td-work .td-coach"), 1, `${width}: 코치 말 원래 자리`);
  assert.equal(await placed(".td-main .td-work .td-tail"), 1, `${width}: 헬스·식단 원래 자리`);
  assert.equal(await placed(".td-main .td-sum .td-stats"), 1, `${width}: 이번 주 통계 줄 원래 자리`);
  assert.equal(await placed(".td-wear .td-r-hd .td-more[href='/guide/what-to-wear/']"), 1, `${width}: 옷 모두 보기 원래 자리`);
  await countLoc(page);
  await context.close();
}

// 12) 하루 하늘 띠 누른 상태: 풍선이 띠 위 알약 줄 · 기온 글자 · 깃발 · 시간 글자를 덮지 않고, 화면 · 카드 밖으로 넘치지 않음(모든 시각).
//     카드 바깥 누름은 풍선만 닫고(고른 시각 · 누른 것 그대로), 같은 시각을 다시 누르면 · Esc · Enter/Space 로 풀림.
const tipHits = (page) => page.evaluate(() => {
  const tip = document.querySelector(".db-tip");
  if (!tip) return ["풍선 없음"];
  const t = tip.getBoundingClientRect();
  const card = document.querySelector(".db").getBoundingClientRect();
  const out = [];
  for (const el of document.querySelectorAll(".db-pills, .db-pills > *, .db-temp, .db-flag, .db-flag b, .db-axis span")) {
    const r = el.getBoundingClientRect();
    if (r.width && r.height && t.left < r.right - 0.5 && r.left < t.right - 0.5 && t.top < r.bottom - 0.5 && r.top < t.bottom - 0.5) out.push(`겹침 ${el.className || el.tagName} "${el.textContent}"`);
  }
  if (t.left < -0.5 || t.right > innerWidth + 0.5 || t.left < card.left - 1 || t.right > card.right + 1) out.push(`넘침 ${Math.round(t.left)}~${Math.round(t.right)}`);
  return out;
});
for (const [width, height] of [[360, 780], [390, 844], [768, 1024], [1440, 900]]) {
  const { context, page } = await open({ width, height, clockAt: new Date("2026-12-10T01:10:00Z"), region: "서울 마포구" });
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await scoreShown(page);
  const band = page.locator(".db [role=slider]");
  await band.scrollIntoViewIfNeeded();
  assert.ok(await page.locator(".db-rank").count() >= 1 && await page.locator(".db-flag").count() >= 1 && await page.locator(".db-temp").count() >= 1, `${width}: 알약 · 깃발 · 기온 글자가 있는 날로 잼`);
  const hitHour = async (hour) => { const box = await band.boundingBox(); await page.mouse.click(box.x + box.width * ((hour + 0.5) / 24), box.y + box.height / 2); };
  const bad = [];
  for (let hour = 0; hour < 24; hour += 1) {
    await hitHour(hour);
    if (await band.getAttribute("aria-valuenow") !== String(hour)) bad.push(`${hour}시: 고른 시각 ${await band.getAttribute("aria-valuenow")}`);
    for (const hit of await tipHits(page)) bad.push(`${hour}시: ${hit}`);
  }
  assert.deepEqual(bad, [], `${width}: 누른 상태 풍선 겹침 · 넘침 0`);
  // 같은 시각 다시 누름 → 풀림, 다시 누르면 다시 고름
  await hitHour(23);
  assert.equal(await page.locator(".db-tip").count(), 0, `${width}: 같은 시각 다시 누르면 풀림`);
  await hitHour(23);
  assert.equal(await page.locator(".db-tip").count(), 1, `${width}: 다시 누르면 다시 고름`);
  // 카드 바깥 누름 → 풍선만 닫힘: 누른 것(챙길 것 알약)은 그대로 받히고, 고른 시각은 띠에 남음(카드 안 [그림] 단추는 풍선 그대로)
  await page.locator(".db-seg button", { hasText: "그림" }).click();
  assert.equal(await page.locator(".db-tip").count(), 1, `${width}: 카드 안을 누르면 그대로`);
  const wearAt = await page.locator(".td-wear-at").innerText();
  const carryPill = page.locator(".td-carry li:not([data-mine]) .td-carry-pill").first();
  const carryName = await carryPill.locator("b").innerText();
  const carryWas = await carryPill.getAttribute("aria-pressed");
  await carryPill.click();
  assert.equal(await page.locator(".db-tip").count(), 0, `${width}: 카드 바깥을 누르면 풍선 닫힘`);
  assert.equal(await page.locator(".td-carry li:not([data-mine]) .td-carry-pill").first().locator("b").innerText(), carryName, `${width}: 바깥 누름 뒤 챙길 것 목록 그대로`);
  assert.equal(await carryPill.getAttribute("aria-pressed"), carryWas === "true" ? "false" : "true", `${width}: 누른 챙길 것 알약이 받힘`);
  assert.equal(await page.locator(".td-wear-at").innerText(), wearAt, `${width}: 옷차림 시각 그대로`);
  assert.equal(await band.getAttribute("aria-valuenow"), "23", `${width}: 고른 시각 그대로`);
  assert.match(await band.getAttribute("aria-valuetext") ?? "", /^밤 11시 /, `${width}: 화면 읽기도 고른 시각`);
  await band.scrollIntoViewIfNeeded();
  const mark = await page.evaluate(() => {
    const el = document.querySelector(".db-pick");
    if (!el) return null;
    const r = el.getBoundingClientRect(), b = document.querySelector(".db-band").getBoundingClientRect(), cs = getComputedStyle(el);
    return { w: r.width, h: r.height, mid: (r.left + r.width / 2 - b.left) / b.width, opacity: Number(cs.opacity), visibility: cs.visibility };
  });
  assert.ok(mark && mark.w > 0 && mark.h > 0 && mark.opacity > 0 && mark.visibility === "visible", `${width}: 풍선이 닫혀도 고른 시각 표시가 띠에 보임 (${JSON.stringify(mark)})`);
  assert.ok(Math.abs(mark.mid - 23.5 / 24) < 0.5 / 24, `${width}: 고른 표시가 23시 칸 (${mark.mid})`);
  // 닫힌 뒤 같은 시각 누름 = 풍선 다시 열기, 열린 상태에서 같은 시각 = 고름 풀기
  await hitHour(23);
  assert.equal(await page.locator(".db-tip").count(), 1, `${width}: 닫힌 뒤 같은 시각을 누르면 풍선 다시 열림`);
  assert.equal(await band.getAttribute("aria-valuenow"), "23", `${width}: 다시 열어도 같은 시각`);
  await hitHour(23);
  assert.equal(await page.locator(".db-tip").count(), 0, `${width}: 열린 풍선의 같은 시각을 다시 누르면 풀림`);
  assert.equal(await page.locator(".db-pick").count(), 0, `${width}: 풀리면 고른 표시도 없음`);
  // Esc → 풀림
  await hitHour(12);
  assert.equal(await page.locator(".db-tip").count(), 1, `${width}: 다시 고름`);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".db-tip").count(), 0, `${width}: Esc 로 풀림`);
  // 키보드: Enter 로 고르고 Space 로 풀기
  await band.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".db-tip").count(), 1, `${width}: Enter 로 고름`);
  await page.keyboard.press(" ");
  assert.equal(await page.locator(".db-tip").count(), 0, `${width}: Space 로 풀림`);
  // 알약 · [숫자] 줄: 다시 누르면 풀림(aria-pressed 가 따라감)
  const rank = page.locator(".db-rank").first();
  await rank.click();
  assert.equal(await rank.getAttribute("aria-pressed"), "true", `${width}: 알약 누름`);
  await rank.click();
  assert.equal(await rank.getAttribute("aria-pressed"), "false", `${width}: 알약 다시 누르면 풀림`);
  assert.equal(await page.locator(".db-tip").count(), 0, `${width}: 알약 풀면 풍선도 없음`);
  await page.locator(".db-seg button", { hasText: "숫자" }).click();
  const row = page.locator(".db-rows button.db-row").nth(1);
  await row.click();
  assert.equal(await row.getAttribute("aria-pressed"), "true", `${width}: 줄 누름`);
  await row.click();
  assert.equal(await row.getAttribute("aria-pressed"), "false", `${width}: 줄 다시 누르면 풀림`);
  await countLoc(page);
  await context.close();
}

assert.equal(locAsks, 0, "오늘 화면은 위치를 묻지 않는다(누를 때만)");
assert.deepEqual(errors, [], "콘솔 오류 없음");
await browser.close();
await server?.close();
console.log(`e2e-page-today: 통과 (${process.env.BROWSER ?? "chromium"})`);
