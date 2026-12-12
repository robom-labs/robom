// ⑲ 19-F1 동네 고르기 3판 e2e("region-pick" · REVISION_v24 §62-1 · 62-3 합격선).
// ① 폰 390 · PC 1280: 동네 고르기를 열 때 받는 파일 0 → [현재 위치로 찾기] → 확인 카드(뜰 때 새 요청 0 · 작은 동 모양) "서울 구로구(…동) · 현재 위치가 맞나요?"
//    [맞아요] 한 번 = 내 동네 고정(알약 = 구 이름). 동 자료(19-D1 public/geo/dong/*.json)가 있으면 근처 동 칩 폰 3 · PC 4, 없으면 0(동을 지어내지 않음).
// ② 자동완성: 대구 → 구·군 9 · 대구 중구 → "중구 전체"(+ 동) · 구로 → 구로구 먼저 · ㄱㄹ → 구로구 · 한 글자 0 · 남산(동 자료가 있을 때) 여러 시·도.
// ③ 처음 온 사람: 위치 허락이 이미 있으면 조용히 한 번 → 알약 아래 띠 "서울 구로구 …" [맞아요] · 허락 전(prompt)이면 0번.
// ④ 네트워크 좌표 0: 모든 요청의 주소 · 보낸 본문에 기기 좌표(가짜 37.4917, 126.8728 · 줄인 값 포함)가 없다. /geo/ 는 동네 코드 파일만.
//    localStorage 에도 좌표 0(sessionStorage 의 약 100m 점은 이 탭 안에만).
// BROWSER=webkit 로 웹킷. 포트 E2E_REGION_PORT(기본 5181).
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { KMA_FILE, KMA_MID_FILE, stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_REGION_PORT ?? 5181);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const name = browserType.name();

// 기기 좌표(구로구 안 · 구 가운데 37.495, 126.888 과 다른 숫자). 원래 값 · 약 100m(셋째 자리) · 둘째 자리 어느 꼴로도 밖에 나가면 안 된다.
const DEVICE = { latitude: 37.491_734, longitude: 126.872_816 };
const LEAK = /37\.49[12]|37%2E49[12]|126\.87|126%2E87/i;
const GEO_OK = /^\/geo\/(region-shapes-v1\.json|dongs-v1\.json|dong\/\d+\.json)$/;

// 스위치 loc.auto(기본 꺼짐) 켜기: 가짜 로그인(손님) + 가짜 서버 창구가 feature_flags 에 loc.auto 켜짐을 돌려준다(게시판 e2e 와 같은 방법).
// terms = 이 기기에 지금 판 위치 약관 동의 기록을 미리 둔다(lib/loc-terms).
const TERMS_KEY = "robom:loc:terms:v1";
const TERMS_VERSION = "2026-12-v1";
async function newContext(viewport, permission, { auto = false, terms = false } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await stubKmaWeather(context);
  await context.addInitScript(({ device, permission }) => {
    window.__regionAsks = 0;
    const geo = {
      getCurrentPosition(ok) { window.__regionAsks += 1; setTimeout(() => ok?.({ coords: { ...device, accuracy: 30 }, timestamp: Date.now() }), 40); },
      watchPosition() { window.__regionAsks += 1; return 0; },
      clearWatch() {},
    };
    Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
    const query = async (what) => (what?.name === "geolocation" ? { state: permission, onchange: null, addEventListener() {}, removeEventListener() {} } : { state: "prompt" });
    Object.defineProperty(navigator, "permissions", { configurable: true, get: () => ({ query }) });
  }, { device: DEVICE, permission });
  if (auto) {
    await context.addInitScript(() => {
      window.__robomAuthMock = { signedIn: false };
      const ok = (data) => Promise.resolve({ data, error: null });
      window.__robomLiveDb = {
        rpc: () => ok(null),
        query: (table, spec) => ok(table === "feature_flags" && (spec.filters ?? []).some((f) => f.value === "loc.auto") ? [{ key: "loc.auto", enabled: true }] : []),
        insert: () => ok(null),
        listen: () => () => {},
      };
    });
  }
  if (terms) await context.addInitScript(({ key, v }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ v, at: 1 })); }, { key: TERMS_KEY, v: TERMS_VERSION });
  const sent = [];
  context.on("request", (request) => sent.push({ url: request.url(), body: request.postData() ?? "" }));
  return { context, sent };
}

