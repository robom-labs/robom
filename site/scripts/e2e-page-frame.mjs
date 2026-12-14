// v2 틀 공용 훅 e2e(12/11): ① 창·시트 뒤로 = 닫기 ② 위치 한 창구(같은 창에서 두 화면 → 위치 요청 1번).
// ① 폰 390: 오늘 쪽에서 셸 겹창(이어 하기 = ui Modal · 로그인 시트 = ds Sheet · 동네 고르기)을 열고
//    뒤로 → 창만 닫히고 주소·문서 그대로 / ✕·Esc 로 닫기 → 뒤로 → 이전 쪽 / 앞으로 가기에 유령 칸 없음 / 동네 → 찾기 바꿔 열기는 칸 하나.
// ② 위치 허락(가짜 위치 함수가 부름을 센다): 오늘(스위치 loc.auto 기본 꺼짐 → 열 때 0번) → 동네 고르기 3판 › 현재 위치로 찾기
//    → 확인 카드 "서울 마포구 · 현재 위치가 맞나요?" [맞아요] 한 번 → 대회 → 코스 "내 위치 켜기" → 코스 다시 = 1번.
//    거절: 오늘에서 거절 → 코스 "내 위치 켜기" 두 번 = 1번(다시 조르지 않음). 새 창(탭)은 따로 묻는다(sessionStorage).
// ③ 폰 하단바 가림 0(맨 아래까지 내려도 글·버튼이 바·가운데 ＋ 아래에 숨지 않음) · 앱 안(UA RobomApp/)이면 아래 5칸 숨김 + 윗줄 ▦.
// ⑥ 손가락 PC(1440 · pointer coarse): 메뉴 줄 44 · 넘침 0 · 겹침 0(높이 900·1000·1200) · [더보기] 키보드 · 글자 맞춤 1440×900 coarse.
// BROWSER=webkit 로 웹킷. 포트 E2E_FRAME_PORT(기본 5180).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
    await page.goto(`${baseUrl}/places/`, { waitUntil: "load" });
    const button = page.locator("button.pl-locate, button:has-text('내 위치 켜기')").first();
    await button.waitFor({ state: "visible", timeout: 15_000 });
    await button.click();
    await settle(page, 800);
  }
  assert.equal(calls.length, 1, `${name} ${answer}: 같은 창에서 오늘 → 대회 → 코스 → 코스 = 위치 요청 1번 (부른 곳 ${calls.join(", ")})`);

  // 새 창(탭)은 이 창의 기억을 같이 쓰지 않는다(sessionStorage) — 거기서 누르면 따로 묻는다.
  const other = await context.newPage();
  await other.goto(`${baseUrl}/places/`, { waitUntil: "load" });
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

