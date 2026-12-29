// 대회 상세 코스 지도(MASTER_PLAN §15-23)를 정적 결과(dist/static)에서 브라우저로 확인한다.
// 열쇠 없는 빌드는 그린 지도(KoreaMap), 열쇠 빌드는 네이버 지도 — 둘 다 같은 시험(엔진은 .rcm[data-engine]).
// - 종목 버튼을 바꾸면 선이 바뀌고 주소에 ?course= 가 남음, 새로 열어도 그 종목(복원)
// - +/− 로 당긴 뒤 "코스 전체 보기" → 처음 배율로, 구간 목록 km 누르면 그 지점으로 당겨 점·km 표시
// - 선 위에 마우스 → km 표시(그린 지도), "크게 보기" → 화면 가득(휠 바로 확대·초점 가둠·Esc 로 닫힘·초점 돌아옴)
// - 선이 없는 종목(김대중 평화 마라톤 5K) → 같은 틀: 같은 지도 상자에 출발·도착 장소 핀, 장소 보기·크게 보기, 이유 + 공식 코스도 + 코스 공개 알림.
//   종목이 하나도 없는 대회(고흥)도 같은 틀. 390·1440 axe 0, 가로 넘침 0, 콘솔 오류 0.
// - 장소 상세(일산호수공원): 코스 전체 보기 → 선 전체가 보이게, 크게 보기 → 지도만 화면 가득(Esc·초점 가둠·초점 돌아옴).
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browserType = browserName === "webkit" ? webkit : chromium;
const outputDir = fileURLToPath(new URL(`../screenshots/coursemap/${browserName}/`, import.meta.url));
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_COURSE_PORT ?? 4197);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const RACE = "/races/ahn-jung-geun-peace-marathon/";
const SPARSE = "/races/kim-dae-jung-peace-marathon/";
const NO_EVENTS = "/races/goheung-nuriho-marathon/";
// 장소 좌표를 확인 못 한 대회(천안 유관순): 핀·장소 이름 없이 시·군·구 둘레 점 원 + "?" + "장소 미정".
const UNKNOWN_VENUE = "/races/cheonan-yugwansun-peace-marathon/";
// 장소 코스 시험 장소: 일산호수공원(한 바퀴 선이 있는 곳, data/places-courses.json).
const PLACE = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8")).places.find((place) => place.id === "ilsan-lake");

async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target), why: nodes.slice(0, 3).map((node) => node.any.map((check) => check.message).join(" | ")) })));
  assert.deepEqual(violations.map(({ id, targets }) => ({ id, targets })), [], `${name} 접근성 위반: ${JSON.stringify(violations)}`); // why: 대비 값(글자·배경 색) 등 axe 설명 — 실패할 때 원인을 바로 보게
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const node = document.querySelector(".rcx button, main button"); return Boolean(node) && Object.keys(node).some((key) => key.startsWith("__react")); });
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
  return response;
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

/** 코스 지도 하나(scope 안)의 엔진·배율·선. 네이버면 .rcm 에, 그린 지도면 .kmap 에 배율이 있다. */
const mapOf = (scope) => `${scope} .rcm`;
async function ready(page, scope) {
  await page.waitForSelector(`${mapOf(scope)}[data-engine]`);
  const engine = process.env.NEXT_PUBLIC_NAVER_MAP_KEY_ID ? "naver" : "drawn";
  if (engine === "naver") await page.waitForSelector(`${mapOf(scope)}[data-engine="naver"][data-zoom]`, { timeout: 20_000 });
  else await page.waitForSelector(`${mapOf(scope)} .kmap[data-zoom]`);
  assert.equal(await page.locator(mapOf(scope)).getAttribute("data-engine"), engine, `${scope}: 지도 엔진`);
  await page.waitForTimeout(engine === "naver" ? 1500 : 500);
  return engine;
}
const zoomOf = (page, scope) => page.evaluate((sel) => { const root = document.querySelector(sel); return Number(root?.querySelector(".kmap")?.getAttribute("data-zoom") ?? root?.getAttribute("data-zoom")); }, mapOf(scope));
async function zoomMoved(page, scope, before, dir) {
  await page.waitForFunction(([sel, z, d]) => { const root = document.querySelector(sel); const now = Number(root?.querySelector(".kmap")?.getAttribute("data-zoom") ?? root?.getAttribute("data-zoom")); return d > 0 ? now > z + 0.4 : now < z - 0.4; }, [mapOf(scope), before, dir], { timeout: 6000 });
  return zoomOf(page, scope);
}
/** 배율이 멈출 때까지(움직임이 끝난 뒤 값). */
async function settled(page, scope) {
  let last = await zoomOf(page, scope);
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(250);
    const now = await zoomOf(page, scope);
    if (Math.abs(now - last) < 0.01) return now;
    last = now;
  }
  return last;
}
/** 지도 위 지금 지점 표시 글자(네이버: 마커, 그린 지도: 고른 핀 이름표). */
const hereText = (page, scope) => page.evaluate((sel) => { const root = document.querySelector(sel); return (root?.querySelector(".rdm-here") ?? root?.querySelector(".kmap-tag--on text"))?.textContent ?? null; }, mapOf(scope));

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withPage(width, height, run) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(context);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  try { await run(page); } finally { await context.close(); }
  assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
}

