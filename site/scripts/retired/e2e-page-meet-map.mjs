// ⑳ 20-M1 정모 지도 2판 — 핀 40개(REVISION_v24 §63-1 가 · 나 · 합격선). 폰 390 · 태블릿 820 · PC 1440, 가짜 로그인 + 가짜 서버(이 파일 안).
// - 핀 = [요일 동그라미] 오전/오후 시각 · 24시 표기 0 · 12px 미만 글자 0 · 겹친 알약 0 · 묶음 숫자 + 알약(+N) 합 = "이 지도 안 정모" 수.
// - 핀 누름 → 0.3초 안에 그 카드가 시트 맨 위(PC 는 옆 목록에서 고름) · 카드 누름 → 그 핀이 지도 가운데(±24px) · 고른 핀 = 남색 · 날짜.
// - 시트 3단(한 줄 · 반 · 가득) · PC 목록 줄에 마우스 → 그 핀 커짐 · 서버 부름에 좌표 0 · 접근성(axe) · 글자 맞춤(fitcheck) · 콘솔 오류 0.
// 지도 열쇠가 없는 빌드(CI)는 그린 지도 — 핀 자리 계산은 네이버와 같다(lib/meet-pins).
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
const FITCHECK = await readFile(process.env.FITCHECK ?? new URL("./lib/fitcheck.js", import.meta.url), "utf8").catch(() => null);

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
const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_MEET_MAP_PORT ?? 4241);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withPage(width, height, run) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(ctx);
  await ctx.addInitScript(() => { window.__robomAuthMock = { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } }; });
  await ctx.addInitScript(installMeetMapFake, { me: ME, count: 40 });
  const page = await ctx.newPage();
  const errors = [];
  const urls = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  // 날씨 칩(open-meteo · 시·군·구 가운데 점)은 정모 화면이 아님 — 그 밖의 모든 요청을 본다.
  page.on("request", (request) => { if (!/open-meteo\.com/.test(request.url())) urls.push(`${request.url()} ${request.postData() ?? ""}`); });
  try { await run(page, urls); } finally { await ctx.close(); }
  assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
}
async function axe(page, name) {
  await page.addScriptTag({ content: AXE });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function fit(page, selector, name) {
  if (!FITCHECK) return;
  const issues = await page.evaluate(({ src, sel }) => { if (!window.__fitcheck) (0, eval)(src); const root = document.querySelector(sel); return root ? window.__fitcheck(root) : [{ kind: "missing", text: sel }]; }, { src: FITCHECK, sel: selector });
  assert.deepEqual(issues, [], `${name} 글자 맞춤: ${JSON.stringify(issues.slice(0, 5))}`);
}
/** "이 지도 안 정모 N"(시트 머리 — PC 에선 숨은 칸이어도 같은 값). */
const inViewCount = (page) => page.evaluate(() => Number(document.querySelector(".mf-sheet .mf-grab b")?.textContent ?? NaN));

try {
  for (const [width, height] of [[390, 844], [820, 1180], [1440, 1000]]) {
    await withPage(width, height, async (page, urls) => {
      const wide = width >= 1024;
      await page.goto(`${baseUrl}/meet/`, { waitUntil: "domcontentloaded" });
      await page.locator(".mb-live .mf-list .mf-card", { hasText: "마포 정모 40호" }).waitFor({ timeout: 20_000 });
      if (!wide) await page.locator('.mf-seg button:has-text("지도")').click();
      const map = page.locator(".mf-mapbox .mm-map");
      await map.waitFor();
      await page.locator(".mf-mapbox .mm-at").first().waitFor();
      const engine = await map.getAttribute("data-engine");
      if (engine !== "drawn") { console.log(`(${width}: 네이버 지도 열쇠가 있는 빌드 — 그린 지도 시험은 건너뜀)`); return; }
      await page.waitForTimeout(150);

      // ── 보이는 핀 한 벌마다: 겹친 상자 0 · 묶음 수 합 = 지도 안 정모 수 · 단추 밑에 깔린 핀 0 · 24시 0 · 12px 미만 0 ──
      const checkShown = async (shown, when) => {
        for (let a = 0; a < shown.length; a += 1) for (let b = a + 1; b < shown.length; b += 1) assert.ok(!overlaps(shown[a].box, shown[b].box), `${width} ${when}: 겹침 "${shown[a].text}" × "${shown[b].text}"`);
        assert.equal(shown.reduce((total, pin) => total + pin.count, 0), await inViewCount(page), `${width} ${when}: 묶음 수 합 = 지도 안 정모 수`);
        const controls = await page.evaluate(() => [...document.querySelectorAll(".mf-mapbox .mm-zoom, .mf-mapbox .mf-locate")].map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }));
        for (const pin of shown) for (const box of controls) assert.ok(!overlaps(pin.box, box), `${width} ${when}: 단추 밑 핀 "${pin.text}"`);
        assert.doesNotMatch(await map.innerText(), /\b(0\d|1[3-9]|2[0-3]):[0-5]\d\b/, `${width} ${when}: 24시 표기 0`);
        const small = await page.evaluate(() => [...document.querySelectorAll(".mf-mapbox .mm-map *")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 12).map((el) => el.textContent));
        assert.deepEqual(small, [], `${width} ${when}: 12px 미만 글 0`);
      };
      let pins = await readPins(page);
      await checkShown(pins, "처음");
      // 폰 첫 맞춤(기준점 + 가까운 8개)은 멀어서 40개가 다 숫자 묶음일 수 있다 — 묶음을 누르면(멀리서) 그 자리로 확대(63-1 가).
      // 알약 3개가 보일 때까지 묶음을 누름(e2e-page-meet 과 같은 길) · 누를 때마다 위 검사를 다시.
      for (let i = 0; i < 4 && pins.filter((pin) => pin.kind === "meet").length < 3 && pins.some((pin) => pin.kind === "group"); i += 1) {
        await page.locator('.mf-mapbox .mm-at[data-kind="group"]').first().click();
        await page.waitForTimeout(100);
        pins = await readPins(page);
        await checkShown(pins, `묶음 ${i + 1}번 확대 뒤`);
      }

      // ── 핀 한 벌: 요일 · 오전/오후 · 시각 ──
      const meets = pins.filter((pin) => pin.kind === "meet");
      assert.ok(meets.length >= 3, `${width}: 알약 ${meets.length}`);
      for (const pin of meets) assert.match(pin.text, /^(월|화|수|목|금|토|일|오늘)(\d{1,2}\/\d{1,2} ·)?(오전|오후|낮|밤)(1[0-2]|[1-9]):[0-5]\d(\+\d+)?$/, `${width}: 핀 글 "${pin.text}"`);
      // 주말 = 코랄 · 평일 = 남색(요일 동그라미 색이 둘로 갈림)
      const dayColors = await page.evaluate(() => [...new Set([...document.querySelectorAll(".mf-mapbox .mm-pin--meet:not([data-on='true']) .mm-day")].map((el) => `${el.closest(".mm-pin").hasAttribute("data-weekend")}:${getComputedStyle(el).backgroundColor}`))]);
      const weekendColors = new Set(dayColors.filter((v) => v.startsWith("true")).map((v) => v.split(":")[1]));
      const weekdayColors = new Set(dayColors.filter((v) => v.startsWith("false")).map((v) => v.split(":")[1]));
      for (const color of weekendColors) assert.ok(!weekdayColors.has(color), `${width}: 주말 · 평일 색이 다름 ${dayColors}`);

      // ── 묶음을 누르면(멀리서) 그 자리로 확대 → 묶음 수 합은 그대로 지도 안 수 ──
      const group = page.locator('.mf-mapbox .mm-at[data-kind="group"]').first();
      if (await group.count()) {
        await group.click();
        await page.waitForTimeout(100);
        pins = await readPins(page);
        assert.equal(pins.reduce((total, pin) => total + pin.count, 0), await inViewCount(page), `${width}: 확대 뒤 합`);
        for (let a = 0; a < pins.length; a += 1) for (let b = a + 1; b < pins.length; b += 1) assert.ok(!overlaps(pins[a].box, pins[b].box), `${width}: 확대 뒤 겹침`);
      }

      // ── 핀 누름 → 0.3초 안에 그 카드가 시트 맨 위(폰 · 태블릿) / 옆 목록에서 고름(PC) ──
      const single = page.locator(".mf-mapbox .mm-at[data-kind='meet'] .mm-pin:not([data-on='true'])").first();
      const id = await single.getAttribute("data-mid");
      const ms = await page.evaluate(async ({ id: target, wide: pc }) => {
        const button = document.querySelector(`.mf-mapbox .mm-pin[data-mid="${target}"]`).closest(".mm-at");
        const ready = () => (pc ? document.querySelector(`.mf-list .mf-card[data-id="${target}"][data-on="true"]`) : document.querySelector(`.mf-sheet[data-stage="half"] .mf-card[data-id="${target}"][data-on="true"]`)
          && document.querySelector(".mf-sheet .mf-sheet-list .mf-card")?.dataset.id === target);
        const t0 = performance.now();
        button.click();
        await new Promise((done) => { const tick = () => (ready() ? done() : requestAnimationFrame(tick)); tick(); });
        return performance.now() - t0;
      }, { id, wide });
      assert.ok(ms <= 300, `${width}: 핀 → 카드 ${Math.round(ms)}ms`);
      // 고른 핀 = 남색 · 크게 · 날짜(오늘이 아니면 "12/19 ·")
      const chosen = (await readPins(page)).find((pin) => pin.on);
      assert.ok(chosen && chosen.id === id, `${width}: 고른 핀`);
      assert.match(chosen.text, /^(월|화|수|목|금|토|일)\d{1,2}\/\d{1,2} ·(오전|오후|낮|밤)/, `${width}: 고른 핀 날짜 "${chosen.text}"`);
      assert.ok(chosen.box.bottom - chosen.box.top >= 39, `${width}: 고른 핀 높이 40`);

      // ── 카드 누름 → 그 핀이 지도 가운데(±24px) ──
      const otherCard = wide
        ? page.locator(`.mf-list .mf-card:not([data-id="${id}"])`).nth(3)
        : page.locator(`.mf-sheet .mf-sheet-list .mf-card:not([data-id="${id}"])`).first();
      const otherId = await otherCard.getAttribute("data-id");
      if (wide) {
        await otherCard.locator(".mf-main").click();
        await page.locator("dialog.mt-sheet[open]").waitFor();
        await page.keyboard.press("Escape");
      } else await otherCard.locator(".mf-main").click();
      await page.locator(`.mf-mapbox .mm-pin[data-mid="${otherId}"][data-on="true"]`).waitFor();
      const box = await map.boundingBox();
      const at = (await readPins(page)).find((pin) => pin.id === otherId);
      assert.ok(Math.abs(at.anchor.x - box.width / 2) <= 24 && Math.abs(at.anchor.y - box.height / 2) <= 24, `${width}: 카드 → 핀 가운데 ${JSON.stringify(at.anchor)} / ${box.width}×${box.height}`);
      if (!wide) {
        // 시트 고른 카드를 한 번 더 누르면 상세
        await page.locator(`.mf-sheet .mf-card[data-id="${otherId}"] .mf-main`).click();
        await page.locator("dialog.mt-sheet[open]").waitFor();
        await page.keyboard.press("Escape");
        // 시트 3단: 손잡이 = 반 → 가득 → 한 줄
        const sheet = page.locator(".mf-sheet");
        const grab = page.locator(".mf-sheet .mf-grab");
        assert.equal(await sheet.getAttribute("data-stage"), "half");
        await grab.click();
        assert.equal(await sheet.getAttribute("data-stage"), "full");
        const mapBox = await page.locator(".mf-mapbox").boundingBox();
        assert.ok(Math.abs((await sheet.boundingBox()).height - mapBox.height) <= 2, `${width}: 가득 = 지도 칸 전체`);
        assert.equal(await page.locator(".mf-sheet .mf-card").count(), await inViewCount(page), `${width}: 가득 = 지도 안 정모 목록`);
        await grab.click();
        assert.equal(await sheet.getAttribute("data-stage"), "peek");
        assert.ok((await sheet.boundingBox()).height <= 110, `${width}: 한 줄 높이`);
        assert.match(await page.locator(".mf-sheet .mf-peek").innerText(), /(오전|오후|낮|밤) \d{1,2}:\d{2}/, `${width}: 한 줄 = 맨 위 정모 · 시각`);
        await fit(page, ".mf-mapbox", `지도 + 시트 ${width}`);
      } else {
        // PC: 목록 줄에 마우스 → 그 핀 커짐
        const singles = (await readPins(page)).filter((pin) => pin.kind === "meet" && !pin.on);
        const hoverId = singles[0].id;
        await page.locator(`.mf-list .mf-card[data-id="${hoverId}"]`).hover();
        await page.locator(`.mf-mapbox .mm-pin[data-mid="${hoverId}"][data-hover]`).waitFor({ timeout: 1000 });
        const grown = await page.evaluate((target) => { const el = document.querySelector(`.mf-mapbox .mm-pin[data-mid="${target}"]`); return el.getBoundingClientRect().width / el.offsetWidth; }, hoverId);
        assert.ok(grown > 1.05, `${width}: 마우스 올린 핀 커짐 ×${grown.toFixed(2)}`);
        await page.mouse.move(2, 2);
        await fit(page, ".mf-body", `목록 + 지도 ${width}`);
      }

      // ── 서버로 간 것: 시·군·구 이름만(좌표 · 지도 범위 0) ──
      const calls = await page.evaluate(() => JSON.stringify(window.__liveCalls));
      assert.doesNotMatch(calls, COORD, `${width}: 서버 부름에 좌표 0`);
      assert.doesNotMatch(calls, /bounds|north|south|east|west|p_lat|p_lng/i, `${width}: 서버 부름에 지도 범위 0`);
      for (const url of urls) assert.doesNotMatch(url, COORD, `${width}: 요청 주소 · 본문에 좌표 0 (${url.slice(0, 80)})`);
      if (width !== 820) await axe(page, `정모 지도 ${width}`);
    });
  }
  console.log("meet-map: 핀 40개 · 겹침 0 · 묶음 합 · 시트 3단 · 가운데 · 마우스 올림 · 좌표 0 통과");
} finally {
  await browser.close();
  server?.close?.();
}
