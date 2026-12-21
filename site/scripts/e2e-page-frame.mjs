// v2 틀 공용 훅 e2e(12/11): ① 창·시트 뒤로 = 닫기 ② 위치 한 창구(같은 창에서 두 화면 → 위치 요청 1번).
// ① 폰 390: 오늘 쪽에서 셸 겹창(이어 하기 = ui Modal · 로그인 시트 = ds Sheet · 동네 고르기)을 열고
//    뒤로 → 창만 닫히고 주소·문서 그대로 / ✕·Esc 로 닫기 → 뒤로 → 이전 쪽 / 앞으로 가기에 유령 칸 없음 / 동네 → 찾기 바꿔 열기는 칸 하나.
// ② 위치 허락(가짜 위치 함수가 부름을 센다): 오늘(스위치 loc.auto 기본 꺼짐 → 열 때 0번) → 동네 고르기 3판 › 현재 위치로 찾기
//    → 확인 카드 "서울 마포구 · 현재 위치가 맞나요?" [맞아요] 한 번 → 대회 → 코스 "내 위치 켜기" → 코스 다시 = 1번.
//    거절: 오늘에서 거절 → 코스 "내 위치 켜기" 두 번 = 1번(다시 조르지 않음). 새 창(탭)은 따로 묻는다(sessionStorage).
// BROWSER=webkit 로 웹킷. 포트 E2E_FRAME_PORT(기본 5180).
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_FRAME_PORT ?? 5180);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const MARK = "__robomLayer";

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const name = browserType.name();
const errors = [];

async function newContext(extra = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", ...extra });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await stubKmaWeather(context);
  return context;
}

const openDialogs = (page) => page.evaluate(() => [...document.querySelectorAll("dialog[open]")].length);
const layerDepth = (page) => page.evaluate((mark) => history.state?.[mark]?.depth ?? 0, MARK);
/** 같은 문서인지(새로 읽지 않았는지) 보는 표시. */
const stamp = (page) => page.evaluate(() => { window.__frameStamp = Math.random(); return window.__frameStamp; });
const sameDoc = (page, value) => page.evaluate((v) => window.__frameStamp === v, value);
const settle = (page, ms = 350) => page.waitForTimeout(ms);
async function ready(page) {
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready", null, { timeout: 15_000 });
}
async function goBack(page) {
  await page.goBack({ waitUntil: "commit" }).catch(() => null); // 같은 문서 안 이동이면 기다릴 것이 없음
  await settle(page);
}
async function goForward(page) {
  await page.goForward({ waitUntil: "commit" }).catch(() => null);
  await settle(page);
}