// ── ③ 폰 하단바(A안: 가운데 ＋기록 동그라미 포함)에 가린 글·버튼 0 · 앱 안(UA RobomApp/)이면 아래 5칸 숨김 + 윗줄 프로필 → "나" ──
{
  const context = await newContext();
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${name} ${error.message}`));
  for (const path of ["/today/", "/races/", "/places/", "/train/run/", "/train/gym/", "/meet/feed/", "/meet/", "/tools/", "/log/", "/settings/", "/help/", "/terms/"]) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
    await ready(page);
    await settle(page, 500);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await settle(page, 400);
    const hidden = await page.evaluate(() => {
      const bar = document.querySelector(".sh-tabs");
      if (!bar || getComputedStyle(bar).display === "none") return ["아래 5칸 없음"];
      // 바 위로 솟은 가운데 동그라미까지 하단바 영역으로 본다.
      const top = Math.min(...[bar, ...bar.querySelectorAll(".sh-tab-ic")].map((node) => node.getBoundingClientRect().top));
      const out = [];
      const nodes = document.querySelectorAll("main a, main button, main input, main select, main [role=button], main h1, main h2, main h3, main p, main li, main label, main small, main b, main span, .sh-foot a, .sh-foot span");
      for (const node of nodes) {
        if (node.closest(".sh-tabs, dialog, [popover], [aria-hidden=true], .sr-only")) continue;
        const style = getComputedStyle(node);
        if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) continue;
        const own = [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim()) || /^(A|BUTTON|INPUT|SELECT)$/.test(node.tagName);
        if (!own) continue;
        const rect = node.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2 || rect.bottom <= 0) continue;
        if (rect.bottom > top + 1) out.push(`${node.tagName.toLowerCase()}.${node.className || ""} "${(node.textContent || node.getAttribute("aria-label") || "").trim().slice(0, 20)}" ${Math.round(rect.bottom)}>${Math.round(top)}`);
      }
      return out.slice(0, 5);
    });
    assert.deepEqual(hidden, [], `${name} ${path}: 맨 아래까지 내려도 하단바에 가린 글·버튼 없음`);
  }
  await context.close();
  // 앱 안: 아래 5칸은 앱이 그린다 → 사이트 .sh-tabs 숨김, 윗줄 프로필 → "나"로 나머지.
  const app = await newContext({ userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 RobomApp/1.0" });
  const appPage = await app.newPage();
  await appPage.goto(`${baseUrl}/today/`, { waitUntil: "load" });
  await ready(appPage);
  assert.equal(await appPage.evaluate(() => document.documentElement.hasAttribute("data-robom-app")), true, "앱 표시(html[data-robom-app])");
  assert.equal(await appPage.locator(".sh-tabs").isVisible(), false, "앱 안: 아래 5칸 숨김");
  // ⑲ 62-2: 옛 윗줄 ▦(전체)는 프로필 → "나"(MeHub)로 합쳤다 — 앱 안에서도 윗줄 프로필 하나로 나머지 메뉴에 간다.
  assert.equal(await appPage.locator(".sh-top .sh-me").isVisible(), true, "앱 안: 윗줄 프로필");
  assert.equal(await appPage.locator(".sh-top .sh-tab-more").count(), 0, "앱 안: 윗줄 ▦ 없음(프로필과 두 번 그리지 않음)");
  await appPage.goto(`${baseUrl}/me/`, { waitUntil: "load" });
  await ready(appPage);
  assert.equal(await appPage.locator(".me-hub-menu a").count(), 8, "앱 안: \"나\" 전체 메뉴 8칸");
  assert.equal(await appPage.locator('.me-hub [data-overlay="phone"]').isVisible(), false, "앱 안: \"나\"의 앱 받기 숨김");
  await app.close();
  console.log(`${name}: 하단바 가림 0 · 앱 안 아래 5칸 숨김 · 프로필 → 나`);
}

// ── ④ ⑱-15 틀 배치: 폰 320·360·390·430 = 아래 5칸 · 태블릿 세로 768·800·820 · 가로 1024·1180·1280 = 76px 아이콘 줄 · PC 1440 = 13줄.
//    메뉴 글자 13px 이상 · 칸 안 가운데(1px) · 윗줄 칸끼리 겹침 0 · 가로 넘침 0 — 아이패드·갤럭시 탭 세로·가로 모두.
{
  const SIZES = [[320, 640], [360, 800], [390, 844], [430, 932], [768, 1024], [800, 1280], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900]];
  const context = await newContext();
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${name} ${error.message}`));
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto(`${baseUrl}/races/`, { waitUntil: "load" });
    await ready(page);
    await settle(page, 400);
    const kind = width < 768 ? "tabs" : width < 1440 ? "rail" : "side";
    const look = await page.evaluate(() => {
      const shown = (node) => { const box = node.getBoundingClientRect(); const style = getComputedStyle(node); return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none"; };
      const side = document.querySelector(".sh-side");
      const tabs = document.querySelector(".sh-tabs");
      const items = [...document.querySelectorAll(".sh-side .sh-it, .sh-tabs a")].filter(shown);
      const labels = items.flatMap((item) => [...item.querySelectorAll(".sh-lb, .sh-lb-s, .sh-tab-lb")].filter(shown).map((label) => ({ item, label })));
      const small = labels.map(({ label }) => parseFloat(getComputedStyle(label).fontSize)).filter((size) => size < 13);
      // 아이콘 줄·아래 5칸은 이름이 칸 가운데(가로), 오차 1px.
      const offCenter = labels.filter(({ item }) => item.closest(".sh-tabs") || getComputedStyle(item).flexDirection === "column").map(({ item, label }) => {
        const a = item.getBoundingClientRect(); const b = label.getBoundingClientRect();
        return Math.abs((a.left + a.width / 2) - (b.left + b.width / 2));
      }).filter((gap) => gap > 1);
      const clipped = labels.filter(({ item, label }) => { const a = item.getBoundingClientRect(); const b = label.getBoundingClientRect(); return b.left < a.left - 1 || b.right > a.right + 1; }).map(({ label }) => label.textContent);
      const top = [...document.querySelectorAll(".sh-top > *, .sh-top-r > *")].filter((node) => shown(node) && node.parentElement.matches(".sh-top, .sh-top-r") && !node.matches(".sh-top-r"));
      const boxes = top.map((node) => node.getBoundingClientRect());
      const overlaps = [];
      for (let i = 0; i < boxes.length; i += 1) for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i]; const b = boxes[j];
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlaps.push(`${top[i].className} × ${top[j].className}`);
      }
      return {
        side: side && shown(side) ? Math.round(side.getBoundingClientRect().width) : 0,
        tabs: Boolean(tabs && shown(tabs)),
        small, offCenter, clipped, overlaps,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    const at = `${name} ${width}×${height}`;
    assert.equal(look.side, kind === "rail" ? 76 : kind === "side" ? 248 : 0, `${at}: 왼쪽 메뉴 폭(${kind})`);
    assert.equal(look.tabs, kind === "tabs", `${at}: 아래 5칸은 폰에서만`);
    assert.deepEqual(look.small, [], `${at}: 메뉴 글자 13px 이상`);
    assert.deepEqual(look.offCenter, [], `${at}: 메뉴 이름 칸 가운데(1px)`);
    assert.deepEqual(look.clipped, [], `${at}: 메뉴 이름 잘림 0`);
    assert.deepEqual(look.overlaps, [], `${at}: 윗줄 겹침 0`);
    assert.ok(look.overflow <= 0, `${at}: 가로 넘침 ${look.overflow}px`);
  }
  await context.close();
  console.log(`${name}: ⑱-15 틀 배치 11개 크기(폰 4 · 태블릿 세로 3 · 가로 3 · PC 1) — 메뉴 폭 · 13px · 가운데 · 겹침 0`);
}

