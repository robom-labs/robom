// 지도(MASTER_PLAN §15-19)를 정적 결과(dist/static)에서 브라우저로 확인한다. 지도 열쇠 없는 빌드라 그린 지도(KoreaMap)로 본다.
// - 장소(/places/, 휠 바로 확대): 휠로 배율이 바뀜(커서 자리 중심), 끌면 옮겨짐, 두 번 눌러 확대, +/− 단추, 키보드 +/−·화살표,
//   처음은 내 위치(없으면 서울) 근처, 배율별 보기(시·도 동그라미 → 묶음 → 핀), 지도를 움직이면 "이 지역에서 다시 찾기"를 눌러야 목록이 바뀜(§54),
//   주소에 자리 저장 → 새로고침해도 같은 자리, 종류 칩 11개(칩 그림 = 핀 그림)·길이 칩, "지도에 더 보기" 층·지도 모양 단추가 눌림(멀리서 누른 층은 그 배율까지 당김).
// - 코스 선: 선이 있는 장소를 고르면 선이 그려지고(15배율~ 출발, 17배율~ 1km 표시), 지도 출처 줄에 "코스 © OpenStreetMap 기여자",
//   고른 장소 칸에 "코스 4.5km · 한 바퀴". 그린 지도로 늘 보고, 열쇠를 넣은 빌드면 가짜 네이버 지도(e2e-naver-stub.mjs)로 네이버 쪽 길도 본다.
// - 첫 화면(/) 장소 지도(긴 쪽 안의 작은 지도, 휠 양보): 그냥 휠은 쪽이 스크롤되고 안내가 뜸, ⌘/Ctrl+휠은 확대, 지도를 누른 뒤에는 휠로 확대.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { fakeNaverDrawn, stubNaverMaps } from "./e2e-naver-stub.mjs";
import { mapFirst } from "./lib/places-map.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browserType = browserName === "webkit" ? webkit : chromium;
const outputDir = fileURLToPath(new URL(`../screenshots/map/${browserName}/`, import.meta.url));
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_MAP_PORT ?? 4196);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const node = document.querySelector("main button, main a[href]"); return Boolean(node) && Object.keys(node).some((key) => key.startsWith("__react")); });
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
  return response;
}
const zoomOf = (page, scope = ".pl-map") => page.locator(`${scope} .kmap`).getAttribute("data-zoom").then(Number);
const modeOf = (page, scope = ".pl-map") => page.locator(`${scope} .kmap`).getAttribute("data-mode");
const viewBox = (page, scope = ".pl-map") => page.locator(`${scope} .kmap > svg`).getAttribute("viewBox");
/** 배율이 바뀔 때까지(지도 움직임은 다음 그림에서 보인다). */
async function zoomChanged(page, before, scope = ".pl-map", dir = 1) {
  await page.waitForFunction(([sel, z, d]) => { const now = Number(document.querySelector(`${sel} .kmap`)?.getAttribute("data-zoom")); return d > 0 ? now > z + 0.3 : now < z - 0.3; }, [scope, before, dir], { timeout: 5000 });
  return zoomOf(page, scope);
}