// ── ① 뒤로 = 닫기 ──
{
  const context = await newContext();
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${name} ${error.message}`));
  const races = `${baseUrl}/races/`;
  const today = `${baseUrl}/today/`;
  await page.goto(races, { waitUntil: "load" });
  await page.goto(today, { waitUntil: "load" });
  await ready(page);

  const cases = [
    { label: "휴대폰에서 이어 하기(ui Modal)", open: () => page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "phone" }))) },
    { label: "로그인 시트(ds Sheet)", open: () => page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "login" }))) },
    { label: "동네 고르기", open: () => page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "region" }))) },
  ];
  for (const item of cases) {
    // 뒤로 → 창만 닫힘, 주소·문서 그대로
    const mark = await stamp(page);
    await item.open();
    await page.waitForSelector("dialog[open]", { timeout: 5_000 });
    assert.equal(await layerDepth(page), 1, `${name} ${item.label}: 열면 history 한 칸`);
    await goBack(page);
    assert.equal(await openDialogs(page), 0, `${name} ${item.label}: 뒤로 → 창이 닫혀야 함`);
    assert.equal(page.url(), today, `${name} ${item.label}: 뒤로 → 주소 그대로`);
    assert.ok(await sameDoc(page, mark), `${name} ${item.label}: 뒤로 → 쪽을 새로 읽으면 안 됨`);
    assert.equal(await layerDepth(page), 0);
    // 앞으로 가기에 유령 칸 없음(가도 창이 다시 안 열리고 쪽 그대로)
    await goForward(page);
    assert.equal(await openDialogs(page), 0, `${name} ${item.label}: 앞으로 → 닫힌 창이 다시 열리면 안 됨`);
    assert.equal(await layerDepth(page), 0, `${name} ${item.label}: 앞으로 → 유령 칸에 머무르면 안 됨`);
    assert.equal(page.url(), today);
  }

  // ✕ 로 닫기 → 뒤로 = 이전 쪽
  await cases[0].open();
  await page.waitForSelector("dialog[open]");
  await page.locator("dialog[open] [aria-label='닫기']").first().click();
  await settle(page);
  assert.equal(await openDialogs(page), 0);
  assert.equal(await layerDepth(page), 0, `${name} ✕: 쌓은 칸을 되돌려야 함`);
  await page.goBack({ waitUntil: "load" });
  assert.equal(page.url(), races, `${name} ✕ 닫기 → 뒤로 = 이전 쪽`);
  await page.goForward({ waitUntil: "load" });
  await ready(page);

  // Esc 로 닫기 → 뒤로 = 이전 쪽
  await cases[1].open();
  await page.waitForSelector("dialog[open]");
  await page.keyboard.press("Escape");
  await settle(page);
  assert.equal(await openDialogs(page), 0);
  assert.equal(await layerDepth(page), 0, `${name} Esc: 쌓은 칸을 되돌려야 함`);
  await page.goBack({ waitUntil: "load" });
  assert.equal(page.url(), races, `${name} Esc 닫기 → 뒤로 = 이전 쪽`);
  await page.goForward({ waitUntil: "load" });
  await ready(page);

  // 동네 고르기 → 찾기로 바꿔 열기: 칸은 하나(뒤로 한 번에 찾기 닫힘, 한 번 더 = 이전 쪽). ⑲: "전체" 시트는 "나"로 합쳐 없어졌다.
  await cases[2].open();
  await page.waitForSelector("dialog[open]");
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "search" })));
  await page.waitForSelector("dialog.sh-palette[open]");
  await settle(page);
  assert.equal(await layerDepth(page), 1, `${name} 동네 → 찾기: 칸은 하나`);
  await goBack(page);
  assert.equal(await openDialogs(page), 0, `${name} 찾기: 뒤로 → 닫힘`);
  assert.equal(page.url(), today);
  await page.goBack({ waitUntil: "load" });
  assert.equal(page.url(), races, `${name} 동네 → 찾기 → 뒤로 두 번 = 이전 쪽`);
  await context.close();
  console.log(`${name}: 뒤로 = 닫기 — 셸 겹창 3가지 · ✕ · Esc · 바꿔 열기 · 유령 칸 없음`);
}

// ── ② 위치 한 창구 ──
for (const answer of ["granted", "denied"]) {
  const context = await newContext(answer === "granted" && browserType === chromium ? { geolocation: { latitude: 37.5668, longitude: 126.9012 }, permissions: ["geolocation"] } : {});
  const calls = [];
  await context.exposeBinding("__frameLocCall", ({ page }) => { calls.push(new URL(page.url()).pathname); });
  await context.addInitScript((mode) => {
    const geo = {
      getCurrentPosition(ok, fail) {
        window.__frameLocCall();
        if (mode === "denied") setTimeout(() => fail?.({ code: 1, PERMISSION_DENIED: 1 }), 50);
        else setTimeout(() => ok?.({ coords: { latitude: 37.566_789, longitude: 126.901_234, accuracy: 30 }, timestamp: Date.now() }), 50);
      },
      watchPosition() { window.__frameLocCall(); return 0; },
      clearWatch() {},
    };
    if (navigator.geolocation) Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
  }, answer);
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${name} ${error.message}`));

  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await ready(page);
  await settle(page, 1200);
  // ⑲ 62-1: 조용히 한 번은 스위치 loc.auto 켜짐 + 위치 약관 동의 기록이 있을 때만(e2e-page-region). 여기는 기본(꺼짐) → 허락이 있어도 0번.
  const auto = false;
  assert.equal(calls.length, auto ? 1 : 0, auto ? `${name}: 허락이 이미 있으면 조용히 한 번` : `${name}: 쪽이 열릴 때 묻지 않음`);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "region" })));
  if (!auto) {
    // 동네 고르기 3판(⑲ 62-3): 위치를 모르면 [현재 위치로 찾기] + 찾기 칸 + 시·도 칩(서울 · 경기 · 그 외).
    await page.locator("dialog[open] .rg-find").waitFor();
    assert.deepEqual((await page.locator("dialog[open] .rg-sido button").allInnerTexts()).map((text) => text.trim()), ["서울", "경기", "그 외"], `${name}: 위치를 모르면 시·도 칩`);
    await page.locator("dialog[open] .rg-find").click();
    await page.waitForFunction(() => document.querySelector("dialog[open] .rg-loc")?.getAttribute("data-state") !== "asking", null, { timeout: 10_000 });
    await settle(page, 600);
  }
  assert.equal(calls.length, 1, `${name} ${answer}: 한 번`);
  if (answer === "granted") {
    // 위치 허락 → 확인 카드 "서울 마포구(…동) · 현재 위치가 맞나요?" [맞아요](56px · 폰 화면 안) 한 번 = 고정하고 닫힘.
    await page.locator("dialog[open] .rg-card").waitFor();
    assert.match(await page.locator("dialog[open] .rg-card-name").innerText(), /^서울 마포구/, `${name}: 확인 카드 = 내 구`);
    const yes = page.locator("dialog[open] .rg-yes");
    const hitBox = await yes.boundingBox();
    assert.ok(hitBox && hitBox.height >= 56 && hitBox.y + hitBox.height <= 844, `${name}: 폰에서 [맞아요] 56px · 화면 안`);
    await yes.click();
    await settle(page);
    assert.equal(await openDialogs(page), 0, `${name}: [맞아요] 한 번에 고정하고 닫힘`);
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:v1")), "서울 마포구", `${name}: 내 동네로 고정`);
    // 다시 열어도 위치를 묻지 않고 확인 카드가 먼저(이 탭 30분).
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "region" })));
    await page.locator('dialog[open] .rg-yes[aria-pressed="true"]').waitFor();
    assert.equal(calls.length, 1, `${name}: 다시 열어도 묻지 않음`);
    await page.keyboard.press("Escape");
    await settle(page);
    const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("robom:loc:here") || "null"));
    assert.ok(saved && saved.mode === "found", "이 창에 기억");
    assert.equal(saved.lat, 37.567, "좌표는 소수 셋째 자리로 줄여서");
    assert.equal(saved.lng, 126.901);
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:loc:here")), null, "점은 localStorage 에 두지 않음");
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), /(?<!\d\d:\d\d:)37\.5\d|126\.9\d/, `${name}: localStorage 에 좌표 0`);
  }

  await page.goto(`${baseUrl}/races/`, { waitUntil: "load" });
  await settle(page, 800);
  for (let round = 0; round < 2; round += 1) {
    await page.goto(`${baseUrl}/places/`, { waitUntil: "load" }); { const mapBtn = page.locator(".pl3-map-btn").filter({ visible: true }); if (await mapBtn.count()) await mapBtn.click(); } // 시안 2판 RaceC: 폰은 목록 먼저 → [지도]
    const button = page.locator("button.pl-locate, button:has-text('내 위치 켜기')").first();
    await button.waitFor({ state: "visible", timeout: 15_000 });
    await button.click();
    await settle(page, 800);
  }
  assert.equal(calls.length, 1, `${name} ${answer}: 같은 창에서 오늘 → 대회 → 코스 → 코스 = 위치 요청 1번 (부른 곳 ${calls.join(", ")})`);

  // 새 창(탭)은 이 창의 기억을 같이 쓰지 않는다(sessionStorage) — 거기서 누르면 따로 묻는다.
  const other = await context.newPage();
  await other.goto(`${baseUrl}/places/`, { waitUntil: "load" }); { const mapBtn = other.locator(".pl3-map-btn").filter({ visible: true }); if (await mapBtn.count()) await mapBtn.click(); } // 시안 2판 RaceC: 폰은 목록 먼저 → [지도]
  const otherButton = other.locator("button.pl-locate, button:has-text('내 위치 켜기')").first();
  await otherButton.waitFor({ state: "visible", timeout: 15_000 });
  assert.equal(calls.length, 1, "새 창도 열 때는 묻지 않음");
  if (answer === "granted") {
    await otherButton.click();
    await settle(other, 800);
    assert.equal(calls.length, 2, `${name}: 새 창에서 누르면 그 창에서 한 번`);
  }
  await context.close();
  console.log(`${name} ${answer}: 같은 창 두 화면 → 위치 요청 1번`);
}

