// 대개편 v2 8 모임·톡방 1차를 브라우저에서 본다(폰 390 · 아이패드 820 · PC 1440, 가로 넘침 0 · 접근성(axe) 0 · 콘솔 오류 0).
// 1) 손님(로그인 창구가 붙은 빌드처럼 가짜 로그인 · 로그인 안 함): 정모 열기 · 참석 · 톡의 [로그인]을 누르면 그 자리에서 공용 로그인 시트(지금 쪽으로 돌아옴).
//    ⑲ 62-15 ⑩: 손님 정모 화면은 동네별 이번 주 개수만(제목 · 시각 · 핀 0) + [가입하고 보기]. 저장 안 되는 "생기면 알림" · 피드 "글쓰기" 없음.
// 1-b) 회원 정모 찾기(⑲ 19-M1): list_meetups_in 에 시·군·구 이름만(좌표 0) · 서버 정모 카드 · 눈에 띄는 것 · 정모 열기 = create_meetup_at(핀 · 이름 · 눈에 띄는 것).
// 톡 = 손님(보기용 방 0 · [로그인]) → 자료를 기다리는 회원(불러오는 모습 · 보기용 방 0 · [로그인] 없음) → 자료가 온 회원(내 방 줄 · ＋).
// 2) 회원(가짜 서버 창구): 톡방 목록 = list_room_groups 한 번으로 마지막 말 + 안 읽은 수 · 방 = 처음 50개 + [이전 말 더 보기] 50개씩 ·
//    사진·코스·투표 단추와 알림 스위치(새 앱 알림) 없음 · 머리 설명 줄 없음.
// 3) 서버 스위치 meet.room_min_members 켜짐(min 1): 크루방 만들기 글에 "3명" 없음 · 혼자인 방에서 말하기. 꺼짐이면 옛 3명 글(위 2).
// 먼저 build + prerender(`npm run test:e2e` 가 함께 돌린다). 가짜 창구는 lib/live 의 LiveDb 모양(rpc · query · insert · listen)을 메모리 안 표로 흉내 낸다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const { MEET_PIN_ANYWHERE_ON } = await import("../lib/site.ts"); // 꺼져 있으면 정모는 로봄 장소에서만(약관 제14조)

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_MEET_V2_PORT ?? 4203);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const ME = "00000000-0000-4000-8000-00000000a11c"; // 가짜 로그인 기본 id(lib/auth/mock-backend)
const SHEET = 'dialog[open]:has-text("로그인하고 저장해요")';