// ── ⑤ 배치 틀 Panes(⑱-15): 실제 .sh-page 안에 .ly 를 넣어 잰다(쓰는 화면이 생기면 그 화면 e2e 가 더 잰다).
//    폰 390 · 태블릿 세로 768 · 820 = 위아래 + 서랍 아래 시트 / 태블릿 가로 1024 · 1180 · 1280 = 60 : 40 + 곁칸 서랍
//    / PC 1440(기본) = 메뉴 13줄 + 본문 1,120(.sh-page 안쪽 전체) + 곁칸 서랍 / PC 1440(플랜 옵션) = 아이콘 줄 + 본문 1,040 이상 + 곁칸
//    / PC 1680 · 1920 = 3단(본문 1,072 이상, 곁칸은 본문 바깥) · 톡 창은 곁칸과 겹침 0 · 가로 넘침 0.
{
  const SIZES = [[390, 844], [768, 1024], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900], [1440, 900, "rail1440"], [1680, 1050], [1920, 1080]];
  const context = await newContext();
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${name} ${error.message}`));
  for (const [width, height, option] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto(`${baseUrl}/tools/`, { waitUntil: "load" });
    await ready(page);
    const m = await page.evaluate((rail) => {
      const main = document.querySelector("main.sh-page");
      const block = (h) => `<div style="height:${h}px;background:var(--c-surface)"></div>`;
      main.innerHTML = `<div class="ly ly--detail ly--tray ly--aside${rail ? " ly--rail1440" : ""}"><div class="ly-main">${block(420)}</div><div class="ly-detail">${block(300)}</div><section class="ly-tray"><h2 class="ly-tray-h"><span class="ly-tray-t">서랍</span></h2><div class="ly-tray-body">${block(120)}</div></section><aside class="ly-aside"><div class="ly-aside-body">${block(500)}</div></aside></div>`;
      // 톡 창 줄(components/talk/TalkDock 과 같은 자리 잡기: 아래 고정 · 오른쪽 = --frame-right + 여백).
      const dock = document.createElement("div");
      dock.className = "tk-dock-probe";
      dock.setAttribute("style", "position:fixed;bottom:0;left:var(--rail-w);right:calc(var(--frame-right, 0px) + 8px);display:flex;justify-content:flex-end;pointer-events:none");
      dock.innerHTML = '<div style="width:320px;height:420px"></div>';
      document.body.append(dock);
      const box = (node) => { const r = node.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; };
      const q = (sel) => document.querySelector(sel);
      const aside = q(".ly-aside");
      const shown = (node) => getComputedStyle(node).visibility !== "hidden" && getComputedStyle(node).display !== "none";
      return { main: box(q(".ly-main")), detail: box(q(".ly-detail")), tray: box(q(".ly-tray")), aside: box(aside), win: box(dock.firstElementChild), asideVis: shown(aside), trayPos: getComputedStyle(q(".ly-tray")).position, side: shown(q(".sh-side")) ? Math.round(q(".sh-side").getBoundingClientRect().width) : 0, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }, option === "rail1440");
    const at = `${name} ${width}×${height}${option ? ` ${option}` : ""}`;
    const body = Math.round(Math.max(m.main.r, m.detail.r) - m.main.l);
    assert.ok(m.overflow <= 0, `${at}: 가로 넘침 ${m.overflow}px`);
    const three = width >= 1680 || option === "rail1440";
    if (three) {
      assert.equal(m.asideVis, true, `${at}: 3단 곁칸 늘 보임`);
      assert.ok(m.aside.l >= m.main.r + 16 && m.aside.r <= width, `${at}: 곁칸은 본문 바깥 오른쪽(${JSON.stringify([m.main, m.aside])})`);
      assert.ok(m.detail.t >= m.main.b && m.tray.t >= m.detail.b, `${at}: 본문 안은 주인공 → 자세히 → 서랍`);
      assert.ok(m.main.w <= 1080 + 1, `${at}: 본문 1,080 까지(${Math.round(m.main.w)})`);
      assert.ok(m.main.w >= (option ? 1040 : 1072), `${at}: 본문 ${option ? "1,040" : "1,072"} 이상(${Math.round(m.main.w)})`);
      assert.equal(m.side, option ? 76 : 248, `${at}: 왼쪽 메뉴 ${option ? "아이콘 줄" : "13줄"}`);
      const hit = m.win.l < m.aside.r && m.aside.l < m.win.r && m.win.t < m.aside.b && m.aside.t < m.win.b;
      assert.equal(hit, false, `${at}: 톡 창 · 곁칸 겹침 0(${JSON.stringify([m.win, m.aside])})`);
    } else if (width >= 1024) {
      const ratio = m.main.w / (m.main.w + m.detail.w);
      assert.ok(Math.abs(ratio - 0.6) < 0.02 && m.detail.l > m.main.r, `${at}: 60 : 40 나란히(${ratio.toFixed(3)})`);
      assert.equal(m.asideVis, false, `${at}: 곁칸은 단추로 여는 오른쪽 서랍`);
      assert.equal(m.trayPos, "static", `${at}: 서랍은 왼쪽 칸 안`);
      if (width >= 1440) { assert.ok(Math.abs(body - 1120) <= 1, `${at}: 본문 1,120(${body})`); assert.equal(m.side, 248, `${at}: 메뉴 13줄`); }
    } else {
      assert.ok(m.detail.t >= m.main.b, `${at}: 위아래`);
      assert.equal(m.trayPos, "fixed", `${at}: 서랍 = 아래 시트`);
      assert.ok(Math.abs(m.tray.b - height) <= 1, `${at}: 시트는 화면 아래에 붙음`);
      assert.equal(m.asideVis, false, `${at}: 곁칸은 단추로 여는 아래 시트`);
    }
  }
  await context.close();
  console.log(`${name}: ⑱-15 배치 틀 10개 — 세로·폰 아래 시트 · 가로 60 : 40 · 1440 본문 1,120 + 서랍 · 1440 플랜 옵션 본문 1,040+ · 1680/1920 3단 본문 1,072+ · 톡 창 겹침 0`);
}

// ── ⑥ 손가락 PC(1440 · hasTouch 로 pointer coarse 흉내, isMobile 아님) ──
// 마우스 촘촘 간격(38)은 pointer: fine 에서만 → 손가락 화면은 줄 44 를 지키고 넘치는 아래 줄을 [더보기]로 접는다.
// 높이 900: 접힘 + 키보드로 펼치기·접기 · 지금 쪽(러닝 사전)이 접힌 줄이면 처음부터 펼침. 1000·1200: 13줄 그대로. 모두 넘침 0 · 겹침 0.
// 글자 맞춤(fitcheck) 1440×900 coarse 도 여기서 잰다 — #174(크기 목록 파일)가 합쳐지면 그 목록으로 옮긴다(REQUESTS).
{
  const fitSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
  const sideState = (page) => page.evaluate(() => {
    const side = document.querySelector(".sh-side");
    const scroll = side.querySelector(".sh-scroll");
    const fold = side.querySelector(".sh-fold");
    const items = [...scroll.querySelectorAll(".sh-it:not(.sh-rail):not(.sh-fold)")].filter((el) => el.getBoundingClientRect().height > 0);
    const shown = fold && !fold.hidden ? [...items, fold] : items;
    const last = shown.at(-1).getBoundingClientRect();
    const who = side.querySelector(".sh-who").getBoundingClientRect();
    return {
      coarse: matchMedia("(pointer: coarse)").matches,
      lines: items.map((el) => el.getAttribute("href")),
      minH: Math.min(...shown.map((el) => el.getBoundingClientRect().height)),
      over: scroll.scrollHeight - scroll.clientHeight,
      open: side.hasAttribute("data-open"),
      gap: who.top - last.bottom,
      fold: fold && !fold.hidden ? { expanded: fold.getAttribute("aria-expanded"), name: fold.getAttribute("aria-label"), controls: fold.getAttribute("aria-controls"), text: fold.textContent.trim() } : null,
    };
  });
  const context = await newContext({ viewport: { width: 1440, height: 900 }, hasTouch: true });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${name} ${error.message}`));
  for (const height of [900, 1000, 1200]) {
    await page.setViewportSize({ width: 1440, height });
    await page.goto(`${baseUrl}/races/`, { waitUntil: "load" });
    await ready(page);
    if (height === 900) await page.locator(".sh-side .sh-fold:not([hidden])").waitFor();
    else await settle(page, 500);
    const state = await sideState(page);
    assert.equal(state.coarse, true, `${name} ${height}: pointer coarse 흉내`);
    assert.ok(state.minH >= 44, `${name} ${height}: 손가락 화면 메뉴 줄 44 이상(${state.minH})`);
    assert.ok(state.over <= 0, `${name} ${height}: 메뉴 넘침 0(${state.over})`);
    assert.ok(state.gap >= 0, `${name} ${height}: 마지막 줄과 나 칸 겹침 0(${state.gap})`);
    if (height === 900) {
      assert.ok(state.fold && state.lines.length < 13, `${name} 900: 아래 줄을 [더보기]로 접음`);
      assert.equal(state.fold.expanded, "false", `${name} 900: 접힌 채 시작(지금 쪽 대회는 접히지 않음)`);
      assert.equal(state.fold.controls, "sh-scroll", `${name} 900: 더보기가 가리키는 메뉴`);
      assert.match(state.fold.name, /^메뉴 \d+줄 더보기$/, `${name} 900: 더보기 접근성 이름`);
      assert.equal(state.lines.length + Number(state.fold.name.match(/\d+/)[0]), 13, `${name} 900: 보이는 줄 + 접힌 줄 = 13`);
      // 키보드로 펼치기 → 13줄 다(메뉴 전체 스크롤, 나 칸은 목록 뒤) → 다시 접기.
      await page.locator(".sh-side .sh-fold").focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.querySelector(".sh-side .sh-fold")?.getAttribute("aria-expanded") === "true");
      const opened = await sideState(page);
      assert.equal(opened.lines.length, 13, `${name} 900: 펼치면 13줄`);
      assert.equal(opened.open, true, `${name} 900: 펼치면 메뉴 전체 스크롤`);
      assert.equal(opened.fold.name, "메뉴 접기", `${name} 900: 펼친 뒤 이름 = 메뉴 접기`);
      assert.ok(opened.gap >= 0 && opened.minH >= 44, `${name} 900: 펼쳐도 겹침 0 · 줄 44`);
      await page.keyboard.press(" ");
      await page.waitForFunction(() => document.querySelector(".sh-side .sh-fold")?.getAttribute("aria-expanded") === "false");
      assert.deepEqual((await sideState(page)).lines, state.lines, `${name} 900: 다시 접기`);
    } else {
      assert.equal(state.fold, null, `${name} ${height}: 넉넉하면 더보기 없음`);
      assert.equal(state.lines.length, 13, `${name} ${height}: 13줄 그대로`);
    }
  }
  // 지금 쪽(러닝 사전)이 접힌 줄이면 처음부터 펼침.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/dict/`, { waitUntil: "load" });
  await ready(page);
  await page.waitForFunction(() => document.querySelector(".sh-side .sh-fold")?.getAttribute("aria-expanded") === "true");
  const dict = await sideState(page);
  assert.equal(dict.lines.length, 13, `${name} 900 /dict/: 지금 쪽이 접힌 줄이라 처음부터 펼침`);
  assert.ok(dict.gap >= 0 && dict.minH >= 44, `${name} 900 /dict/: 겹침 0 · 줄 44`);
  assert.equal(await page.locator('.sh-side a[href="/dict/"][aria-current="page"]').isVisible(), true, `${name} 900 /dict/: 러닝 사전 칸 보임`);
  // 글자 맞춤 1440×900 coarse: e2e-fitcheck 와 같게 쪽이 길면 창을 쪽 높이까지 늘린 뒤 문서 전체를 잰다.
  for (const path of ["/dict/aerobic/", "/dict/", "/tools/", "/races/", "/today/"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
    await ready(page);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await settle(page, 400);
    const full = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16_000));
    if (full > 900) { await page.setViewportSize({ width: 1440, height: full }); await settle(page, 400); }
    const issues = await page.evaluate((src) => { if (!window.__fitcheck) (0, eval)(src); return window.__fitcheck(); }, fitSource);
    assert.deepEqual(issues.slice(0, 5), [], `${name} ${path} 1440×900 coarse: 글자 맞춤 문제 0`);
  }
  await context.close();
  console.log(`${name}: 손가락 PC 메뉴 줄 44 · 넘침 0 · 겹침 0 · 더보기 · 글자 맞춤 1440×900 coarse`);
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