try {
  await withPage(1440, 900, async (page) => {
    await open(page, RACE);
    const section = page.locator(".rd-course");
    await section.scrollIntoViewIfNeeded();
    const engine = await ready(page, ".rcx-map");
    const tabs = section.locator(".rcx-tab");
    assert.deepEqual(await tabs.evaluateAll((nodes) => nodes.map((node) => node.querySelector("b").textContent)), ["하프 21.1km", "10K", "5K"], "종목 버튼 = 대회 종목");
    // 기본은 코스가 있는 가장 긴 종목(하프). v2 5 대회 2차: 손님에게는 예시 러너의 "내 종목"을 붙이지 않는다(바뀐 화면에 맞춰 바꾼 단언).
    await page.waitForFunction(() => document.querySelector('.rcx-tab[data-slug="half"]')?.getAttribute("aria-pressed") === "true");
    assert.doesNotMatch(await tabs.first().innerText(), /내 종목/);
    const lineHalf = await page.locator(mapOf(".rcx-map")).getAttribute("data-line");
    assert.match(lineHalf, /^하프:\d+$/);
    await page.screenshot({ path: resolve(outputDir, `course-half-1440-${engine}.png`) });

    // 종목 바꾸기 → 선이 바뀌고 주소에 남음
    const drawnPath = () => page.locator(".rcx-map .cflow-line").first().getAttribute("d");
    const d0 = engine === "drawn" ? await drawnPath() : null;
    if (engine === "drawn") {
      // 달리는 방향(v2 ⑯-5): 방향을 아는 선 → 흰 ‹ 화살표 · 흐르는 빛 · 출발 ▶ · 도착 깃발, 글 이름표("출발·도착") 핀 없음.
      const flow = page.locator(".rcx-map .cflow");
      assert.equal(await flow.count(), 1, "코스 선 한 벌");
      assert.ok((await flow.locator("path[transform]").count()) >= 3, "화살표 여러 개");
      assert.equal(await flow.locator(".cflow-start").count(), 1, "출발 ▶");
      assert.equal(await flow.locator(".cflow-end").count(), 1, "도착 깃발");
      assert.equal(await flow.locator(".cflow-flow").count() > 0, true, "흐르는 빛");
      assert.equal(await page.locator(".rcx-map .kmap-tag", { hasText: /출발|반환/ }).count(), 0, "글 이름표 핀 없음");
    }
    await tabs.nth(1).click();
    assert.equal(await tabs.nth(1).getAttribute("aria-pressed"), "true");
    await page.waitForFunction(() => document.querySelector(".rcx-map .rcm")?.getAttribute("data-line")?.startsWith("10K:"));
    if (engine === "drawn") assert.notEqual(await drawnPath(), d0, "선 모양이 바뀜");
    assert.match(page.url(), /[?&]course=10k(&|$)/, "주소에 ?course=10k");
    // 손님이 내 대회(예시 러너의 대회)에서 고른 종목 = 내 종목(대회 목록과 같은 저장 lib/race-prefs, 새 키 없음)
    await page.waitForFunction(() => document.querySelector('.rcx-tab[data-slug="10k"] .rcx-tab-mine') && !document.querySelector('.rcx-tab[data-slug="half"] .rcx-tab-mine'));
    assert.equal(await page.evaluate(() => window.localStorage.getItem("robom:my-race-distance:v1")), "ahn-jung-geun-peace-marathon|10K", "고른 종목 기억");
    assert.match((await section.locator(".rcx-sum").textContent()).replace(/\s+/g, " "), /반환 4\.\dkm/, "한 줄 요약에 반환점");
    assert.match((await section.locator(".rcx-src").textContent()).replace(/\s+/g, " "), /공식 코스 그림을 따라 그린 선, 2027 대회 기준, 12\/7 확인, © OpenStreetMap 기여자/, "출처 줄");

    // 당긴 뒤 코스 전체 보기 → 처음 배율로
    const z0 = await settled(page, ".rcx-map");
    await section.locator('.rcx-map .mapux-btn[aria-label="확대"]').click();
    const z1 = await zoomMoved(page, ".rcx-map", z0, 1);
    await section.locator('.rcx-map .mapux-btn[aria-label="확대"]').click();
    await zoomMoved(page, ".rcx-map", z1, 1);
    await section.locator(".rcx-map .rcx-fit").click();
    await page.waitForFunction(([sel, z]) => { const root = document.querySelector(sel); const now = Number(root?.querySelector(".kmap")?.getAttribute("data-zoom") ?? root?.getAttribute("data-zoom")); return Math.abs(now - z) < 0.6; }, [mapOf(".rcx-map"), z0], { timeout: 6000 });

    // 구간 목록 4km → 그 지점으로 당기고 점·km 표시
    const seg = section.locator(".rcx-seg button").filter({ hasText: /^4km/ });
    await seg.click();
    await zoomMoved(page, ".rcx-map", z0, 1);
    assert.ok((await zoomOf(page, ".rcx-map")) >= 15.5, "구간: 동네 배율까지 당김");
    assert.equal(await seg.getAttribute("aria-pressed"), "true");
    await page.waitForFunction((sel) => /4km/.test((document.querySelector(sel)?.querySelector(".rdm-here") ?? document.querySelector(sel)?.querySelector(".kmap-tag--on text"))?.textContent ?? ""), mapOf(".rcx-map"));
    await page.screenshot({ path: resolve(outputDir, `course-10k-seg-1440-${engine}.png`) });

    // 선 위에 마우스 → km 표시(그린 지도: 선 위 한 점의 화면 자리를 지도 좌표에서 센다)
    if (engine === "drawn") {
      await section.locator(".rcx-map .rcx-fit").click();
      await page.waitForTimeout(500);
      const spot = await page.evaluate(() => {
        // 달리는 방향 선(.cflow-line)은 화면 px 로 그려 scale(unit) 안에 있으니 선 자신의 화면 변환으로 센다.
        const path = document.querySelector(".rcx-map .cflow-line");
        const p = path.getPointAtLength(path.getTotalLength() * 0.3).matrixTransform(path.getScreenCTM());
        return { x: p.x, y: p.y };
      });
      await page.mouse.move(spot.x, spot.y);
      await page.waitForFunction((sel) => /^\d+(\.\d)?km$/.test(document.querySelector(sel)?.querySelector(".kmap-tag--on text")?.textContent ?? ""), mapOf(".rcx-map"));
      assert.match(await hereText(page, ".rcx-map"), /^\d+(\.\d)?km$/, "선 위 마우스: km 표시");
      await page.mouse.move(5, 5);
    }

    // 크게 보기: 화면 가득, 휠 바로 확대, 초점은 안에서만, Esc 로 닫고 초점 돌아옴
    const opener = section.locator(".rcx-big");
    await opener.click();
    const dialog = page.locator(".rcx-dialog");
    await dialog.waitFor();
    assert.equal(await dialog.getAttribute("role"), "dialog");
    assert.equal(await dialog.getAttribute("aria-modal"), "true");
    const box = await dialog.boundingBox();
    assert.ok(box.width >= 1439 && box.height >= 899, "화면 가득");
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("rcx-close")), true, "처음 초점: 닫기");
    await ready(page, ".rcx-dialog");
    assert.match(await page.locator(mapOf(".rcx-dialog")).getAttribute("data-line"), /^10K:/, "같은 코스");
    const mb = await page.locator(mapOf(".rcx-dialog")).boundingBox();
    const zb = await zoomOf(page, ".rcx-dialog");
    await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
    for (let i = 0; i < 3; i += 1) { await page.mouse.wheel(0, -120); await page.waitForTimeout(80); }
    await zoomMoved(page, ".rcx-dialog", zb, 1);
    await page.screenshot({ path: resolve(outputDir, `course-big-1440-${engine}.png`) });
    for (let i = 0; i < 25; i += 1) {
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest(".rcx-dialog"))), true, `Tab ${i + 1}: 초점이 크게 보기 안`);
    }
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest(".rcx-dialog"))), true, "Shift+Tab 도 안");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.classList.contains("rcx-big"));
    assert.equal(await page.evaluate(() => document.documentElement.style.overflow), "", "쪽 스크롤 되돌림");
    await axe(page, "코스 10K 1440");

    // 주소 ?course= 복원
    await open(page, `${RACE}?course=5k`);
    await page.locator(".rd-course").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.rcx-tab[data-slug="5k"]')?.getAttribute("aria-pressed") === "true");
    await ready(page, ".rcx-map");
    assert.match(await page.locator(mapOf(".rcx-map")).getAttribute("data-line"), /^5K:/, "?course=5k → 5K 코스");
    assert.equal(await page.locator('.rcx-tab[data-slug="10k"] .rcx-tab-mine').count(), 1, "다시 열어도 내 종목 = 손님이 고른 10K");

    // 선이 없는 종목: 같은 버튼(작은 "장소만") → 같은 지도 상자에 출발·도착 장소 핀 + 이유 + 공식 코스도 + 알림
    await open(page, SPARSE);
    const sparse = page.locator(".rd-course");
    await sparse.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.rcx-tab[data-slug="half"]')?.getAttribute("aria-pressed") === "true");
    assert.equal(await sparse.locator(".rcx-tab[data-wait]").count(), 1, "5K: 장소만");
    const mapBox = await sparse.locator(".rcx-map").boundingBox();
    await sparse.locator('.rcx-tab[data-slug="5k"]').click();
    assert.match(page.url(), /[?&]course=5k(&|$)/);
    await sparse.locator(".rcx-wait").waitFor();
    await page.waitForFunction(() => document.querySelector('.rd-course .rcx-tab[data-slug="half"]')?.getAttribute("aria-pressed") === "false"); // 고른 종목은 하나: 하프는 눌림이 풀린 뒤 잼(WebKit)
    assert.match(await sparse.locator(".rcx-wait").innerText(), /공식 코스 발표 전, 출발, 도착 장소[\s\S]*뚝섬[\s\S]*공식 코스도 보기/);
    await ready(page, ".rcx-wait .rcx-map");
    assert.match(await page.locator(mapOf(".rcx-wait .rcx-map")).getAttribute("data-line"), /^5K:venue$/, "장소 핀 지도");
    // 선이 없는 종목: 장소를 알면 종목 거리 반지름 점선 원(5K → 1.5km) + 칩, 지도 아래 출처 글 없음(ⓘ 안).
    assert.equal(await page.locator(mapOf(".rcx-wait .rcx-map")).getAttribute("data-ring"), "dash", "5K: 반지름 원");
    if (engine === "drawn") assert.match(await sparse.locator(".rcx-map .kmap-ring-chip").textContent(), /5K, 반지름 1\.5km/, "반지름 칩");
    assert.equal(await sparse.locator(".rcx-src").isVisible(), false, "출처는 ⓘ 안(처음엔 접힘)");
    await sparse.locator('.rcx-map .idot-btn').click();
    assert.equal(await sparse.locator(".rcx-src").isVisible(), true, "ⓘ 누르면 출처");
    await page.keyboard.press("Escape");
    const venueBox = await sparse.locator(".rcx-map").boundingBox();
    assert.ok(Math.abs(venueBox.height - mapBox.height) < 2 && Math.abs(venueBox.width - mapBox.width) < 2, "선 있는 종목과 같은 지도 크기");
    await page.screenshot({ path: resolve(outputDir, `course-venue-1440-${engine}.png`) });
    await axe(page, "장소 핀 1440");
    // 장소 크게 보기: 화면 가득, Esc 로 닫힘
    await sparse.locator(".rcx-big").click();
    await page.locator(".rcx-dialog").waitFor();
    await ready(page, ".rcx-dialog");
    assert.match(await page.locator(".rcx-dialog-title b").innerText(), /5K 출발, 도착 장소/);
    await page.keyboard.press("Escape");
    await page.locator(".rcx-dialog").waitFor({ state: "detached" });
    // 종목이 없는 대회도 같은 틀
    await open(page, NO_EVENTS);
    await page.locator(".rd-course .rcx-wait").scrollIntoViewIfNeeded();
    assert.match(await page.locator(".rd-course .rcx-wait").innerText(), /공식 코스 발표 전, 출발, 도착 장소/);
    assert.equal(await page.locator(".rd-course .rcx-map").count(), 1, "종목 없어도 지도 상자");
    // 장소 미정: 대회장 이름을 지도 위 핀에 달지 않고 점 원 + "?" + "장소 미정", "핀: ○○ 중심" 글 없음.
    await open(page, UNKNOWN_VENUE);
    await page.locator(".rd-course .rcx-wait").scrollIntoViewIfNeeded();
    const unknownEngine = await ready(page, ".rcx-wait .rcx-map");
    assert.equal(await page.locator(mapOf(".rcx-wait .rcx-map")).getAttribute("data-ring"), "dot", "장소 미정 원");
    if (unknownEngine === "drawn") {
      assert.match(await page.locator(".rcx-map .kmap-ring-chip").textContent(), /^장소 미정$/, "칩 장소 미정");
      assert.equal(await page.locator(".rcx-map .kmap-pin").count(), 0, "장소 미정이면 핀 없음");
    }
    assert.doesNotMatch(await page.locator(".rd-course").innerText(), /핀:|중심 · 모이는 곳/, "핀 풀이 글 없음");
    await page.screenshot({ path: resolve(outputDir, `course-unknown-1440-${unknownEngine}.png`) });
    await axe(page, "장소 미정 1440");
    assert.equal(await noOverflow(page), true, "1440 가로 넘침");
  });

  await withPage(390, 844, async (page) => {
    await open(page, RACE);
    const section = page.locator(".rd-course");
    await section.scrollIntoViewIfNeeded();
    const engine = await ready(page, ".rcx-map");
    const tab = page.locator('.rcx-tab[data-slug="10k"]');
    assert.ok((await tab.boundingBox()).height >= 44, "종목 버튼 터치 44px+");
    await tab.click();
    await page.waitForFunction(() => document.querySelector(".rcx-map .rcm")?.getAttribute("data-line")?.startsWith("10K:"));
    await section.locator(".rcx-seg button").first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(outputDir, `course-10k-390-${engine}.png`), fullPage: false });
    await axe(page, "코스 390");
    assert.equal(await noOverflow(page), true, "390 가로 넘침");
    await section.locator(".rcx-big").click();
    await page.locator(".rcx-dialog").waitFor();
    await ready(page, ".rcx-dialog");
    const close = await page.locator(".rcx-close").boundingBox();
    assert.ok(close.x >= 0 && close.x + close.width <= 390 && close.height >= 44, "390: 닫기 단추가 화면 안 · 44px+");
    assert.equal(await page.evaluate(() => document.querySelector(".rcx-dialog").scrollWidth <= 391), true, "390: 크게 보기 가로 넘침 없음");
    await page.screenshot({ path: resolve(outputDir, `course-big-390-${engine}.png`) });
    await axe(page, "크게 보기 390");
    await page.locator(".rcx-close").click();
    await page.locator(".rcx-dialog").waitFor({ state: "detached" });
  });
  // ── 장소 상세 코스(§15-23): 코스 전체 보기 · 크게 보기(지도만 화면 가득, Esc·초점) ──
  await withPage(1440, 900, async (page) => {
    const placeZoom = () => page.evaluate(() => Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom") ?? document.querySelector(".pl-map .wmap")?.getAttribute("data-zoom")));
    await open(page, `/places/?c=${PLACE.lat},${PLACE.lng}&z=17`);
    await page.waitForSelector(".pl-map .wmap[data-zoom], .pl-map .kmap[data-zoom]");
    // 주소의 배율(z=17)이 지도에 닿은 뒤부터 잼(그 전에 재면 "넓어짐"을 견줄 값이 아님).
    await page.waitForFunction(() => Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom") ?? document.querySelector(".pl-map .wmap")?.getAttribute("data-zoom")) >= 16.5, null, { timeout: 8000 });
    const card = page.locator(".pl-card", { hasText: PLACE.name }).first();
    await card.click();
    assert.equal(await card.getAttribute("aria-pressed"), "true", "코스 있는 장소 고름");
    const fit = page.locator(".pl-panel .pl-course-fit");
    await fit.waitFor();
    await page.waitForTimeout(600);
    // 고르자마자 코스 전체로 맞춰졌을 수 있어, 사람처럼 한 번 크게 본 뒤에 [코스 전체 보기]를 누른다.
    const picked = await placeZoom();
    await page.locator('.pl-map .mapux-btn[aria-label="확대"]').click();
    await page.waitForFunction((z) => Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom") ?? document.querySelector(".pl-map .wmap")?.getAttribute("data-zoom")) > z + 0.3, picked, { timeout: 8000 });
    await page.waitForTimeout(400);
    const z0 = await placeZoom();
    await fit.click();
    await page.waitForFunction((z) => { const now = Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom") ?? document.querySelector(".pl-map .wmap")?.getAttribute("data-zoom")); return now < z - 0.5; }, z0, { timeout: 6000 }).catch(async (error) => { // 맥에서 드물게 걸림(12/22, 원인 못 찾음): 그때 상태를 남긴다
      console.error("코스 전체 보기 뒤 배율 그대로", { z0, now: await placeZoom(), url: page.url(), button: await fit.innerText().catch(() => "없음"), panel: (await page.locator(".pl-panel").innerText().catch(() => "없음")).slice(0, 80) });
      throw error;
    });
    // 선 전체가 지도 안(고른 장소 칸을 비운 왼쪽)에 들어옴
    if (await page.locator(".pl-map .kmap-line").count()) {
      await page.waitForTimeout(500);
      const inside = await page.evaluate(() => { const line = document.querySelector(".pl-map .kmap-line").getBoundingClientRect(); const map = document.querySelector(".pl-map").getBoundingClientRect(); const panel = document.querySelector(".pl-panel").getBoundingClientRect(); return line.left >= map.left - 1 && line.top >= map.top - 1 && line.bottom <= map.bottom + 1 && line.right <= panel.left + 1; });
      assert.equal(inside, true, "코스 전체 보기: 선 전체가 보이는 곳에");
    }
    await page.screenshot({ path: resolve(outputDir, "place-course-fit-1440.png") });
    const big = page.locator(".pl-panel .pl-course-big");
    await big.click();
    await page.waitForSelector(".pl[data-big]");
    const map = await page.locator(".pl-map").boundingBox();
    assert.ok(map.x <= 0 && map.y <= 0 && map.width >= 1439 && map.height >= 899, "크게 보기: 지도 화면 가득");
    assert.equal(await page.locator(".pl-map").getAttribute("role"), "dialog");
    await page.waitForFunction(() => document.activeElement?.classList.contains("pl-big-close"));
    assert.equal(await page.locator(".pl-panel").isVisible(), false, "크게 보기: 고른 장소 칸 숨김");
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest(".pl-map"))), true, `장소 크게 보기 Tab ${i + 1}: 초점 안`);
    }
    await page.screenshot({ path: resolve(outputDir, "place-course-big-1440.png") });
    await axe(page, "장소 코스 크게 보기 1440");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector(".pl[data-big]"));
    await page.waitForFunction(() => document.activeElement?.classList.contains("pl-course-big"));
    assert.equal(await noOverflow(page), true, "장소 1440 가로 넘침");
  });
  // ── 러닝 코스 상세 지도(2-1 B-4): 처음 배율이 핀 하나가 아니라 코스 선 전체에 맞춰짐(선이 지도 안) ──
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await withPage(width, height, async (page) => {
      // 코스 상세는 쪽 대부분이 서버 HTML 이라 open()(본문 단추 하이드레이션 기다림) 대신 지도 선이 그려질 때까지만 기다린다.
      await page.goto(`${baseUrl}/places/gyeonggi/${PLACE.id}/`, { waitUntil: "domcontentloaded" });
      const box = page.locator(".cx-place-map");
      await box.scrollIntoViewIfNeeded();
      await page.locator(".cx-place-map .kmap-line").first().waitFor({ timeout: 20_000 });
      await page.waitForTimeout(400);
      const inside = await page.evaluate(() => {
        const map = document.querySelector(".cx-place-map").getBoundingClientRect();
        return [...document.querySelectorAll(".cx-place-map .kmap-line")].every((node) => { const line = node.getBoundingClientRect(); return line.width > 0 && line.left >= map.left - 1 && line.right <= map.right + 1 && line.top >= map.top - 1 && line.bottom <= map.bottom + 1; });
      });
      assert.equal(inside, true, `장소 상세 ${width}: 코스 선 전체가 지도 안`);
    });
  }

  console.log(`${browserName}: 코스 지도 — 종목 버튼·선 바뀜·?course= 복원·코스 전체 보기·구간 이동·크게 보기(Esc·초점)·코스 준비 중 · 장소 코스 전체 보기·크게 보기 · axe 0`);
} finally {
  await browser.close();
  server?.close();
}