/** 브라우저 안에서 도는 가짜 서버 창구. 바깥 변수를 쓰지 않는다(직렬화돼서 들어감). */
function installFakeLiveDb({ me, roomMin }) {
  const now = Date.now();
  const H = 3_600_000;
  const iso = (offsetMs) => new Date(now + offsetMs).toISOString();
  const P = { 한강토끼: "00000000-0000-4000-8000-0000000000b1", 연남토끼: "00000000-0000-4000-8000-0000000000b2", 새벽솔: "00000000-0000-4000-8000-0000000000b3" };
  const ROOM = "c-mangwondawnlivecrewx";
  const SOLO = "c-solomangwonlivecrew";
  const room = (id, title, members, status) => ({ id, title, kind: "crew", is_official: false, status, owner_id: me, sido: "서울", region_code: "서울 마포구", description: "", rules: "", member_count: members, recruit_deadline: null, close_at: null, pinned_message_id: null, created_at: iso(-10 * 24 * H) });
  const old = Array.from({ length: 60 }, (_, i) => ({ id: `o${i + 1}`, room_id: ROOM, sender_id: i % 2 ? P.한강토끼 : P.새벽솔, body: `옛 말 ${i + 1}번`, sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-48 * H + i * 60_000) }));
  const tables = {
    profiles: [{ user_id: me, nickname: "새벽러너" }, ...Object.entries(P).map(([nickname, user_id]) => ({ user_id, nickname }))],
    feature_flags: [{ key: "meet.room_min_members", enabled: roomMin !== 3, payload: { min: roomMin } }],
    meet_places: [{ id: "00000000-0000-4000-8000-00000000a001", source: "robom", source_ref: "mangwon-hangang", name: "망원한강공원", category: "riverside", lat: 37.5546, lon: 126.8956, region_code: "서울 마포구", status: "ACTIVE" }],
    chat_rooms: [room(ROOM, "망원 새벽 크루", 4, "open"), ...(roomMin === 1 ? [room(SOLO, "망원 혼자 시작", 1, "open")] : [])],
    chat_members: [
      { room_id: ROOM, user_id: me, role: "leader", muted_until: null, last_read_at: iso(-3.5 * H), joined_at: iso(-10 * 24 * H) },
      { room_id: ROOM, user_id: P.한강토끼, role: "member", muted_until: null, last_read_at: null, joined_at: iso(-9 * 24 * H) },
      { room_id: ROOM, user_id: P.연남토끼, role: "member", muted_until: null, last_read_at: null, joined_at: iso(-8 * 24 * H) },
      { room_id: ROOM, user_id: P.새벽솔, role: "co_leader", muted_until: null, last_read_at: null, joined_at: iso(-7 * 24 * H) },
      ...(roomMin === 1 ? [{ room_id: SOLO, user_id: me, role: "leader", muted_until: null, last_read_at: null, joined_at: iso(-H) }] : []),
    ],
    chat_messages: [
      ...old,
      { id: "m1", room_id: ROOM, sender_id: P.새벽솔, body: "내일 7시 망원나들목 앞이에요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-3 * H) },
      { id: "m2", room_id: ROOM, sender_id: P.한강토끼, body: "좋아요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-2 * H) },
      { id: "m3", room_id: ROOM, sender_id: P.연남토끼, body: "장갑 챙길게요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-1 * H) },
    ],
  };
  const calls = [];
  const match = (row, [col, op, value]) => {
    const cell = row[col];
    if (op === "eq") return cell === value;
    if (op === "neq") return cell !== value;
    if (op === "in") return value.includes(cell);
    if (op === "is") return cell === value || (value === null && cell === undefined);
    if (cell === null || cell === undefined) return false;
    return op === "gt" ? cell > value : op === "gte" ? cell >= value : op === "lt" ? cell < value : cell <= value;
  };
  let seq = 100;
  const ok = (data) => ({ data, error: null });
  const nick = (id) => tables.profiles.find((row) => row.user_id === id)?.nickname ?? null;
  const rpcs = {
    get_meet_eligibility: () => ok({ meet_age_ok: true, birth_year_set: true, needs_birthday_check: false, sanctioned: false, sanction_until: null, meetup_join_banned_until: null, temp: 36.8, level: 1, runs: 0, account_days: 20, is_premium: false, crew_conditions_on: false, meet_min_temp_on: false, limits: { crew_rooms_owned: { used: 0, limit: 1 }, chat_rooms: { used: 1, limit: 3 } }, can_create_room: true, room_blockers: [], can_open_meetup: true, meetup_blockers: [] }),
    get_my_temp_history: () => ok([]),
    // ⑲ #228 창구(손님 개수 · 여러 동네 정모 · 핀 정모 열기)
    meetup_counts_in: () => ok([{ region_code: "서울 마포구", meetups: 5, few: false }, { region_code: "서울 서대문구", meetups: null, few: true }]),
    list_meetups_in: () => ok([{ id: "f-1", host_id: "00000000-0000-4000-8000-0000000000b1", room_id: null, meet_place_id: null, region_code: "서울 마포구", title: "망원 핀 정모 6K", description: "", starts_at: iso(2 * 24 * H), distance_m: null, pace_label: null, beginner_welcome: true, capacity: null, going_count: null, status: "recruiting", masked: false, attendance_checked_at: null, pin_lat: 37.5553, pin_lon: 126.8951, pin_label: "망원나들목 앞", pin_hint: "파란 벤치", pace_groups: ["6:00", "6:30"], distance_m2: 6000, capacity2: 12, min_members2: 3, going_count2: 4, place_name: null, place_category: null, place_lat: null, place_lon: null, my_status: null }]),
    create_meetup_at: (args) => ok({ meetup_id: "f-new", status: "recruiting", region_code: args.p.region_code ?? "서울 마포구" }),
    get_running_temps: (args) => ok(args.p_users.map((user_id) => ({ user_id, temp: user_id === me ? 36.8 : 38.4 }))),
    get_room_events: () => ok([]),
    touch_room: (args) => { for (const row of tables.chat_members) if (row.room_id === args.p_room_id && row.user_id === me) row.last_read_at = new Date().toISOString(); return ok(null); },
    // 톡방 4묶음(20261211090100_v2s_meet_core): 내 방 = 안 읽은 수(99에서 멈춤) · 마지막 말(닉네임).
    list_room_groups: () => ok(tables.chat_members.filter((row) => row.user_id === me).map((member) => {
      const r = tables.chat_rooms.find((item) => item.id === member.room_id);
      const msgs = tables.chat_messages.filter((item) => item.room_id === r.id && item.status === "ACTIVE").sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
      const last = msgs.at(-1);
      const unread = msgs.filter((item) => item.sender_id !== me && (!member.last_read_at || item.created_at > member.last_read_at)).length;
      return { grp: "mine", room_id: r.id, title: r.title, room_type: "crew", status: r.status, member_count: r.member_count, joined: true, unread: Math.min(99, unread), last_body: last?.body ?? null, last_sender: last ? nick(last.sender_id) : null, last_at: last?.created_at ?? null };
    })),
    send_chat: (args) => {
      const row = { id: `m${(seq += 1)}`, room_id: args.p_room_id, sender_id: me, body: args.p_body, sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: new Date().toISOString() };
      tables.chat_messages.push(row);
      return ok({ id: row.id, body: row.body, masked: false, mask_kinds: [], warning: null });
    },
  };
  window.__liveCalls = calls;
  window.__robomLiveDb = {
    async rpc(fn, args = {}) { calls.push({ rpc: fn, args }); return (rpcs[fn] ?? (() => ok(null)))(args); },
    async query(table, spec) {
      calls.push({ from: table, filters: spec.filters ?? [] });
      let rows = (tables[table] ?? []).filter((row) => (spec.filters ?? []).every((filter) => match(row, [filter.col, filter.op, filter.value])));
      if (spec.order) rows = [...rows].sort((a, b) => (a[spec.order.col] < b[spec.order.col] ? -1 : a[spec.order.col] > b[spec.order.col] ? 1 : 0) * (spec.order.ascending ? 1 : -1));
      if (spec.limit) rows = rows.slice(0, spec.limit);
      return ok(rows.map((row) => ({ ...row })));
    },
    async insert(table, row) { calls.push({ insert: table, row }); (tables[table] ??= []).push(row); return ok(null); },
    listen(name, spec, onRow, onStatus) { onStatus?.("SUBSCRIBED"); return () => {}; },
  };
}

const noOverflow = async (page) => { // 넘치면 어느 칸이 오른쪽 끝을 넘는지 함께 찍는다(리눅스 CI 에서만 넘칠 때 원인 찾기)
  const [ok, who] = await page.evaluate(() => { const d = document.documentElement; const W = d.clientWidth; if (d.scrollWidth <= W + 1) return [true, []];
    return [false, [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > W + 1).slice(0, 8).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join(".")} ${Math.round(e.getBoundingClientRect().left)}~${Math.round(e.getBoundingClientRect().right)} ${getComputedStyle(e).position}`)]; });
  if (!ok) console.error(`가로 넘침 ${page.url()} ${page.viewportSize().width}: ${who.join(" | ")}`);
  return ok;
};
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
const rpcCalls = (page, name) => page.evaluate((fn) => window.__liveCalls.filter((call) => call.rpc === fn).length, name);

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

/** seed = 가짜 로그인(손님은 signedIn false) · roomMin = 서버 스위치 값(3 = 꺼짐). */
async function withPage(width, height, { signedIn, roomMin = 3, hold = false }, run) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(ctx);
  await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, signedIn ? { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } } : { signedIn: false });
  await ctx.addInitScript(installFakeLiveDb, { me: ME, roomMin });
  // hold = 서버 답이 늦는 때: __liveRelease() 를 부를 때까지 묻는 것마다 기다린다.
  if (hold) await ctx.addInitScript(() => {
    const db = window.__robomLiveDb, gate = new Promise((done) => { window.__liveRelease = done; });
    window.__liveHeld = 0;
    for (const name of ["rpc", "query"]) { const ask = db[name]; db[name] = async (...args) => { window.__liveHeld += 1; await gate; return ask(...args); }; }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  try { await run(page); } finally { await ctx.close(); }
  assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
}
/** 창을 닫으면 lib/back-close 가 쌓았던 history 칸을 스스로 되돌려요(history.go(-1) · 끝은 나중에). 그 되돌리기가 끝나기 전에 새로 고치거나
 *  다른 쪽으로 가면 늦게 도는 되돌리기가 그 이동을 끊어요 — 닫기가 다 끝난 때(칸 표시 없음)를 기다린 뒤에 간다. e2e-page-log-sync · save-off 와 같음. */
const settled = (page) => page.waitForFunction(() => !history.state?.__robomLayer);
/** 방 정보(참여자) 열기: 시안 2판 MeetC 는 머리줄 ⋯ → 「참여자」, 몰래 모드 머리줄은 「정보」 단추. */
async function openInfo(page) {
  const dots = page.locator(".t3k-dots").first();
  if (await dots.isVisible()) { await dots.click(); await page.locator('.t3k-sheet-row:has-text("참여자")').click(); }
  else await page.locator(".mc-infobtn").first().click();
}
/** 피드를 열기 전에는 손님도 회원도 탭이 정모와 톡뿐(게시판은 따로 켜는 것이라 뺌). */
async function noFeedTab(page, who) {
  const tabs = (await page.locator(".mt-tabs > *").allInnerTexts()).map((label) => label.replace(/\s*\d+$/, "").trim()).filter((label) => label !== "게시판");
  assert.deepEqual(tabs, ["정모", "톡"], `${who}: 모임 탭`);
}
async function open(page, path, ready) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForSelector(ready, { timeout: 20_000 });
}
/** 로그인 시트: 이유 한 줄 · 지금 쪽으로 돌아오는 주소. 닫고 끝낸다. */
async function expectSheet(page, why, next, label) {
  const sheet = page.locator(SHEET);
  await sheet.waitFor();
  assert.match(await sheet.innerText(), new RegExp(`${why} 로그인이 필요해요`), `${label}: 이유 한 줄`);
  assert.equal(await sheet.locator(`a[href="/login/?next=${encodeURIComponent(next)}"]`).count(), 1, `${label}: 로그인 뒤 돌아올 주소`);
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
}
/** 보기용 방(data/meet-preview)의 이름이 하나도 없는가. */
async function noSampleRooms(page, label) {
  assert.doesNotMatch(await page.locator("main").innerText(), /마포 한강 러너|합정 새벽 크루/, `${label}: 보기용 방 0`);
  assert.equal(await page.locator('.tk-dock [data-room="mapo-hangang"], .tk-dock [data-room="hapjeong-dawn"]').count(), 0, `${label}: 보기용 톡 창 0`);
}
/** 고르지 않은 0개 시·도 칩 수(접혀야 0). */
const zeroChips = (page, scope) => page.locator(`${scope} .mt-fchip[data-zero]:not([aria-pressed="true"])`).count();

try {
  for (const [width, height] of [[1440, 1000], [820, 1180], [390, 844]]) {
    // ── 1) 손님 ──
    await withPage(width, height, { signedIn: false }, async (page) => {
      await open(page, "/meet/", ".mf--guest");
      await noFeedTab(page, `${width} 손님`);
      await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
      // 62-15 ⑩: 동네별 이번 주 개수만 — 정모 제목 · 시각 · 정모 핀 0, 1~2개는 "있어요"
      const counts = page.locator(".mf-counts");
      await counts.waitFor();
      assert.match(await counts.innerText(), /마포구 이번 주 정모\s*5개/, `${width}: 손님 개수`);
      assert.match(await counts.innerText(), /서대문구 이번 주 정모\s*있어요/, `${width}: 1~2개는 있어요`);
      const main = await page.locator("main").innerText();
      assert.doesNotMatch(main, /(오전|오후|낮|밤)\s*\d{1,2}:\d{2}|일요일 새벽|토요일 한강|망원 핀 정모/, `${width}: 손님 화면에 정모 제목 · 시각 0`);
      assert.equal(await page.locator(".mf-card, .mm-pin--meet, .mm-pin--group, .mf-chips").count(), 0, `${width}: 정모 카드 · 핀 · 거르기 0`);
      assert.equal(await page.locator(".mt-rooms, .mt-me").count(), 0, `${width}: 손님은 내 톡방 · 내 온도 칸 없음`);
      await page.locator('.mf--guest button:has-text("가입하고 보기")').click();
      await expectSheet(page, "정모를 보려면", "/meet/", `${width} 가입하고 보기`);
      const make = page.locator('.ui-head-actions button:has-text("정모 열기")').first();
      if (width >= 1024 && width < 1180) { // PC(PcD) · 폰 · 태블릿(시안 2판 MeetA)은 머리줄이 글 읽개에만 있어 누를 단추 없음
        await make.click();
        await expectSheet(page, "정모를 열려면", "/meet/", `${width} 정모 열기`);
        assert.equal(await page.locator("dialog.ui-modal[open]").count(), 0, `${width}: 정모 열기 창은 안 열림`);
      }
      assert.equal(await page.getByRole("button", { name: "생기면 알림" }).count(), 0, `${width}: 생기면 알림 없음`);
      assert.ok(!(await page.evaluate(() => JSON.stringify(window.__liveCalls))).match(/\b\d{2,3}\.\d{3,}\b/), `${width}: 손님 서버 부름에 좌표 0`);
      assert.equal(await noOverflow(page), true, `${width}: 손님 모임 가로 넘침`);
      if (width === 1440 || width === 390) await axe(page, `손님 모임 ${width}`);
      // 톡: 보기용 방과 사람 없이 [로그인] 하나. 방 목록과 방 주소 둘 다.
      for (const path of ["/meet/chat/", "/meet/chat/room/?room=mapo-hangang"]) {
        await settled(page);
        await open(page, path, '.mc-page--list button:has-text("로그인")');
        await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
        const enter = page.locator('.mc-page--list button:has-text("로그인")');
        await enter.waitFor();
        await noSampleRooms(page, `${width} 손님 ${path}`);
        assert.equal(await page.locator(".t3k-new, .mc-compose").count(), 0, `${width}: 손님은 새 방 · 입력 칸 없음`);
        await enter.click();
        await expectSheet(page, "톡을 보려면", path, `${width} 톡 ${path}`);
      }
      await settled(page);
      assert.equal(await page.locator(".mc-head .ui-head-meta").count(), 0, `${width}: 톡방 머리 설명 줄 없음`);
      assert.equal(await page.getByRole("button", { name: "생기면 알림" }).count(), 0, `${width}: 방 찾기 생기면 알림 없음`);
      assert.equal(await noOverflow(page), true, `${width}: 손님 톡방 가로 넘침`);
      if (width === 1440 || width === 390) await axe(page, `손님 톡방 ${width}`);
    });

    // ── 1-b) 회원 정모 찾기: 시·군·구 이름만 서버로(좌표 0) · 핀 정모 카드 · 정모 열기 = create_meetup_at ──
    await withPage(width, height, { signedIn: true }, async (page) => {
      // 시안 2판 MeetA: 정모 줄(날짜 · 한마디 · 요일 시각 · 장소 · 페이스) → 정모 쪽(길찾기 = 핀 자리)
      await open(page, "/meet/", ".mb-live .m3-list");
      await noFeedTab(page, `${width} 회원`);
      const card = page.locator(".m3-list .m3-row", { hasText: "망원 핀 정모 6K" });
      await card.waitFor();
      assert.match(await card.innerText(), /망원나들목/, `${width}: 핀 이름`);
      assert.match(await card.innerText(), /6:00/, `${width}: 페이스`);
      assert.doesNotMatch(await page.locator(".m3-list").innerText(), /\b(1[3-9]|2[0-3]):[0-5]\d\b/, `${width}: 24시 표기 0`);
      const lists = await page.evaluate(() => window.__liveCalls.filter((call) => call.rpc === "list_meetups_in").map((call) => call.args));
      assert.ok(lists.length >= 1, `${width}: list_meetups_in 부름`);
      assert.ok(lists.every((args) => Array.isArray(args.p_region_codes) && args.p_region_codes.length >= 1 && args.p_region_codes.length <= 30), `${width}: 동네 1~30곳`);
      await card.click();
      const detail = page.locator(".m3-page").filter({ visible: true }).first();
      await detail.waitFor();
      const way = detail.locator('a[href^="https://map.naver.com/p/directions/"]').first();
      if (await way.count()) assert.match(await way.getAttribute("href"), /^https:\/\/map\.naver\.com\/p\/directions\/-\/14125\d{3}\.\d,45\d{5}\.\d,/, `${width}: 길찾기 = 핀 자리`);
      if (width < 1180) await page.keyboard.press("Escape");
      // 정모 만들기(MeetB): 장소 칸 → 핀 + 장소 이름 + 눈에 띄는 것 → create_meetup_at 하나
      await page.locator(".m3-make").filter({ visible: true }).first().click();
      const create = page.locator("dialog.ui-modal[open]");
      await create.locator(".mk-card-top").click();
      await create.locator(".mc1 .pp-map").waitFor();
      if (!MEET_PIN_ANYWHERE_ON) {
        await create.getByRole("textbox", { name: /로봄 코스 · 장소 이름 찾기/ }).fill("망원");
        await create.getByRole("option", { name: /망원한강공원/ }).first().click();
      }
      await create.getByLabel("장소 이름", { exact: true }).fill("망원나들목 앞");
      await create.getByLabel("눈에 띄는 것", { exact: true }).fill("파란 벤치");
      await create.locator(".mc1-next").click();
      const send = create.locator('.mk-dock button[type="submit"]');
      await send.click();
      if (!MEET_PIN_ANYWHERE_ON) {
        // 로봄 장소와 다른 이름을 적었으면 정한 곳을 보여 주고, 한 번 더 눌러야 보낸다.
        await create.getByText("모이는 곳: 망원한강공원").first().waitFor();
        assert.equal(await page.evaluate(() => window.__liveCalls.filter((call) => call.rpc === "create_meetup_at").length), 0, `${width}: 확인하기 전에 안 보냄`);
        await send.click();
      }
      await page.waitForFunction(() => window.__liveCalls.some((call) => call.rpc === "create_meetup_at"));
      const made = await page.evaluate(() => window.__liveCalls.find((call) => call.rpc === "create_meetup_at").args.p);
      assert.equal(made.min_members, 3, `${width}: 최소 3명`);
      if (MEET_PIN_ANYWHERE_ON) {
        assert.equal(made.pin.label, "망원나들목 앞");
        assert.equal(made.pin.hint, "파란 벤치");
        assert.ok(Number.isFinite(made.pin.lat) && Number.isFinite(made.pin.lon), `${width}: 핀 좌표(정모 장소)`);
      } else {
        assert.equal(made.place_id, "00000000-0000-4000-8000-00000000a001", `${width}: 서버 장소로`);
        assert.equal(made.pin, undefined, `${width}: 고른 좌표를 안 보냄`);
        assert.equal(made.hint, "파란 벤치");
      }
      await create.waitFor({ state: "hidden" });
      assert.equal(await page.evaluate(() => window.__liveCalls.filter((call) => call.rpc === "create_meetup").length), 0, `${width}: 옛 create_meetup 안 부름`);
      // 정모 열기 말고는 서버로 간 좌표 0(정모 장소 핀 빼고): 동네 이름만
      const others = await page.evaluate(() => JSON.stringify(window.__liveCalls.filter((call) => call.rpc !== "create_meetup_at")));
      assert.doesNotMatch(others, /\b\d{2,3}\.\d{3,}\b/, `${width}: 내 좌표 · 지도 범위 0`);
      assert.equal(await noOverflow(page), true, `${width}: 회원 정모 가로 넘침`);
      if (width === 1440 || width === 390) await axe(page, `회원 정모 찾기 ${width}`);
    });
    // ── 1-c) 회원 · 자료를 기다리는 동안 → 온 뒤: 보기용 방이 잠깐도 안 보이고, 오면 내 방 줄과 ＋가 나온다 ──
    await withPage(width, height, { signedIn: true, hold: true }, async (page) => {
      await open(page, "/meet/chat/", 'main [role="status"]:has-text("불러오는 중")');
      await page.waitForFunction(() => window.__liveHeld > 0);
      await noSampleRooms(page, `${width} 기다리는 회원`);
      assert.equal(await page.locator('main button:has-text("로그인")').count(), 0, `${width}: 로그인한 회원에게 [로그인] 없음`);
      await page.evaluate(() => window.__liveRelease());
      await page.locator(".t3k-list .t3k-row", { hasText: "망원 새벽 크루" }).waitFor();
      await page.locator(".t3k-new").filter({ visible: true }).first().waitFor();
      await noSampleRooms(page, `${width} 자료가 온 회원`);
      assert.equal(await page.locator('main [role="status"]:has-text("불러오는 중")').count(), 0, `${width}: 불러오는 모습 끝`);
    });
    // ── 2) 회원 · 스위치 꺼짐(옛 3명) ──
    await withPage(width, height, { signedIn: true }, async (page) => {
      await open(page, "/meet/chat/", ".t3k-row-in");
      const row = page.locator(".t3k-list .t3k-row", { hasText: "망원 새벽 크루" });
      await row.locator(".t3k-t small", { hasText: "장갑 챙길게요" }).waitFor();
      assert.equal((await row.locator(".t3k-t small").innerText()).trim(), "장갑 챙길게요", `${width}: 마지막 말 한 줄(시안 2판 MeetC: 말만)`);
      assert.equal((await row.locator(".t3k-badge").innerText()).trim(), "3", `${width}: 안 읽은 수(서버 묶음)`);
      assert.ok(await rpcCalls(page, "list_room_groups") >= 1, `${width}: 목록은 list_room_groups`);
      assert.equal(await page.evaluate(() => window.__liveCalls.filter((call) => call.from === "chat_messages").length), 0, `${width}: 안 읽은 수를 방마다 따로 세지 않음`);
      assert.equal(await page.locator(".mc-head .ui-head-meta").count(), 0, `${width}: 톡방 머리 설명 줄 없음`);
      await page.locator(".t3k-new").filter({ visible: true }).first().click(); // 시안 2판 MeetC: 위 [+]
      const crew = page.locator("dialog.ui-modal[open]");
      await crew.waitFor();
      assert.match(await crew.locator(".mc-crew-rules").innerText(), /만든 사람 포함 3명이면 열림/, `${width}: 스위치 꺼짐 = 옛 3명`);
      assert.doesNotMatch(await crew.locator(".mc-crew-rules").innerText(), /1:1/, `${width}: 1:1 줄 지움`);
      await page.keyboard.press("Escape");
      assert.equal(await noOverflow(page), true, `${width}: 회원 톡방 목록 가로 넘침`);
      if (width === 1440 || width === 390) await axe(page, `회원 톡방 목록 ${width}`);

      await settled(page);
      await open(page, "/meet/chat/room/?room=c-mangwondawnlivecrewx", ".mc-log .mc-msg");
      await page.locator(".mc-log").getByText("장갑 챙길게요").waitFor();
      const shown = () => page.locator(".mc-log .mc-msg").count();
      assert.equal(await shown(), 50, `${width}: 처음 50개`);
      assert.equal(await page.locator(".mc-attach").count(), 0, `${width}: 사진·코스·정모·투표 단추(새 앱 알림) 없음`);
      await page.locator(".mc-older").click();
      await page.locator(".mc-log").getByText("옛 말 1번", { exact: true }).waitFor();
      assert.equal(await shown(), 63, `${width}: 이전 말 더 보기 → 63개 전부`);
      assert.equal(await page.locator(".mc-older").count(), 0, `${width}: 더 없으면 단추 없음`);
      const before = await page.evaluate(() => window.__liveCalls.filter((call) => call.from === "chat_messages" && call.filters.some((f) => f.col === "created_at" && f.op === "lt")).length);
      assert.equal(before, 1, `${width}: 옛 말은 before 로 한 번`);
      assert.equal(await page.locator(".mc-newbelow").count(), 0, `${width}: 옛 말을 붙여도 "새 말 ↓" 없음`);
      await openInfo(page);
      assert.equal(await page.locator("#mc-info .mc-switch").count(), 0, `${width}: 저장 안 되는 알림 스위치 없음`);
      assert.equal(await noOverflow(page), true, `${width}: 방 가로 넘침`);
      if (width === 1440 || width === 390) await axe(page, `회원 방 ${width}`);
    });

    // ── 3) 회원 · 스위치 켜짐(min 1): 글이 서버 값을 따라감 · 혼자인 방에서 말하기 ──
    await withPage(width, height, { signedIn: true, roomMin: 1 }, async (page) => {
      await open(page, "/meet/chat/", ".t3k-row-in");
      await page.locator(".t3k-new").filter({ visible: true }).first().click(); // 시안 2판 MeetC: 위 [+]
      const crew = page.locator("dialog.ui-modal[open]");
      await crew.locator(".mc-crew-rules", { hasText: "만들면 바로 열림" }).waitFor();
      assert.doesNotMatch(await crew.locator(".mc-crew-rules").innerText(), /3명|1:1/, `${width}: 1명부터면 3명 글 없음`);
      await page.keyboard.press("Escape");
      await settled(page);
      await open(page, "/meet/chat/room/?room=c-solomangwonlivecrew", ".mc-compose");
      assert.equal(await page.locator(".mc-compose--recruit").count(), 0, `${width}: 혼자인 방도 입력 칸`);
      await page.locator("#mc-input").fill("첫 말이에요");
      await page.locator(".mc-send").click();
      await page.locator(".mc-log").getByText("첫 말이에요").waitFor();
      assert.ok(await rpcCalls(page, "send_chat") >= 1, `${width}: send_chat 부름`);
    });
  }
  console.log("e2e-page-meet-v2: 손님 개수만 · 회원 정모 찾기(좌표 0) · 손님 문 · 0개 칩 · 버튼 숨김 · 마지막 말 + 안 읽은 수 · 이전 말 · 1명부터 글 — 390/820/1440 통과");
} finally {
  await browser.close();
  server?.close?.();
}