// ── ⓘ 위치 약관(동네 고르기 창 맨 아래 줄): 열린 채로도 [현재 위치로 찾기]를 덮지 않고, 누르면 그 버튼이 눌린다.
//    닫기 = ⓘ 다시 · 바깥 누르기 · Esc(창은 그대로). 폰 390 · 태블릿 820 · PC 1440.
for (const [width, height] of [[390, 844], [820, 1180], [1440, 900]]) {
  const context = await newContext({ viewport: { width, height } });
  await context.addInitScript(() => {
    window.__infoAsks = 0;
    const geo = { getCurrentPosition() { window.__infoAsks += 1; }, watchPosition() { return 0; }, clearWatch() {} };
    Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${name} ${error.message}`));
  await page.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await ready(page);
  const at = `${name} ${width}: ⓘ`;
  const openSheet = async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("robom:overlay", { detail: "region" })));
    await page.locator("dialog[open] .rg-find").waitFor();
  };
  await openSheet();
  const note = page.locator("dialog[open] .rg-info-pop");
  const info = page.locator("dialog[open] .rg-info-btn");
  await info.click();
  await note.waitFor();
  const [noteBox, findBox] = [await note.boundingBox(), await page.locator("dialog[open] .rg-find").boundingBox()];
  const covered = noteBox && findBox && noteBox.x < findBox.x + findBox.width && findBox.x < noteBox.x + noteBox.width && noteBox.y < findBox.y + findBox.height && findBox.y < noteBox.y + noteBox.height;
  assert.equal(covered, false, `${at} 안내가 [현재 위치로 찾기]를 덮지 않음(${JSON.stringify([noteBox, findBox])})`);
  // Esc = 안내만 닫힘, 창은 그대로.
  await page.keyboard.press("Escape");
  assert.equal(await note.count(), 0, `${at} Esc 로 닫힘`);
  assert.equal(await page.locator("dialog[open] .rg-find").count(), 1, `${at} Esc 에 창은 그대로`);
  // 바깥(창 안 다른 곳 — 창 제목) 누르기 = 닫힘. (탭 줄 모서리(2,2)는 둥근 모서리 밖이라 브라우저가 부모를 누른다 — 진짜 칸을 누른다.)
  await info.click();
  await note.waitFor();
  await page.locator("dialog[open] .ui-modal-head h2").click();
  assert.equal(await note.count(), 0, `${at} 바깥 누르면 닫힘`);
  // 안내를 연 채로 [현재 위치로 찾기] → 버튼이 눌리고(위치 한 번 묻기) 안내는 닫힘.
  await info.click();
  await note.waitFor();
  await page.locator("dialog[open] .rg-find").click();
  await page.waitForFunction(() => window.__infoAsks === 1, null, { timeout: 5_000 });
  assert.equal(await note.count(), 0, `${at} 찾기를 누르면 안내는 닫힘`);
  await context.close();
}
console.log(`${name}: ⓘ 안내 390 · 820 · 1440 — 찾기 버튼 안 덮음 · Esc · 바깥 · 연 채로 찾기 누름`);

await browser.close();
await server?.close?.();
// 쪽 오류는 이 시험의 판정이 아니다(지도·날씨 바깥 자료 등) — 틀 훅에서 난 것인지 보려고 찍기만 한다.
if (errors.length) console.log(`(참고) 쪽 오류 ${errors.length}개: ${[...new Set(errors)].slice(0, 5).join(" | ")}`);
console.log(`${name}: 틀 공용 훅 e2e 통과`);
process.exit(0);