async function ready(page) {
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready", null, { timeout: 15_000 });
}
const openSheet = (page) => page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "region" })));
const geoAsked = (sent) => sent.map((item) => new URL(item.url)).filter((url) => url.pathname.startsWith("/geo/")).map((url) => url.pathname);

function checkNoLeak(sent, at) {
  for (const item of sent) {
    assert.doesNotMatch(item.url, LEAK, `${at}: 주소에 기기 좌표 (${item.url})`);
    assert.doesNotMatch(item.body, LEAK, `${at}: 보낸 본문에 기기 좌표 (${item.url})`);
  }
  for (const path of geoAsked(sent)) assert.match(path, GEO_OK, `${at}: /geo/ 는 동네 코드 파일만 (${path})`);
}

// 동 자료가 이 빌드에 있는지(19-D1 이 들어오기 전이면 없음).
async function hasDongData(page) {
  return page.evaluate(async () => (await fetch("/geo/dong/11530.json", { method: "HEAD" }).catch(() => null))?.ok === true);
}

// ── ① 확인 카드 [맞아요] 한 번 · 근처 칩 폰 3 · PC 4 ── 스위치 꺼짐(기본 = 시·군·구까지 · 동 0) · 켜짐(동 자료가 있으면 동)
for (const [width, height, nearWant, auto] of [[390, 844, 3, false], [1280, 800, 4, false], [390, 844, 3, true], [1280, 800, 4, true]]) {
  const { context, sent } = await newContext({ width, height }, "prompt", { auto });
  const page = await context.newPage();
  const at = `${name} ${width} 스위치 ${auto ? "켜짐" : "꺼짐"}`;
  await page.goto(`${baseUrl}/races/`, { waitUntil: "load" });
  await ready(page);
  const dongs = auto && await hasDongData(page);
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.__regionAsks), 0, `${at}: 열 때 위치 묻지 않음(허락 전)`);
  const before = sent.length;
  await openSheet(page);
  const sheet = page.locator("dialog[open]");
  await sheet.locator(".rg-find").waitFor();
  await page.waitForTimeout(300);
  assert.deepEqual(geoAsked(sent.slice(before)), [], `${at}: 동네 고르기를 열 때 받는 파일 0`);
  const box = await sheet.boundingBox();
  if (width >= 600) assert.ok(box && Math.abs(box.x + box.width / 2 - width / 2) <= 12, `${at}: 가운데 창 ${JSON.stringify(box)}`);
  else assert.ok(box && box.y + box.height >= height - 2, `${at}: 아래 시트 ${JSON.stringify(box)}`);
  await sheet.locator(".rg-find").click();
  await sheet.locator(".rg-card").waitFor({ timeout: 10_000 });
  const atCard = sent.length;
  await page.waitForTimeout(400);
  // 지금 동네가 바뀌어 화면 뒤에서 다시 받는 날씨(가짜로 막아 둔 것)만 빼고 0.
  const weather = (url) => KMA_FILE.test(new URL(url).pathname) || KMA_MID_FILE.test(new URL(url).pathname) || /open-meteo\.com/.test(url);
  assert.deepEqual(sent.slice(atCard).map((item) => item.url).filter((url) => !weather(url)), [], `${at}: 확인 카드가 뜰 때 새 요청 0(작은 동 모양은 받아 둔 경계만)`);
  assert.equal(await sheet.locator(".rg-card .rg-shape").count(), dongs ? 1 : 0, `${at}: 동 모양 ${dongs ? "1" : "0(동 자료 전 · 빈 자리 없음)"}`);
  assert.equal(await page.evaluate(() => window.__regionAsks), 1, `${at}: 위치 한 번`);
  const cardName = (await sheet.locator(".rg-card-name").innerText()).trim();
  if (dongs) assert.match(cardName, /^서울 구로구 \S+동$/, `${at}: 확인 카드 = 구 + 동 (${cardName})`);
  else assert.equal(cardName, "서울 구로구", `${at}: 동 자료 전에는 구까지만`);
  assert.equal((await sheet.locator(".rg-card-q").innerText()).trim(), "현재 위치가 맞나요?");
  const near = sheet.locator(".rg-near .rg-chip:visible");
  assert.equal(await near.count(), dongs ? nearWant : 0, `${at}: 근처 동 칩 ${dongs ? nearWant : 0}`);
  const yes = sheet.locator(".rg-yes");
  const yesBox = await yes.boundingBox();
  assert.ok(yesBox && yesBox.height >= 56 && yesBox.y + yesBox.height <= height, `${at}: [맞아요] 56px · 화면 안`);
  await yes.click();
  await page.waitForFunction(() => !document.querySelector("dialog[open]"));
  assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:v1")), "서울 구로구", `${at}: [맞아요] 한 번에 고정`);
  await page.waitForFunction(() => document.querySelector(".sh-wx .wx-place")?.textContent === "구로구");
  if (dongs) {
    const dong = await page.evaluate(() => JSON.parse(localStorage.getItem("robom:region:dong:v1") || "null"));
    assert.ok(dong && dong.key === "서울 구로구" && /동$/.test(dong.name) && !("lat" in dong) && !("lng" in dong), `${at}: 동은 이름 · id 만 ${JSON.stringify(dong)}`);
    // 근처 칩 하나로 바로 바꾸기
    await openSheet(page);
    await sheet.locator(".rg-near .rg-chip").first().click();
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
  }
  assert.equal(await page.evaluate(() => window.__regionAsks), 1, `${at}: 다시 열어도 묻지 않음`);
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), LEAK, `${at}: localStorage 에 좌표 0`);
  if (!auto) {
    // 꺼짐 = 예전 동작: 동 저장 키 0 · 동 파일 요청 0 · 약관 · 자동 찾기 키 0
    assert.deepEqual(await page.evaluate(() => ["robom:region:dong:v1", "robom:loc:terms:v1"].map((key) => localStorage.getItem(key)).concat(sessionStorage.getItem("robom:loc:auto"))), [null, null, null], `${at}: 동 · 약관 · 자동 키 0`);
    assert.deepEqual(geoAsked(sent).filter((path) => path.startsWith("/geo/dong")), [], `${at}: 동 파일 요청 0`);
  }
  // 지금 위치 · 같은 구 = 여행 칩 없음
  assert.equal(await page.locator('.rg-note[data-kind="away"]').count(), 0, `${at}: 같은 구면 여행 칩 없음`);

  // ── ② 자동완성 ──
  await openSheet(page);
  const input = sheet.locator(".rg-search input");
  await input.waitFor();
  const rows = sheet.locator(".rg-row");
  const settle = () => page.waitForTimeout(250);
  await input.fill("대");
  await settle();
  assert.equal(await rows.count(), 0, `${at}: 한 글자는 찾지 않음`);
  await input.fill("대구");
  await settle();
  const daegu = await rows.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-kind")));
  const moreDaegu = await sheet.locator(".rg-more").count();
  if (moreDaegu) await sheet.locator(".rg-more").click();
  await settle();
  assert.equal(await rows.count(), 9, `${at}: 대구 → 구·군 9`);
  assert.ok(daegu.every((kind) => kind === "gu"), `${at}: 대구 → 구·군 줄만`);
  await input.fill("대구 중구");
  await settle();
  assert.equal(await rows.first().getAttribute("data-kind"), "all", `${at}: 대구 중구 → 맨 위 "중구 전체"`);
  if (dongs) assert.ok(await sheet.locator('.rg-row[data-kind="dong"]').count() >= 5, `${at}: 대구 중구 → 동 목록`);
  else assert.equal(await sheet.locator('.rg-row[data-kind="dong"]').count(), 0, `${at}: 동 줄 0(시·군·구까지)`);
  await input.fill("구로");
  await settle();
  assert.match(await rows.first().innerText(), /구로구/, `${at}: 구로 → 구로구 먼저`);
  await input.fill("ㄱㄹ");
  await settle();
  assert.ok((await rows.allInnerTexts()).some((text) => text.includes("구로구")), `${at}: 첫소리 ㄱㄹ → 구로구`);
  if (dongs) {
    await input.fill("남산");
    await settle();
    const tags = await rows.allInnerTexts();
    assert.ok(tags.length >= 3, `${at}: 남산 → 여러 곳 (${tags.length})`);
  }
  await input.fill("없는동네이름");
  await settle();
  assert.equal(await sheet.locator(".rg-none").count(), 1, `${at}: 없으면 한 줄`);
  await page.keyboard.press("Escape");
  if (!auto) assert.deepEqual(geoAsked(sent).filter((path) => path === "/geo/dongs-v1.json" || path.startsWith("/geo/dong/")), [], `${at}: 찾기에서도 동 목록 요청 0`);
  checkNoLeak(sent, at);
  await context.close();
  console.log(`${at}: 확인 카드 [맞아요] 한 번 · 근처 칩 ${dongs ? nearWant : "0(동 자료 전)"} · 자동완성 · 좌표 0`);
}

