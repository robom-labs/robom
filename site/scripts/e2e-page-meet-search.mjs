// ⑳ 20-M1 정모 지도 2판 — 찾기(REVISION_v24 §63-1 다 · 62-15 ⑩ · 합격선). 폰 390 · PC 1440, 가짜 로그인 + 가짜 서버(이 파일 안).
// - 지도를 옮기면 1초 안에 [이 지역에서 다시 찾기] → 누르면 그 칸이 걸친 시·군·구 이름만 서버로 · 반경 칩 "지도 안" · 목록 수 = 지도 안 핀 수(묶음 합).
// - 지도 안 0개 → "이 지도 안엔 없어요" + [가장 가까운 정모 N km] + [정모 열기] · 가장 가까운 정모를 누르면 그 핀으로.
// - ◎ 한 번 = 현재 위치 둘레(파란 점 · "내 위치 둘레 정모") · 위치 좌표는 서버로 안 감.
// - 손님 = 시·군·구 개수 동그라미만(0개 동네 안 그림 · 정모 핀 · 제목 · 시각 0) + [가입하고 보기].
// - 서버 부름 · 요청 주소에 위도 · 경도 · 지도 범위 0 · 접근성(axe) · 콘솔 오류 0.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

// ── 가짜 로그인 + 가짜 서버 창구(lib/live LiveDb 모양): 마포 둘레 정모 40개(같은 자리 3개 포함). e2e-page-meet-map · meet-search 같은 모양(공용 파일을 두면 e2e 전체가 돌아서 쪽마다 둠). ──
const ME = "00000000-0000-4000-8000-00000000a11c"; // 가짜 로그인 기본 id(lib/auth/mock-backend)
const COORD = /\b\d{2,3}\.\d{3,}\b/;
const AXE = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

/** 브라우저 안에서 도는 가짜 서버 창구. 바깥 변수를 쓰지 않는다(직렬화돼서 들어감). */
function installMeetMapFake({ me, count }) {
  const H = 3_600_000;
  const kst = new Date(Date.now() + 9 * H);
  // KST 로 오늘 + diff 날 h:m (이미 지난 오늘 정모가 없게 내일부터)
  const at = (diff, h, m) => new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + diff, h - 9, m)).toISOString();
  const rows = Array.from({ length: count }, (_, i) => {
    const same = i < 3;
    return {
      id: `p-${i + 1}`, host_id: "00000000-0000-4000-8000-0000000000b1", room_id: null, meet_place_id: null, region_code: "서울 마포구",
      title: `마포 정모 ${i + 1}호`, description: "", starts_at: at(1 + (i % 7), 5 + (i % 16), i % 2 ? 30 : 0),
      distance_m: null, pace_label: null, beginner_welcome: i % 3 === 0, capacity: null, going_count: null, status: "recruiting", masked: false, attendance_checked_at: null,
      pin_lat: same ? 37.5566 : 37.5566 + Math.sin(i * 1.7) * 0.014, pin_lon: same ? 126.9045 : 126.9045 + Math.cos(i * 2.3) * 0.02,
      pin_label: `마포 ${i + 1}번 자리`, pin_hint: null, pace_groups: ["6:00"], distance_m2: 5000, capacity2: 12, min_members2: 3, going_count2: 3,
      place_name: null, place_category: null, place_lat: null, place_lon: null, my_status: null,
    };
  });
  const ok = (data) => ({ data, error: null });
  const rpcs = {
    get_meet_eligibility: () => ok({ meet_age_ok: true, birth_year_set: true, needs_birthday_check: false, sanctioned: false, sanction_until: null, meetup_join_banned_until: null, temp: 36.8, level: 1, runs: 0, account_days: 20, is_premium: false, crew_conditions_on: false, meet_min_temp_on: false, limits: { crew_rooms_owned: { used: 0, limit: 1 }, chat_rooms: { used: 0, limit: 3 } }, can_create_room: true, room_blockers: [], can_open_meetup: true, meetup_blockers: [] }),
    get_my_temp_history: () => ok([]),
    list_room_groups: () => ok([]),
    get_running_temps: (args) => ok((args.p_users ?? []).map((user_id) => ({ user_id, temp: 36.8 }))),
    // 0개 동네(은평구)는 서버가 줄을 안 주지만, 줘도 그리지 않는지 본다.
    meetup_counts_in: () => ok([{ region_code: "서울 마포구", meetups: count, few: false }, { region_code: "서울 서대문구", meetups: null, few: true }, { region_code: "서울 은평구", meetups: 0, few: false }]),
    list_meetups_in: () => ok(rows),
  };
  const tables = { profiles: [{ user_id: me, nickname: "새벽러너" }], feature_flags: [] };
  const calls = [];
  window.__liveCalls = calls;
  window.__robomLiveDb = {
    async rpc(fn, args = {}) { calls.push({ rpc: fn, args }); return (rpcs[fn] ?? (() => ok(null)))(args); },
    async query(table, spec) { calls.push({ from: table, filters: spec.filters ?? [] }); return ok((tables[table] ?? []).map((row) => ({ ...row }))); },
    async insert(table, row) { calls.push({ insert: table, row }); return ok(null); },
    listen(name, spec, onRow, onStatus) { onStatus?.("SUBSCRIBED"); return () => {}; },
  };
}

