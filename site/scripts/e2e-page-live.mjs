// 로그인 회원 화면(16단계 "실제로 작동")을 가짜 로그인(window.__robomAuthMock) + 가짜 서버 창구(window.__robomLiveDb)로 브라우저에서 확인한다.
// 빌드에는 서버 값이 없으므로 진짜 서버에는 붙지 않는다. 가짜 창구는 lib/live 의 LiveDb 모양(rpc · query · insert · listen)을 메모리 안 표로 흉내 낸다.
// 본다: /meet/ 정모 상태(출석 확인 · 함께 뛴 사람 칭찬 +0.1) · 온도 이의 신청 · 정모 열기(1단계 핀 · 찾기 칸 로봄 장소 → 옛 서버면 create_meetup)
//       /meet/chat/ 목록 안 읽은 수 · /meet/chat/room/ 방 창 · 서버가 가린 말 · 보내기 경고 · 실시간 새 말 · 이모티콘 id · /me/ 내 목표 · 모임에서 보이는 나.
// 폭 1440·834·390, 가로 넘침 0 · 접근성(axe) 0 · 콘솔 오류 0. 먼저 build + prerender(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { premiumVisible } from "./site-routes.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_LIVE_PORT ?? 4197);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const ME = "00000000-0000-4000-8000-00000000a11c"; // 가짜 로그인 기본 id(lib/auth/mock-backend)