// 코스 선 시험 장소: 일산호수공원(한 바퀴 4.5km).
const COURSE_ID = "ilsan-lake";
const courseData = JSON.parse(await readFile(new URL("../data/places-courses.json", import.meta.url), "utf8")).courses[COURSE_ID];
const coursePlace = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8")).places.find((place) => place.id === COURSE_ID);
const courseLabel = `코스 ${courseData.km.toFixed(1)}km, 한 바퀴`;
/** 코스 선이 있는 장소 근처(배율 16)를 열고 목록에서 그 장소를 고른다. */
async function pickCoursePlace(page) {
  await open(page, `/places/?c=${coursePlace.lat},${coursePlace.lng}&z=16`);
  await page.waitForSelector(".pl-map .wmap[data-zoom]");
  const card = page.locator(".pl-card", { hasText: coursePlace.name }).first();
  await card.click();
  assert.equal(await card.getAttribute("aria-pressed"), "true", "코스 있는 장소 고름");
}

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withPage(width, height, run, { naver = "off" } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  // 열쇠를 넣은 빌드라도 바깥 네이버 지도는 부르지 않는다: 기본은 빈 스크립트(→ 그린 지도로 돌아감), naver: "fake" 는 가짜 네이버 지도.
  if (naver === "fake") await stubNaverMaps(context);
  else await context.route(/oapi\.map\.naver\.com/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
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
  // ── 장소: 휠 바로 확대 · 끌기 · 두 번 눌러 · 단추 · 키보드 · 배율별 보기 · 목록 따라 바뀜 · 주소 저장 ──
  await withPage(1440, 900, async (page) => {
    await open(page, "/places/"); await mapFirst(page); // 시안 2판 RaceC: 폰은 목록 먼저 → [지도]
    await page.waitForSelector(".pl-map .kmap[data-zoom]");
    // §54 내 위치 먼저: 위치를 못 받으면(시험 브라우저는 위치 권한 없음) 서울 근처 코스부터, 지도도 서울 가까이.
    await page.waitForFunction(() => /서울 근처/.test(document.querySelector(".pl-count")?.textContent ?? ""));
    await page.waitForFunction(() => Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom")) >= 10, null, { timeout: 8000 });
    assert.ok(await page.locator(".pl-locate").isVisible(), "내 위치 켜기 단추");
    assert.equal(await page.locator(".pl-research").count(), 0, "처음에는 다시 찾기 단추 없음");
    // 전국 칩 → 전국 배율
    await page.locator(".pl-region", { hasText: "전국" }).click();
    await page.waitForFunction(() => Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom")) <= 8.5, null, { timeout: 8000 });
    const z0 = await zoomOf(page);
    assert.ok(z0 >= 6 && z0 <= 8.5, `처음은 전국 배율(${z0})`);
    assert.equal(await modeOf(page), "sido", "전국: 시·도 동그라미");
    assert.ok(await page.locator('.pl-map .kmap-pin[data-kind="bubble"]').count() >= 10, "시·도 동그라미 + 수");
    const all = Number(await page.locator(".pl-count .num").innerText());

    // 종류 칩 11개(§54), 칩 그림 = 핀 그림(같은 색 변수)
    assert.deepEqual(await page.locator(".pl-kinds .ui-chip").evaluateAll((chips) => chips.map((chip) => chip.childNodes[1]?.textContent?.trim())), ["트랙", "강변", "하천", "바다", "공원", "호수", "언덕", "숲길", "둘레길", "성곽길", "실내"]);
    // 길이 칩
    assert.deepEqual(await page.locator(".pl-lengths .ui-chip").allInnerTexts(), ["3km 미만", "3~5km", "5km 이상", "한 바퀴 코스"]);

    // 휠: 커서 자리(서울 쪽)를 중심으로 당김
    const box = await page.locator(".pl-map .kmap > svg").boundingBox();
    const seoul = await page.locator('.pl-map .kmap-pin[data-kind="bubble"]').first().boundingBox();
    await page.mouse.move(seoul.x + seoul.width / 2, seoul.y + seoul.height / 2);
    const scrollBefore = await page.evaluate(() => window.scrollY);
    for (let i = 0; i < 3; i += 1) { await page.mouse.wheel(0, -100); await page.waitForTimeout(60); }
    const z1 = await zoomChanged(page, z0);
    assert.ok(z1 >= z0 + 2.5, `휠 3번 = 약 3단계(${z0} → ${z1})`);
    assert.equal(await page.evaluate(() => window.scrollY), scrollBefore, "지도가 주인공인 화면: 휠이 쪽을 스크롤하지 않음");
    assert.equal(await modeOf(page), "cluster", "9~12배율: 묶음");
    assert.ok(await page.locator('.pl-map .kmap-pin[data-kind="cluster"] .kmap-ring').count() >= 1, "묶음 테두리 = 종류 비율 색");

    // 끌기: 보이는 범위가 옮겨진다
    const vb1 = await viewBox(page);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2 - 60, { steps: 6 });
    await page.mouse.up();
    const vb2 = await viewBox(page);
    assert.notEqual(vb2, vb1, "끌어서 이동");
    const [x1, y1] = vb1.split(" ").map(Number);
    const [x2, y2] = vb2.split(" ").map(Number);
    assert.ok(x2 > x1 && y2 > y1, "끈 방향 반대로 지도가 따라옴");

    // 두 번 눌러 확대, +/− 단추, 키보드
    const z2 = await zoomOf(page);
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    const z3 = await zoomChanged(page, z2);
    await page.locator('.pl-map .mapux-btn[aria-label="확대"]').click();
    const z4 = await zoomChanged(page, z3);
    await page.locator('.pl-map .mapux-btn[aria-label="축소"]').click();
    const z5 = await zoomChanged(page, z4, ".pl-map", -1);
    await page.locator(".pl-map .kmap > svg").focus();
    await page.keyboard.press("+");
    const z6 = await zoomChanged(page, z5);
    const vb6 = await viewBox(page);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(([v]) => document.querySelector(".pl-map .kmap > svg")?.getAttribute("viewBox") !== v, [vb6]);
    // 두 번 더 휠 → 동네 배율(13~)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 2; i += 1) { await page.mouse.wheel(0, -100); await page.waitForTimeout(60); }
    const z7 = await zoomChanged(page, z6);
    assert.ok(z7 >= 13, `가까이(${z7})`);
    assert.ok(["pins", "labels"].includes(await modeOf(page)), "13배율~: 핀 하나하나");

    // 지도를 움직여도 목록은 그대로 → "이 지역에서 다시 찾기"를 누르면 지도 안 코스로 바뀜(네이버 지도처럼), 주소에 자리 저장
    assert.equal(Number(await page.locator(".pl-count .num").innerText()), all, "지도만 움직여서는 목록이 안 바뀜");
    await page.locator(".pl-research").click();
    await page.waitForFunction((n) => Number(document.querySelector(".pl-count .num")?.textContent) < n, all);
    assert.match(await page.locator(".pl-count").innerText(), /이 지역/);
    assert.equal(await page.locator(".pl-research").count(), 0, "누르면 단추가 사라짐");
    const saved = await zoomOf(page);
    await page.waitForFunction((z) => { const m = /[?&]c=[\d.]+,[\d.]+&z=([\d.]+)/.exec(window.location.search); return Boolean(m) && Math.abs(Number(m[1]) - z) < 0.1; }, saved);
    await page.screenshot({ path: resolve(outputDir, "places-zoomed-1440.png") });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction((z) => Math.abs(Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom")) - z) < 0.3, saved, { timeout: 8000 });

    // 지도에 더 보기: 층·지도 모양 단추가 눌림. 멀리서 누른 층은 보이는 배율까지 당김.
    await page.locator(".pl-map .mapux-home").click();
    await zoomChanged(page, saved, ".pl-map", -1);
    const toggle = page.locator(".mapux-layers-toggle");
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    assert.deepEqual(await page.locator(".mapux-layer").allInnerTexts(), ["코스 선", "자전거길", "화장실", "급수대", "야간 조명"]);
    const toilet = page.locator('.mapux-layer[data-layer="toilet"]');
    await toilet.click();
    assert.equal(await toilet.getAttribute("aria-pressed"), "true", "화장실 켬");
    await page.waitForFunction(() => Number(document.querySelector(".pl-map .kmap")?.getAttribute("data-zoom")) >= 16.9, null, { timeout: 5000 });
    assert.equal(await modeOf(page), "course", "17배율: 코스 위");
    await toilet.click();
    assert.equal(await toilet.getAttribute("aria-pressed"), "false", "화장실 끔");
    const bike = page.locator('.mapux-layer[data-layer="bike"]');
    await bike.click();
    assert.equal(await bike.getAttribute("aria-pressed"), "true", "자전거길 켬");
    for (const type of ["terrain", "satellite", "normal"]) {
      await page.locator(`.mapux-type[data-type="${type}"]`).click();
      assert.equal(await page.locator(`.mapux-type[data-type="${type}"]`).getAttribute("aria-pressed"), "true", `지도 모양 ${type}`);
    }
    await page.screenshot({ path: resolve(outputDir, "places-layers-1440.png") });
    await axe(page, "장소 지도 1440");
  });

  // ── 긴 쪽 안의 작은 지도(대회 상세 코스 지도, 그린 지도): 휠 양보(쪽 스크롤 + 안내), ⌘/Ctrl+휠 확대, 누른 뒤 휠 확대 ──
  // (대개편 11a: 첫 화면 소개판 지도가 3초 판에서 빠져, 같은 "협조 휠" 지도가 있는 대회 상세 코스 지도에서 본다.)
  await withPage(1440, 900, async (page) => {
    await open(page, "/races/ahn-jung-geun-peace-marathon/");
    const scope = ".rcx-map .rcm";
    await page.locator(scope).waitFor();
    await page.locator(scope).scrollIntoViewIfNeeded();
    await page.waitForSelector(`${scope} .kmap[data-zoom]`);
    // 지도 위쪽을 화면 위에서 150px 자리로(지도 가운데가 화면 안에 오게, 아래로는 쪽이 더 내려갈 수 있게).
    await page.evaluate((sel) => window.scrollBy(0, document.querySelector(sel).getBoundingClientRect().top - 150), scope);
    const box = await page.locator(`${scope} .kmap > svg`).boundingBox();
    assert.ok(box && box.y + box.height * 0.5 < 900, "지도 가운데가 화면 안");
    const z0 = await zoomOf(page, scope);
    const y0 = await page.evaluate(() => window.scrollY);
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    await page.mouse.wheel(0, 200);
    await page.waitForFunction((y) => window.scrollY > y, y0);
    await page.waitForSelector(`${scope} .mapux-hint[data-on]`, { state: "attached" });
    assert.match(await page.locator(`${scope} .mapux-hint`).innerText(), /^(⌘|Ctrl) \+ 스크롤로 확대$/, "안내 글");
    assert.equal(await zoomOf(page, scope), z0, "그냥 휠은 지도를 당기지 않음");
    await page.waitForFunction((sel) => !document.querySelector(`${sel} .mapux-hint`)?.hasAttribute("data-on"), scope, { timeout: 3000 });
    // Ctrl+휠(맥이 아닌 브라우저 기준) → 확대, 쪽은 그대로
    const box2 = await page.locator(`${scope} .kmap > svg`).boundingBox();
    await page.mouse.move(box2.x + box2.width * 0.6, box2.y + box2.height * 0.5);
    const y1 = await page.evaluate(() => window.scrollY);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    const z1 = await zoomChanged(page, z0, scope);
    assert.equal(await page.evaluate(() => window.scrollY), y1, "Ctrl+휠은 쪽을 스크롤하지 않음");
    // 지도를 한 번 누른 뒤에는 그냥 휠로 확대(포인터가 지도를 떠날 때까지)
    await page.mouse.click(box2.x + 30, box2.y + box2.height - 40);
    await page.mouse.wheel(0, -100);
    await zoomChanged(page, z1, scope);
    assert.equal(await page.evaluate(() => window.scrollY), y1, "누른 뒤 휠은 지도 확대");
    await page.screenshot({ path: resolve(outputDir, "race-map-wheel-1440.png") });
  });

  // ── 코스 선(그린 지도): 고르면 선 · 출발(15~) · 1km(17~) · 지도 출처 줄 · 고른 장소 칸 "코스 4.5km · 한 바퀴" ──
  let naverBuild = false;
  await withPage(1440, 900, async (page) => {
    await pickCoursePlace(page);
    naverBuild = (await page.locator(".pl-map .wmap-canvas").count()) > 0;
    assert.equal(await page.locator(".pl-map .wmap").getAttribute("data-engine"), "drawn", "그린 지도");
    await page.waitForSelector(".pl-map .kmap-line");
    assert.equal(await page.locator(".pl-map .kmap-line").count(), 1, "고른 장소 선 하나");
    await page.locator(".pl-map .kmap-start").first().waitFor({ state: "attached" }); // 확대가 끝나야(15배율~) 붙음
    assert.equal(await page.locator(".pl-map .kmap-start").count(), 1, "15배율~: 출발");
    assert.equal(await page.locator(".pl-map .kmap-km").count(), 0, "16배율: 1km 표시는 아직");
    assert.equal(await page.locator(".pl-map .kmap-credit-extra").innerText().then((text) => text.replace(/\s*[·,]\s*$/, "")), "코스 © OpenStreetMap 기여자", "지도 출처 줄에 OSM");
    assert.ok((await page.locator(".pl-map .kmap-credit").evaluate((node) => parseFloat(getComputedStyle(node).fontSize))) >= 12, "출처 글 12px 이상");
    assert.equal(await page.locator(".pl-panel .pl-course").innerText(), courseLabel, "고른 장소 칸 코스 줄");
    assert.equal(await page.locator(".pl-panel .pl-course-src").innerText(), "출발한 곳으로 돌아옴 · 선 © OpenStreetMap 기여자", "고른 장소 칸 코스 출처 줄");
    // 출처 줄이 고른 장소 칸·축척 막대와 겹치지 않음
    const overlap = await page.evaluate(() => {
      const rect = (sel) => document.querySelector(sel)?.getBoundingClientRect();
      const credit = rect(".pl-map .kmap-credit");
      const hit = (a, b) => Boolean(a && b) && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      return { panel: hit(credit, rect(".pl-panel")), scale: hit(credit, rect(".pl-map .mapux-scale")) };
    });
    assert.deepEqual(overlap, { panel: false, scale: false }, "출처 줄 겹침 없음");
    // 고르면 코스 전체가 보이는 배율(화면 크기마다 다름)로 맞춰진다. 17 이 될 때까지 [확대] → 그제야 1km 표시.
    for (let z = await zoomOf(page), n = 0; z < 17 && n < 4; n += 1) {
      assert.equal(await page.locator(".pl-map .kmap-km").count(), 0, `${z}배율: 1km 표시는 아직`);
      await page.locator('.pl-map .mapux-btn[aria-label="확대"]').click();
      z = await zoomChanged(page, z);
    }
    await page.waitForFunction(() => document.querySelectorAll(".pl-map .kmap-km").length > 0);
    assert.equal(await page.locator(".pl-map .kmap-km").count(), Math.floor(courseData.km), "17배율~: 1km 표시");
    await page.screenshot({ path: resolve(outputDir, "places-course-drawn-1440.png") });
    // 고른 것을 풀면 선·OSM 출처도 사라짐(코스 선 층은 꺼져 있음)
    await page.locator(".pl-panel-close").click();
    await page.waitForFunction(() => !document.querySelector(".pl-map .kmap-line"));
    assert.equal(await page.locator(".pl-map .kmap-credit-extra").count(), 0, "선이 없으면 OSM 출처도 없음");
  });

  // ── 코스 선(네이버 지도): 열쇠를 넣은 빌드에서만 — 가짜 네이버 지도에 선·출발·1km·출처 띠 ──
  if (naverBuild) {
    await withPage(1440, 900, async (page) => {
      await pickCoursePlace(page);
      await page.waitForSelector('.pl-map .wmap[data-engine="naver"][data-zoom]');
      await page.waitForFunction(() => (window.__fakeNaver?.polylines ?? []).some((line) => line.map && line.o.strokeColor !== "#ffffff"));
      const drawn = await fakeNaverDrawn(page);
      assert.equal(drawn.lines.length, 1, "네이버: 고른 장소 선 하나");
      assert.deepEqual(drawn.lines[0].path, courseData.path, "네이버: 선 = 자료의 길");
      assert.equal(drawn.starts, 1, "네이버: 출발");
      assert.equal(await page.locator(".pl-map .wmap-credit").innerText(), "코스 © OpenStreetMap 기여자", "네이버: 출처 띠");
      assert.equal(await page.locator(".pl-panel .pl-course").innerText(), courseLabel, "네이버: 고른 장소 칸 코스 줄");
      const hit = await page.evaluate(() => {
        const a = document.querySelector(".pl-map .wmap-credit")?.getBoundingClientRect();
        return [".pl-panel", ".pl-map .mapux-scale"].some((sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return Boolean(a && b) && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; });
      });
      assert.equal(hit, false, "네이버: 출처 띠 겹침 없음");
      await page.locator('.pl-map .mapux-btn[aria-label="확대"]').click();
      await page.waitForFunction(() => Number(document.querySelector(".pl-map .wmap")?.getAttribute("data-zoom")) >= 17);
      await page.waitForFunction(() => window.__fakeNaver.markers.some((marker) => marker.map && (marker.o.icon?.content ?? "").includes("wmap-km")));
      assert.equal((await fakeNaverDrawn(page)).ticks, Math.floor(courseData.km), "네이버 17배율~: 1km 표시");
      await page.locator(".pl-panel-close").click();
      await page.waitForFunction(() => !document.querySelector(".pl-map .wmap-credit"));
      assert.equal((await fakeNaverDrawn(page)).lines.length, 0, "네이버: 고른 것을 풀면 선 사라짐");
    }, { naver: "fake" });
  }

  // ── 휴대폰: 깨지지 않음(가로 넘침 없음, 단추 보임) ──
  await withPage(390, 844, async (page) => {
    await open(page, "/places/"); await mapFirst(page); // 시안 2판 RaceC: 폰은 목록 먼저 → [지도]
    await page.waitForSelector(".pl-map .kmap[data-zoom]");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), true, "390 가로 넘침");
    assert.equal(await page.locator('.pl-map .mapux-btn[aria-label="확대"]').isVisible(), true, "390 확대 단추");
    assert.equal(await page.locator(".mapux-layers-toggle").isVisible(), true, "390 지도에 더 보기");
    // 코스 있는 장소를 고르면 카드 안에 "코스 4.5km · 한 바퀴", 지도에 선
    await pickCoursePlace(page);
    assert.equal(await page.locator(".pl-inline .pl-course").innerText(), courseLabel, "390 카드 안 코스 줄");
    await page.waitForSelector(".pl-map .kmap-line");
    assert.match(await page.locator("#map-credit").innerText(), /코스 © OpenStreetMap 기여자/, "390 목록 아래 지도 출처에 OSM");
  });

  // ── 거리 단위(대개편 6+7 1단계): 설정 › 표시에서 마일을 고르면 카드·고른 코스 칸의 코스 길이가 mi(1km 안 트랙은 m 그대로) ──
  await withPage(1440, 900, async (page) => {
    await page.addInitScript(() => localStorage.setItem("robom:display:v1", JSON.stringify({ unit: "mile" })));
    await pickCoursePlace(page);
    const mile = `코스 ${(courseData.km / 1.609344).toFixed(1)}mi, 한 바퀴`;
    await page.waitForFunction((text) => document.querySelector(".pl-panel .pl-course")?.textContent === text, mile, { timeout: 8000 });
    assert.match(await page.locator(".pl-card", { hasText: coursePlace.name }).first().locator(".pl-card-len").innerText(), /\d\.\dmi\b/, "카드 코스 줄도 마일");
    assert.doesNotMatch(await page.locator(".pl-card", { hasText: coursePlace.name }).first().locator(".pl-card-len").innerText(), /km/, "카드에 km 남지 않음");
  });
  console.log(`e2e-page-map: 장소 지도(휠·끌기·두 번·단추·키보드·배율별·목록·주소·층) · 코스 선(그린 지도${naverBuild ? " · 가짜 네이버 지도" : ""}) · 대회 코스 지도(휠 양보·Ctrl+휠·누른 뒤) 통과`);
} finally {
  await browser.close();
  server?.close();
}