/** 지도 안 핀 그림 읽기(그린 지도): 상자 · 글 · 묶음 수 · 고름. */
function readPins(page) {
  return page.evaluate(() => [...document.querySelectorAll(".mf-mapbox .mm-map .mm-at")].map((at) => {
    const pin = at.querySelector(".mm-pin");
    const r = pin.getBoundingClientRect();
    const kind = at.dataset.kind;
    const more = Number(pin.querySelector("em")?.textContent.replace(/\D/g, "") || 0);
    return {
      kind, id: pin.dataset.mid ?? null, on: pin.dataset.on === "true", text: pin.textContent.trim(),
      box: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
      anchor: { x: parseFloat(at.style.left), y: parseFloat(at.style.top) },
      count: kind === "group" ? Number(pin.textContent.trim()) : kind === "meet" ? 1 + more : 0,
    };
  }));
}

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_MEET_SEARCH_PORT ?? 4242);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const SHEET = 'dialog[open]:has-text("로그인하고 저장해요")';

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

/** signedIn = 가짜 로그인 · geo = 이 기기 위치(가짜 · 망원동 둘레). */
async function withPage(width, height, { signedIn = true, geo = false } = {}, run) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(ctx);
  await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, signedIn ? { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } } : { signedIn: false });
  await ctx.addInitScript(installMeetMapFake, { me: ME, count: 40 });
  if (geo) {
    await ctx.addInitScript(() => {
      const fake = {
        getCurrentPosition(ok) { setTimeout(() => ok({ coords: { latitude: 37.556_789, longitude: 126.904_321, accuracy: 30 }, timestamp: Date.now() }), 30); },
        watchPosition() { return 0; },
        clearWatch() {},
      };
      Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => fake });
      if (navigator.permissions) navigator.permissions.query = async () => ({ state: "granted", onchange: null, addEventListener() {}, removeEventListener() {} });
    });
  }
  const page = await ctx.newPage();
  const errors = [];
  const urls = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  // 날씨 칩(open-meteo · 시·군·구 가운데 점)은 정모 화면이 아님 — 그 밖의 모든 요청을 본다.
  page.on("request", (request) => { if (!/open-meteo\.com/.test(request.url())) urls.push(`${request.url()} ${request.postData() ?? ""}`); });
  try { await run(page); } finally { await ctx.close(); }
  assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
  for (const url of urls) assert.doesNotMatch(url, COORD, `${width}: 요청 주소 · 본문에 좌표 0 (${url.slice(0, 80)})`);
}
async function axe(page, name) {
  await page.addScriptTag({ content: AXE });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function openMap(page, width) {
  await page.goto(`${baseUrl}/meet/`, { waitUntil: "domcontentloaded" });
  await page.locator(".mb-live .mf-list .mf-card", { hasText: "마포 정모 40호" }).waitFor({ timeout: 20_000 });
  if (width < 1024) await page.locator('.mf-seg button:has-text("지도")').click();
  await page.locator(".mf-mapbox .mm-at").first().waitFor();
  return (await page.locator(".mf-mapbox .mm-map").getAttribute("data-engine")) === "drawn";
}
const pinSum = async (page) => (await readPins(page)).reduce((total, pin) => total + pin.count, 0);
const listCount = (page) => page.evaluate(() => document.querySelectorAll(".mf-list .mf-card").length);
const inViewCount = (page) => page.evaluate(() => Number(document.querySelector(".mf-sheet .mf-grab b")?.textContent ?? NaN));
const listCalls = (page) => page.evaluate(() => window.__liveCalls.filter((call) => call.rpc === "list_meetups_in").map((call) => call.args));
/** 그린 지도의 빈 땅(핀 · 단추가 아닌 곳)에서 끌기. */
async function dragMap(page, dx, dy) {
  const start = await page.evaluate(() => {
    const map = document.querySelector(".mf-mapbox .mm-map").getBoundingClientRect();
    for (let y = map.top + 60; y < map.bottom - 40; y += 16) for (let x = map.left + 40; x < map.right - 80; x += 16) {
      const el = document.elementFromPoint(x, y);
      if (el && el.closest(".mm-map") && !el.closest("button")) return { x, y };
    }
    return null;
  });
  assert.ok(start, "끌 빈 땅");
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i += 1) await page.mouse.move(start.x + (dx * i) / 6, start.y + (dy * i) / 6);
  await page.mouse.up();
}