/** 브라우저 안에서 도는 가짜 서버 창구. 바깥 변수를 쓰지 않는다(직렬화돼서 들어감). */
function installFakeLiveDb(me) {
  const now = Date.now();
  const iso = (offsetMs) => new Date(now + offsetMs).toISOString();
  const H = 3_600_000;
  const kstTomorrow7 = (() => { const k = new Date(now + 9 * H + 24 * H); return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 7 - 9, 0)).toISOString(); })();
  const P = { 한강토끼: "00000000-0000-4000-8000-0000000000b1", 연남토끼: "00000000-0000-4000-8000-0000000000b2", 새벽솔: "00000000-0000-4000-8000-0000000000b3", 마포러너: "00000000-0000-4000-8000-0000000000b4" };
  const ROOM = "c-mangwondawnlivecrewx";
  const tables = {
    profiles: [{ user_id: me, nickname: "새벽러너" }, ...Object.entries(P).map(([nickname, user_id]) => ({ user_id, nickname }))],
    chat_rooms: [
      { id: ROOM, title: "망원 새벽 크루", kind: "crew", is_official: false, status: "open", owner_id: me, sido: "서울", region_code: "서울 마포구", description: "", rules: "", member_count: 4, recruit_deadline: null, close_at: null, pinned_message_id: null, created_at: iso(-10 * 24 * H) },
      { id: "o-seoul", title: "로봄 서울 러너", kind: "official", is_official: true, status: "open", owner_id: null, sido: "서울", region_code: null, description: "서울 공식 동네방", rules: "", member_count: 12, recruit_deadline: null, close_at: null, pinned_message_id: null, created_at: iso(-30 * 24 * H) },
    ],
    chat_members: [
      { room_id: ROOM, user_id: me, role: "leader", muted_until: null, last_read_at: null, joined_at: iso(-10 * 24 * H) },
      { room_id: ROOM, user_id: P.한강토끼, role: "member", muted_until: null, last_read_at: null, joined_at: iso(-9 * 24 * H) },
      { room_id: ROOM, user_id: P.연남토끼, role: "member", muted_until: null, last_read_at: null, joined_at: iso(-8 * 24 * H) },
      { room_id: ROOM, user_id: P.새벽솔, role: "co_leader", muted_until: null, last_read_at: null, joined_at: iso(-7 * 24 * H) },
    ],
    chat_messages: [
      { id: "m1", room_id: ROOM, sender_id: P.새벽솔, body: "내일 7시 망원나들목 앞이에요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-3 * H) },
      { id: "m2", room_id: ROOM, sender_id: P.한강토끼, body: "늦으면 (가림) 로 문자 주세요", sticker_id: null, masked: true, mask_kinds: ["phone"], status: "ACTIVE", created_at: iso(-2 * H) },
      { id: "m3", room_id: ROOM, sender_id: P.연남토끼, body: "장갑 챙길게요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-1 * H) },
    ],
    meet_places: [{ id: "p-mangwon", source: "robom", source_ref: "mangwon-hangang", name: "망원한강공원", category: "riverside", lat: 37.5546, lon: 126.8956, region_code: "서울 마포구", status: "ACTIVE" }],
    meetups: [
      { id: "u-next", host_id: P.새벽솔, room_id: ROOM, meet_place_id: "p-mangwon", region_code: "서울 마포구", title: "일요일 새벽 8K", description: "", starts_at: kstTomorrow7, distance_m: 8000, pace_label: "6:30", beginner_welcome: true, capacity: 15, going_count: 5, status: "recruiting", masked: false, attendance_checked_at: null },
      { id: "u-host", host_id: me, room_id: null, meet_place_id: "p-mangwon", region_code: "서울 마포구", title: "토요일 한강 10K", description: "", starts_at: iso(-3 * H), distance_m: 10000, pace_label: "6:00", beginner_welcome: false, capacity: 10, going_count: 3, status: "recruiting", masked: false, attendance_checked_at: null },
      { id: "u-done", host_id: P.마포러너, room_id: null, meet_place_id: "p-mangwon", region_code: "서울 마포구", title: "목요일 저녁 5K", description: "", starts_at: iso(-26 * H), distance_m: 5000, pace_label: "6:30", beginner_welcome: false, capacity: 12, going_count: 3, status: "completed", masked: false, attendance_checked_at: iso(-22 * H) },
    ],
    meetup_members: [
      { meetup_id: "u-next", user_id: me, is_host: false, status: "going" },
      { meetup_id: "u-host", user_id: me, is_host: true, status: "going" },
      { meetup_id: "u-host", user_id: P.한강토끼, is_host: false, status: "going" },
      { meetup_id: "u-host", user_id: P.연남토끼, is_host: false, status: "going" },
      { meetup_id: "u-done", user_id: P.마포러너, is_host: true, status: "attended" },
      { meetup_id: "u-done", user_id: me, is_host: false, status: "attended" },
      { meetup_id: "u-done", user_id: P.새벽솔, is_host: false, status: "attended" },
    ],
    meetup_praises: [],
    sanctions: [],
    appeals: [],
    stickers: [],
    chat_reports: [],
    blocks: [],
  };
  const ledger = [
    { id: 11, delta: -0.3, reason: "meetup_late_cancel", label: "늦은 취소", note: "수요일 퇴근 6K", day_key: iso(-5 * 24 * H).slice(0, 10), created_at: iso(-5 * 24 * H), appealable: true },
    { id: 10, delta: 0.2, reason: "meetup_attend", label: "정모 참석", note: "일요일 LSD", day_key: iso(-9 * 24 * H).slice(0, 10), created_at: iso(-9 * 24 * H), appealable: false },
  ];
  const calls = [];
  const listeners = [];
  const match = (row, [col, op, value]) => {
    const cell = row[col];
    if (op === "eq") return cell === value;
    if (op === "neq") return cell !== value;
    if (op === "in") return value.includes(cell);
    if (op === "is") return cell === value || (value === null && cell === undefined);
    if (op === "like") return new RegExp(`^${String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*")}$`).test(String(cell ?? ""));
    if (cell === null || cell === undefined) return false;
    return op === "gt" ? cell > value : op === "gte" ? cell >= value : op === "lt" ? cell < value : cell <= value;
  };
  let seq = 100;
  const ok = (data) => ({ data, error: null });
  const rpcs = {
    get_meet_eligibility: () => ok({ meet_age_ok: true, birth_year_set: true, needs_birthday_check: false, sanctioned: false, sanction_until: null, meetup_join_banned_until: null, temp: 36.8, level: 1, runs: 0, account_days: 20, is_premium: false, crew_conditions_on: false, meet_min_temp_on: false, limits: { crew_rooms_owned: { used: 1, limit: 1 }, chat_rooms: { used: 1, limit: 3 } }, can_create_room: false, room_blockers: ["LIMIT_CREW_ROOMS_OWNED"], can_open_meetup: true, meetup_blockers: [] }),
    get_my_temp_history: () => ok(ledger.map((line) => ({ ...line }))),
    get_running_temps: (args) => ok(args.p_users.map((user_id) => ({ user_id, temp: user_id === me ? 36.8 : 38.4 }))),
    get_room_events: () => ok([]),
    record_user_consent: () => ok(null),
    touch_room: (args) => { for (const row of tables.chat_members) if (row.room_id === args.p_room_id && row.user_id === me) row.last_read_at = new Date().toISOString(); return ok(null); },
    send_chat: (args) => {
      const body = args.p_body.replace(/01\d[-\s]?\d{3,4}[-\s]?\d{4}/g, "(가림)");
      const row = { id: `m${(seq += 1)}`, room_id: args.p_room_id, sender_id: me, body, sticker_id: null, masked: body !== args.p_body, mask_kinds: body !== args.p_body ? ["phone"] : [], status: "ACTIVE", created_at: new Date().toISOString() };
      tables.chat_messages.push(row);
      return ok({ id: row.id, body, masked: row.masked, mask_kinds: row.mask_kinds, warning: row.masked ? "연락처는 톡방 안에서만" : null });
    },
    send_sticker: (args) => { const row = { id: `m${(seq += 1)}`, room_id: args.p_room_id, sender_id: me, body: "[이모티콘]", sticker_id: args.p_sticker_id, masked: false, mask_kinds: [], status: "ACTIVE", created_at: new Date().toISOString() }; tables.chat_messages.push(row); return ok({ id: row.id, sticker_id: args.p_sticker_id }); },
    confirm_meetup_attendance: (args) => {
      const meetup = tables.meetups.find((row) => row.id === args.p_meetup_id);
      for (const row of tables.meetup_members) if (row.meetup_id === meetup.id) row.status = row.is_host || args.p_attended.includes(row.user_id) ? "attended" : args.p_no_show.includes(row.user_id) ? "no_show" : row.status;
      meetup.status = "completed";
      meetup.attendance_checked_at = new Date().toISOString();
      return ok({ attended: 1 + args.p_attended.length, no_show: args.p_no_show.length, temp_counted: 1 + args.p_attended.length >= 3 });
    },
    praise_runner: (args) => { tables.meetup_praises.push({ meetup_id: args.p_meetup_id, giver_id: me, receiver_id: args.p_receiver, categories: args.p_categories }); return ok({ saved: true, temp_counted: true }); },
    appeal_temp_change: (args) => { const line = ledger.find((item) => item.id === args.p_ledger_id); if (line) line.appealable = false; return ok("ap-1"); },
    request_meet_place: () => ok("req-1"),
    create_meetup: (args) => { const id = `u-${(seq += 1)}`; tables.meetups.push({ id, host_id: me, room_id: null, meet_place_id: args.p_meet_place_id, region_code: "서울 마포구", title: args.p_title, description: args.p_description, starts_at: args.p_starts_at, distance_m: args.p_distance_m, pace_label: args.p_pace_label, beginner_welcome: args.p_beginner_welcome, capacity: args.p_capacity, going_count: 1, status: "recruiting", masked: false, attendance_checked_at: null }); tables.meetup_members.push({ meetup_id: id, user_id: me, is_host: true, status: "going" }); return ok({ meetup_id: id, status: "recruiting", masked: false }); },
    join_meetup: (args) => { tables.meetup_members.push({ meetup_id: args.p_meetup_id, user_id: me, is_host: false, status: "going" }); const m = tables.meetups.find((row) => row.id === args.p_meetup_id); m.going_count += 1; return ok({ meetup_id: m.id, going_count: m.going_count }); },
    leave_meetup: (args) => { const row = tables.meetup_members.find((item) => item.meetup_id === args.p_meetup_id && item.user_id === me); if (row) row.status = "cancelled"; const m = tables.meetups.find((item) => item.id === args.p_meetup_id); m.going_count -= 1; return ok({ left: true, late: false, going_count: m.going_count }); },
  };
  window.__liveCalls = calls;
  window.__liveEmit = (row) => listeners.forEach((listener) => listener(row));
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
    listen(name, spec, onRow, onStatus) { listeners.push(onRow); onStatus?.("SUBSCRIBED"); return () => { const i = listeners.indexOf(onRow); if (i >= 0) listeners.splice(i, 1); }; },
  };
}

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
const calls = (page, name) => page.evaluate((fn) => window.__liveCalls.filter((call) => call.rpc === fn).map((call) => call.args), name);

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withMember(width, height, run, seed = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(ctx);
  await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true }, ...seed });
  await ctx.addInitScript(installFakeLiveDb, ME);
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
async function open(page, path, ready) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForSelector(ready, { timeout: 20_000 });
}