// ── ③ 처음 온 사람(스위치 · 위치 약관 동의 기록 · 브라우저 허락) ──
//   꺼짐 + 허락 + 약관 기록 = 0번 · 켜짐 + 허락 + 기록 없음 = 0번 → 띠 [내 위치 쓰기] · 위치 약관(누르면 그때 1번)
//   켜짐 + 허락 + 기록 = 조용히 1번 → 띠 [맞아요] · 켜짐 + 허락 전 = 0번 · 꺼짐 + 허락 전 = 0번
const FIRST = [
  { permission: "granted", auto: false, terms: true, asks: 0 },
  { permission: "granted", auto: true, terms: false, asks: 0 },
  { permission: "granted", auto: true, terms: true, asks: 1 },
  { permission: "prompt", auto: true, terms: true, asks: 0 },
  { permission: "prompt", auto: false, terms: false, asks: 0 },
];
for (const { permission, auto, terms, asks: want } of FIRST) {
  const { context, sent } = await newContext({ width: 390, height: 844 }, permission, { auto, terms });
  const page = await context.newPage();
  const at = `${name} 처음(${permission} · 스위치 ${auto ? "켜짐" : "꺼짐"} · 약관 기록 ${terms ? "있음" : "없음"})`;
  await page.goto(`${baseUrl}/races/`, { waitUntil: "load" });
  await ready(page);
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => window.__regionAsks), want, `${at}: 저절로 위치 요청 ${want}번`);
  if (want === 1) {
    const note = page.locator('.rg-note[data-kind="first"]');
    await note.waitFor();
    assert.match(await note.innerText(), /서울 구로구/, `${at}: 띠 = 지금 동네`);
    assert.equal(await note.locator('a.rg-note-terms[href="/terms/location/"]').count(), 1, `${at}: 띠에 위치 약관 링크`);
    await note.locator(".rg-note-yes").click();
    await page.waitForFunction(() => localStorage.getItem("robom:region:v1") === "서울 구로구");
    assert.equal(await note.count(), 0, `${at}: [맞아요] 뒤 띠 닫힘`);
    // 같은 탭 다른 쪽: 다시 묻지 않음(30분)
    await page.goto(`${baseUrl}/places/`, { waitUntil: "load" });
    await ready(page);
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.__regionAsks), 0, `${at}: 같은 탭 다음 쪽에서 0번`);
  } else if (auto && !terms && permission === "granted") {
    // 약관 기록이 없으면 [내 위치 쓰기]만 · 위치 약관 링크. 누르면 그때 기록하고 한 번 묻는다.
    const note = page.locator('.rg-note[data-kind="terms"]');
    await note.waitFor();
    assert.equal(await note.locator('a.rg-note-terms[href="/terms/location/"]').count(), 1, `${at}: 위치 약관 링크`);
    assert.equal((await note.locator(".rg-note-yes").innerText()).trim(), "내 위치 쓰기");
    await note.locator(".rg-note-yes").click();
    await page.waitForFunction(() => window.__regionAsks === 1);
    assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "null")?.v, TERMS_KEY), TERMS_VERSION, `${at}: 누르면 이 기기에 약관 판 기록`);
    await page.locator('.rg-note[data-kind="first"]').waitFor();
  } else {
    assert.equal(await page.locator(".rg-note").count(), 0, `${at}: 띠 없음`);
    if (!auto) assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:dong:v1") ?? sessionStorage.getItem("robom:loc:auto")), null, `${at}: 동 · 자동 키 0`);
    if (permission === "prompt") assert.equal(await page.locator('.sh-wx[data-mode="none"]').count(), 1, `${at}: 알약 = "동네 설정"(코랄 테두리)`);
  }
  checkNoLeak(sent, at);
  await context.close();
}
console.log(`${name}: 처음 온 사람 — 스위치 꺼짐 0번 · 약관 기록 없음 0번([내 위치 쓰기]) · 켜짐 + 기록 + 허락 = 조용히 1번`);

await browser.close();
await server?.close?.();
console.log(`${name}: 동네 고르기 3판(region-pick) e2e 통과`);
process.exit(0);