try {
  for (const [width, height] of [[390, 844], [1440, 1000]]) {
    const wide = width >= 1024;
    // ── 다시 찾기 · 지도 안 · 0개 + 가장 가까운 정모 ──
    await withPage(width, height, {}, async (page) => {
      if (!(await openMap(page, width))) { console.log(`(${width}: 네이버 지도 — 그린 지도 시험 건너뜀)`); return; }
      assert.equal(await page.locator(".mf-again").count(), 0, `${width}: 처음엔 다시 찾기 없음`);
      const before = (await listCalls(page)).length;
      await dragMap(page, -120, 40);
      const t0 = Date.now();
      await page.locator(".mf-again").waitFor({ timeout: 1000 });
      assert.ok(Date.now() - t0 <= 1000, `${width}: 다시 찾기 1초 안`);
      assert.match(await page.locator(".mf-again").innerText(), /이 지역에서 다시 찾기/);
      await page.locator(".mf-again").click();
      await page.waitForFunction((n) => window.__liveCalls.filter((call) => call.rpc === "list_meetups_in").length > n, before);
      await page.locator(".mf-again").waitFor({ state: "detached" });
      const last = (await listCalls(page)).at(-1);
      assert.ok(last.p_region_codes.length >= 1 && last.p_region_codes.every((code) => /^\S+ \S+$/.test(code) && !/\d/.test(code)), `${width}: 시·군·구 이름만 ${last.p_region_codes}`);
      assert.ok(last.p_region_codes.includes("서울 마포구"), `${width}: 마포구 포함`);
      assert.match(await page.locator('.mf-chips .mf-fchip:has-text("지도 안")').innerText(), /지도 안/, `${width}: 반경 칩 = 지도 안`);
      assert.match(await page.locator(".mf-sum").innerText(), /지도 안/, `${width}: 요약 줄 지도 안`);
      await page.waitForTimeout(100);
      const sum = await pinSum(page);
      assert.ok(sum > 0, `${width}: 지도 안 핀`);
      assert.equal(await listCount(page), sum, `${width}: 다시 찾은 목록 수 = 지도 안 핀 수`);
      assert.equal(await inViewCount(page), sum, `${width}: 이 지도 안 정모 수 = 핀 수`);

      // 멀리(약 25km 동쪽) 옮겨 다시 찾기 → 0개 + 가장 가까운 정모
      await page.locator(".mf-mapbox .mm-map").focus();
      for (let i = 0; i < 26; i += 1) await page.keyboard.press("ArrowRight");
      await page.locator(".mf-again").click();
      const zero = page.locator(wide ? ".mf-list .mf-zero" : ".mf-sheet .mf-zero");
      await zero.waitFor();
      assert.match(await zero.innerText(), /이 지도 안엔 없어요/);
      const buttons = (await zero.locator("button").allInnerTexts()).map((text) => text.replace(/\s+/g, " ").trim());
      assert.equal(buttons.length, 2, `${width}: 0개 단추 둘 ${buttons}`);
      assert.match(buttons[0], /^가장 가까운 정모 \d+(\.\d)?km$/, `${width}: 가장 가까운 정모 ${buttons[0]}`);
      assert.equal(buttons[1], "정모 열기");
      assert.equal(await pinSum(page), 0, `${width}: 지도 안 핀 0`);
      if (width === 390) await axe(page, `지도 안 0개 ${width}`);
      await zero.locator("button").first().click();
      const on = page.locator(".mf-mapbox .mm-pin[data-on='true']");
      await on.waitFor();
      const id = await on.getAttribute("data-mid");
      assert.ok(id, `${width}: 가장 가까운 정모 핀`);
      if (!wide) assert.equal(await page.locator(".mf-sheet .mf-sheet-list .mf-card").first().getAttribute("data-id"), id, `${width}: 시트 맨 위 = 그 정모`);
      else assert.equal(await page.locator(`.mf-list .mf-card[data-id="${id}"]`).getAttribute("data-on"), "true", `${width}: 목록에서 고름`);
      assert.equal(await page.locator('.mf-chips .mf-fchip:has-text("지도 안")').count(), 0, `${width}: 지도 안에서 나옴`);

      const calls = await page.evaluate(() => JSON.stringify(window.__liveCalls));
      assert.doesNotMatch(calls, COORD, `${width}: 서버 부름에 좌표 0`);
      assert.doesNotMatch(calls, /bounds|north|south|east|west|p_lat|p_lng/i, `${width}: 서버 부름에 지도 범위 0`);
      if (width === 1440) await axe(page, `다시 찾기 ${width}`);
    });

    // ── ◎ 한 번 = 현재 위치 둘레 ──
    await withPage(width, height, { geo: true }, async (page) => {
      if (!(await openMap(page, width))) return;
      assert.equal(await page.locator(".mf-mapbox .mm-me").count(), 0, `${width}: 누르기 전 파란 점 없음`);
      await page.locator(".mf-locate").click();
      await page.locator(".mf-mapbox .mm-me").waitFor({ timeout: 5000 });
      await page.locator('.mf-locate[data-on]').waitFor();
      assert.match(await page.locator(".mf-sheet .mf-grab").textContent(), /내 위치 둘레 정모/, `${width}: 내 위치 둘레`);
      await page.waitForTimeout(150);
      assert.ok(await pinSum(page) > 0, `${width}: 현재 위치 둘레 정모 핀`);
      assert.equal(await pinSum(page), await inViewCount(page), `${width}: 묶음 합 = 지도 안 수`);
      const calls = await page.evaluate(() => JSON.stringify(window.__liveCalls));
      assert.doesNotMatch(calls, COORD, `${width}: 위치 찾은 뒤에도 서버 부름에 좌표 0`);
      assert.doesNotMatch(calls, /37\.55|126\.90/, `${width}: 내 위치 숫자 0`);
    });

    // ── 손님: 시·군·구 개수 동그라미만 ──
    await withPage(width, height, { signedIn: false }, async (page) => {
      await page.goto(`${baseUrl}/meet/`, { waitUntil: "domcontentloaded" });
      await page.locator(".mf--guest .mf-counts").waitFor({ timeout: 20_000 });
      const bubbles = page.locator(".mf--guest .mm-pin--count");
      await bubbles.first().waitFor();
      const texts = (await bubbles.allInnerTexts()).map((text) => text.replace(/\s+/g, " ").trim());
      assert.ok(texts.some((text) => /^마포구 40$/.test(text)), `${width}: 마포구 40 ${texts}`);
      assert.ok(texts.every((text) => !/ 0$/.test(text) && !text.startsWith("은평구")), `${width}: 0개 동네 안 그림 ${texts}`);
      assert.ok(!(await page.locator(".mf-counts").innerText()).includes("은평구"), `${width}: 0개 동네 줄 없음`);
      assert.equal(await page.locator(".mm-pin--meet, .mm-pin--group, .mf-card, .mf-chips, .mf-again").count(), 0, `${width}: 손님 = 정모 핀 · 카드 · 거르기 0`);
      assert.doesNotMatch(await page.locator("main").innerText(), /(오전|오후|낮|밤)\s*\d{1,2}:\d{2}|마포 정모/, `${width}: 손님 화면에 제목 · 시각 0`);
      await bubbles.first().click();
      const sheet = page.locator(SHEET);
      await sheet.waitFor();
      assert.match(await sheet.innerText(), /정모를 보려면 로그인이 필요해요/);
      await page.keyboard.press("Escape");
      await page.locator('.mf--guest button:has-text("가입하고 보기")').waitFor();
      assert.doesNotMatch(await page.evaluate(() => JSON.stringify(window.__liveCalls)), COORD, `${width}: 손님 부름 좌표 0`);
      if (width === 390) await axe(page, `손님 개수 ${width}`);
    });
  }
  console.log("meet-search: 다시 찾기 · 지도 안 · 0개 + 가장 가까운 정모 · ◎ · 손님 개수 · 좌표 0 통과");
} finally {
  await browser.close();
  server?.close?.();
}