try {
  for (const [width, height] of [[1440, 1000], [834, 1112], [390, 844]]) {
    // ── 모임 ──
    await withMember(width, height, async (page) => {
      await open(page, "/meet/", ".mb-live .mt-sts");
      const body = await page.locator("main").innerText();
      assert.doesNotMatch(body, /미리 보기 화면|피리/, `${width}: 회원 화면에 미리 보기 상태·예시 러너 없음`);
      await page.locator(".mf-list .mf-card", { hasText: "일요일 새벽 8K" }).waitFor();
      assert.match(await page.locator(".mf-list").innerText(), /일요일 새벽 8K/, `${width}: 정모 찾기 목록(서버)`);
      assert.match(await page.locator(".mt-rooms").innerText(), /망원 새벽 크루/, `${width}: 내 톡방(서버)`);
      assert.equal((await page.locator(".mt-rooms .mt-badge").first().innerText()).trim(), "3", `${width}: 안 읽은 수`);
      // 출석 확인(연 사람): 둘 다 고르기 전에는 저장 잠김
      const attend = page.locator('.mt-stc[data-kind="attend"]');
      const save = attend.locator(".ui-btn");
      assert.equal(await save.isDisabled(), true, `${width}: 다 고르기 전 저장 잠김`);
      await attend.getByRole("group", { name: "한강토끼 출석" }).getByRole("button", { name: "참석" }).click();
      await attend.getByRole("group", { name: "연남토끼 출석" }).getByRole("button", { name: "노쇼" }).click();
      assert.match(await save.innerText(), /참석 2명/);
      await save.click();
      await page.waitForFunction(() => window.__liveCalls.some((call) => call.rpc === "confirm_meetup_attendance"));
      assert.deepEqual(await calls(page, "confirm_meetup_attendance"), [{ p_meetup_id: "u-host", p_attended: ["00000000-0000-4000-8000-0000000000b1"], p_no_show: ["00000000-0000-4000-8000-0000000000b2"] }]);
      await page.waitForSelector('.mt-stc[data-kind="attend"]', { state: "detached" });
      // 함께 뛴 사람 칭찬: 칩 하나 = 바로 보냄, +0.1, 그 사람 칩 잠김
      const praise = page.locator('.mt-stc[data-kind="praise"]');
      const sol = praise.locator(".mt-prr", { hasText: "새벽솔" });
      await sol.getByRole("button", { name: "친절함" }).click();
      await sol.locator('.mt-pch[aria-pressed="true"]').waitFor();
      assert.equal((await sol.locator(".mt-pplus").innerText()).trim(), "+0.1", `${width}: +0.1`);
      assert.equal(await sol.getByRole("button", { name: "길 안내" }).isDisabled(), true, `${width}: 한 사람 1번`);
      assert.deepEqual((await calls(page, "praise_runner")).at(-1), { p_meetup_id: "u-done", p_receiver: "00000000-0000-4000-8000-0000000000b3", p_categories: ["kind"] });
      // 온도 이의 신청(내린 줄)
      await page.locator(".mt-why-ap").first().click();
      const appeal = page.locator("dialog[open]", { hasText: "온도 이의 신청" });
      await appeal.waitFor();
      await appeal.locator("textarea").fill("그날은 출발 3시간 전에 취소했어요");
      await appeal.getByRole("button", { name: "보내기" }).click();
      await appeal.waitFor({ state: "detached" }).catch(() => appeal.waitFor({ state: "hidden" }));
      assert.deepEqual(await calls(page, "appeal_temp_change"), [{ p_ledger_id: 11, p_body: "그날은 출발 3시간 전에 취소했어요" }]);
      assert.equal(await noOverflow(page), true, `${width}: 모임 가로 넘침`);
      await axe(page, `회원 모임 ${width}`);
      // 정모 열기(⑲ 19-M1 1단계 = 핀): 찾기 칸에서 로봄 장소 → 핀이 그 자리 · 이름 채움 → [다음] → 열기.
      // 서버에 create_meetup_at 이 아직 없으면(이 가짜 창구) 핀 300m 안 로봄 장소로 옛 create_meetup — 서버 장소 id 로 열림.
      await page.getByRole("button", { name: "정모 열기" }).first().click();
      const create = page.locator("dialog[open]", { hasText: "정모 열기" });
      await create.locator(".mc1 .pp-map").waitFor();
      await create.getByRole("textbox", { name: /로봄 코스 · 장소 이름 찾기/ }).fill("망원");
      await create.getByRole("option", { name: /망원한강공원/ }).first().click();
      assert.equal(await create.getByLabel("장소 이름", { exact: true }).inputValue(), "망원한강공원", `${width}: 로봄 장소 이름 채움`);
      await create.locator(".mc1-next").click();
      await create.locator('button[type="submit"]').click();
      await page.waitForFunction(() => window.__liveCalls.some((call) => call.rpc === "create_meetup"));
      assert.equal((await calls(page, "create_meetup_at")).length, 1, `${width}: 핀 정모 열기 먼저 부름`);
      const made = (await calls(page, "create_meetup"))[0];
      assert.equal(made.p_meet_place_id, "p-mangwon", `${width}: 로봄 장소 id → 서버 장소`);
      assert.match(made.p_starts_at, /^\d{4}-\d{2}-\d{2}T07:00:00\+09:00$/);
    });

    // ── 톡방 ──
    await withMember(width, height, async (page) => {
      // 톡방 목록(§55): 방마다 줄 하나 · 안 읽은 수. 방은 따로 뜨는 창 주소(/meet/chat/room/?room=)로 연다.
      await open(page, "/meet/chat/", ".mb-live .mc-roombtn");
      const roomButton = page.locator(".mc-roombtn", { hasText: "망원 새벽 크루" });
      assert.equal((await roomButton.locator(".mt-badge").innerText()).trim(), "3", `${width}: 안 읽은 수 3`);
      assert.match(await roomButton.getAttribute("href"), /^\/meet\/chat\/room\/\?room=c-mangwondawnlivecrewx$/, `${width}: 방 창 주소`);
      await axe(page, `회원 톡방 목록 ${width}`);
      await open(page, await roomButton.getAttribute("href"), ".mb-live .mc-log");
      const log = page.locator(".mc-log");
      await log.getByText("장갑 챙길게요").waitFor();
      assert.match(await log.innerText(), /전화번호 가림/, `${width}: 서버가 가린 말`);
      await page.waitForFunction(() => window.__liveCalls.some((call) => call.rpc === "touch_room"));
      await page.locator("#mc-input").fill("늦으면 010-1111-2222 로 연락");
      await page.locator(".mc-send").click();
      await page.locator(".mc-warn", { hasText: "연락처는 톡방 안에서만" }).waitFor();
      assert.doesNotMatch(await log.innerText(), /1111-2222/, `${width}: 보낸 말도 가림`);
      await page.evaluate(() => window.__liveEmit({ id: "rt-1", room_id: "c-mangwondawnlivecrewx", sender_id: "00000000-0000-4000-8000-0000000000b4", body: "실시간으로 왔어요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: new Date().toISOString() }));
      await log.getByText("실시간으로 왔어요").waitFor();
      // 이모티콘: 한 번 = 미리 보기(안 보냄), 한 번 더 = 보내기.
      await page.locator(".mc-emo").click();
      await page.locator(".mt-picker-grid button").first().click();
      await page.locator(".mc-stpick").waitFor();
      assert.equal((await calls(page, "send_sticker")).length, 0, `${width}: 한 번으로는 안 보냄`);
      await page.locator(".mt-picker-grid button").first().click();
      await page.waitForFunction(() => window.__liveCalls.some((call) => call.rpc === "send_sticker"));
      assert.equal((await calls(page, "send_sticker")).length, 1, `${width}: 딱 1개`);
      assert.deepEqual((await calls(page, "send_sticker"))[0], { p_room_id: "c-mangwondawnlivecrewx", p_sticker_id: "shoe-01" });
      assert.equal(await noOverflow(page), true, `${width}: 톡방 가로 넘침`);
      await axe(page, `회원 톡방 ${width}`);
    });
  }

  // ── 내 동네가 부산 해운대구인 회원(QA 9): 머리줄·정모 열기 장소·추천 톡방이 내 동네 기준 ──
  await withMember(1280, 900, async (page) => {
    await open(page, "/meet/", ".mb-live .mf-list");
    assert.match(await page.locator(".mf-base").innerText(), /해운대구/, "맨 위 기준 칩 = 회원 동네(§55)");
    const mapo = page.locator(".mf-list .mf-card", { hasText: "일요일 새벽 8K" });
    await mapo.waitFor();
    assert.ok(Number((await mapo.locator(".mf-where b").innerText()).replace(/km$/, "")) > 200, "마포 정모는 멀리(가까운 순 뒤)");
    await page.getByRole("button", { name: "정모 열기" }).first().click();
    const create = page.locator("dialog[open]", { hasText: "정모 열기" });
    await create.locator(".mc1 .pp-map").waitFor();
    // 첫 핀 = 내 동네(해운대구) 가운데 → 찾기 결과도 가까운 순: 해운대구 장소가 마포보다 먼저
    await create.getByRole("textbox", { name: /로봄 코스 · 장소 이름 찾기/ }).fill("공원");
    const first = (await create.getByRole("option").first().innerText()).trim();
    assert.match(first, /부산|해운대|APEC|대천|동백|수영|송정/, `해운대구 장소 먼저: ${first}`);
    await page.keyboard.press("Escape");
    await settled(page);
    await open(page, "/meet/chat/", ".mb-live .mc-list");
    assert.match(await page.locator(".mt-where").innerText(), /부산 해운대구\s*기준/, "톡방 맨 위 내 동네");
    await page.locator('.mc-tabs button:has-text("방 찾기")').click();
    assert.match(await page.locator(".mc-sec-head", { hasText: "내 주변" }).innerText(), /부산 해운대구 기준 · 가까운 순/, "내 주변 방 머리 내 동네");
    assert.equal(await page.locator('.mc-sido .mt-fchip[aria-pressed="true"]').innerText().then((t) => t.replace(/\s*\d+$/, "").trim()), "부산", "전국 칩은 내 시·도부터");
  }, { regionLabel: "부산 해운대구" });

  // ── 회원에게 예시 러너(피리) 자료가 내 것처럼 보이지 않음(QA 2): 훈련 · 프리미엄 · 설정 ──
  await withMember(1440, 1000, async (page) => {
    // 훈련(12/20 다섯째 판): 회원에게도 손님에게도 예시 러너가 없고, 기록을 안 넣었으면 기록 줄은 숫자 없이 [정하기]이고 고르는 칸이 펼쳐져 있어요(지어낸 기록 없음).
    await open(page, "/train/", 'section[aria-label="내 기록"]');
    const record = page.locator('section[aria-label="내 기록"]');
    const train = await page.locator("main").innerText();
    assert.doesNotMatch(train, /Lv\.23|10K 50분 깨기|4\/10주|피리|오늘 플랜/, "훈련: 예시 러너 값 없음");
    assert.equal(await record.getByRole("button", { name: "정하기", exact: true }).count(), 1, "훈련: 기록을 안 넣은 회원은 [정하기]");
    assert.doesNotMatch(await record.locator(".tw-rec-line").innerText(), /\d|하프|풀코스|남음/, "훈련: 지어낸 기록 없음");
    assert.equal(await record.getByRole("button", { name: "지금 기록 늘리기", exact: true }).count(), 1, "훈련: 기록을 정하는 칸이 펼쳐져 있음");
    // ㉒ §65-3: open 단계에는 /premium/ 화면이 없다(곧바로 넘김). paid 로 구우면 예전 그대로 본다.
    if (premiumVisible) {
      await open(page, "/premium/", "#pm-perks-title");
      assert.doesNotMatch(await page.locator("main").innerText(), /안중근/, "프리미엄: 예시 러너 대회 없음");
    }
    await open(page, "/settings/#account", "#st-account");
    // 닉네임은 이제 "웹에서 바꾸기" 칸(§15-24)의 입력값으로 보인다 → 그 칸이 내 닉네임인지 본다
    await page.waitForFunction(() => document.querySelector("#st-account #st-nick")?.value === "새벽러너");
    const settings = await page.locator(".st").innerText();
    assert.doesNotMatch(settings, /예시 러너|피리|1994년/, "설정: 예시 러너 값 없음");
    await axe(page, "회원 설정 계정");
  });

  // ── 내 정보: 내 목표 · 모임에서 보이는 나 ──
  await withMember(1440, 1000, async (page) => {
    await open(page, "/me/", ".mb-view .mb-temp .mt-temp");
    assert.match(await page.locator("#mb-goals-h").innerText(), /내 목표/);
    await page.getByRole("button", { name: /왜 바뀌었나/ }).click();
    assert.match(await page.locator("#mb-why-list").innerText(), /늦은 취소/);
    assert.equal(await page.locator(".mb-why-ap").count(), 1, "내린 줄에만 이의 신청");
    await axe(page, "회원 내 정보");
  });

  console.log("live e2e (가짜 로그인 + 가짜 서버): 모임·톡방 1440·834·390 · 정모 상태(출석 확인·칭찬 +0.1) · 온도 이의 신청 · 정모 열기 핀 · 로봄 장소 찾기 · 안 읽은 수 · 가림 · 실시간 · 이모티콘 id · 내 정보 — 통과");
} finally {
  await browser.close();
  server?.close?.();
}
