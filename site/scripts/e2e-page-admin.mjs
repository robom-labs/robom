// 모임·톡방 남은 회원 화면(v24_meet_admin)과 운영 화면을 가짜 로그인 + 가짜 서버 창구로 확인한다(보드 PcTop · PcChat 4~6 · PcMeet 4 · PcAdmin).
// 본다: 알림 패널(회원 · 손님 미리 보기) · 톡방 정보 편집 · 내보낸 사람 · 해제 · 방장 활동 기록 · 방장 행동 신고(+ 알림에서 바로) · 장소 요청 핀 고르기 ·
//       /admin/ (운영자 · 운영자 아님 · 손님) 장소 요청 승인·거절 · 신고 결정 · 제재 풀기 · 한도 · 스위치.
// 폭 1024·1280·1440·1920 에서 새 화면마다 글자 맞춤(fitcheck, 도구 파일이 있으면) 0 · 가로 넘침 0 · 접근성(axe) 0 · 콘솔 오류 0.
// 먼저 build + prerender(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const { MEET_PIN_ANYWHERE_ON } = await import("../lib/site.ts");

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_ADMIN_PORT ?? 4198);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const FITCHECK_JS = process.env.FITCHECK_JS ?? "/Volumes/러닝봄작업/robom-site-work/tools/fitcheck.js";
const fitSource = existsSync(FITCHECK_JS) ? await readFile(FITCHECK_JS, "utf8") : null;
if (!fitSource) console.log(`(fitcheck.js 없음: ${FITCHECK_JS} — 글자 맞춤 검사는 건너뜀)`);
const ME = "00000000-0000-4000-8000-00000000a11c";
const KICK_ID = "6f0c1d2e-0000-4000-8000-00000000a001";

/** 브라우저 안 가짜 서버 창구(바깥 변수 안 씀). opts.admin = is_admin 값. */
function installFakeDb({ me, admin, kick: KICK }) {
  const now = Date.now();
  const H = 3_600_000;
  const iso = (ms) => new Date(now + ms).toISOString();
  const P = { 한결: "00000000-0000-4000-8000-0000000000b1", 연남토끼: "00000000-0000-4000-8000-0000000000b2", 새벽솔: "00000000-0000-4000-8000-0000000000b3" };
  const ROOM = "c-mangwondawnadmincrew";
  const tables = {
    profiles: [{ user_id: me, nickname: "새벽러너" }, ...Object.entries(P).map(([nickname, user_id]) => ({ user_id, nickname }))],
    chat_rooms: [{ id: ROOM, title: "망원 새벽 크루", kind: "crew", is_official: false, status: "open", owner_id: me, sido: "서울", region_code: "서울 마포구", description: "토요일 새벽 6시", rules: "정모 10분 전 도착", member_count: 4, recruit_deadline: null, close_at: null, pinned_message_id: null, created_at: iso(-10 * 24 * H), pace_label: "6:30" }],
    chat_members: [
      { room_id: ROOM, user_id: me, role: "leader", muted_until: null, last_read_at: iso(0), joined_at: iso(-10 * 24 * H) },
      { room_id: ROOM, user_id: P.한결, role: "co_leader", muted_until: null, last_read_at: null, joined_at: iso(-9 * 24 * H) },
      { room_id: ROOM, user_id: P.연남토끼, role: "member", muted_until: null, last_read_at: null, joined_at: iso(-8 * 24 * H) },
      { room_id: ROOM, user_id: P.새벽솔, role: "member", muted_until: null, last_read_at: null, joined_at: iso(-7 * 24 * H) },
    ],
    chat_messages: [{ id: "m1", room_id: ROOM, sender_id: P.한결, body: "내일 7시 망원나들목 앞", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-2 * H) }],
    meet_places: [{ id: "00000000-0000-4000-8000-00000000a001", source: "robom", source_ref: "mangwon-hangang", name: "망원한강공원", category: "riverside", lat: 37.5546, lon: 126.8956, region_code: "서울 마포구", status: "ACTIVE" }],
    meetups: [], meetup_members: [], meetup_praises: [], sanctions: [], appeals: [], stickers: [], chat_reports: [], blocks: [],
    plan_limits: [{ key: "chat_rooms", label: "톡방 참여", free_limit: 3, pass_limit: 30 }, { key: "crew_rooms_owned", label: "크루방 운영", free_limit: 1, pass_limit: 5 }, { key: "place_requests_pending", label: "장소 요청 대기", free_limit: 2, pass_limit: 5 }],
    feature_flags: [{ key: "crew.create_conditions", enabled: false }, { key: "meet.create_min_temp", enabled: false }, { key: "meet.legacy_rooms_enforce", enabled: false }],
  };
  const notes = [
    { id: 3, kind: "room_member_joined", ref_id: ROOM, payload: { title: "망원 새벽 크루", nickname: "새벽솔", members: 4 }, created_at: iso(-1 * H), read_at: null },
    { id: 2, kind: "meetup_reminder", ref_id: "u-1", payload: { title: "토요 새벽런", starts_at: iso(20 * H), place: "망원한강공원" }, created_at: iso(-3 * H), read_at: null },
    { id: 1, kind: "place_request_result", ref_id: "r-0", payload: { approved: true, name: "성미산 둘레길" }, created_at: iso(-30 * H), read_at: iso(-20 * H) },
  ];
  const bans = [
    { user_id: "00000000-0000-4000-8000-0000000000c1", nickname: "러닝마켓", reason: "ad", banned_by_nickname: "새벽러너", banned_by_role: "leader", created_at: iso(-22 * H), lifted_at: null, lifted_by_nickname: null },
    { user_id: "00000000-0000-4000-8000-0000000000c2", nickname: "늦잠러너", reason: "rule_violation", banned_by_nickname: "한결", banned_by_role: "co_leader", created_at: iso(-200 * H), lifted_at: iso(-100 * H), lifted_by_nickname: "새벽러너" },
  ];
  const log = [
    { id: KICK, action: "kick", actor_nickname: "새벽러너", actor_role: "leader", target_nickname: "러닝마켓", reason: "ad", detail: null, created_at: iso(-22 * H), reportable: false, reported: false },
    { id: "00000000-0000-4000-8000-00000000a002", action: "mute", actor_nickname: "한결", actor_role: "co_leader", target_nickname: "연남토끼", reason: "도배", detail: "1d", created_at: iso(-46 * H), reportable: true, reported: false },
    { id: "00000000-0000-4000-8000-00000000a003", action: "edit_info", actor_nickname: "새벽러너", actor_role: "leader", target_nickname: null, reason: null, detail: "소개 · 페이스 조", created_at: iso(-70 * H), reportable: false, reported: false },
    { id: "00000000-0000-4000-8000-00000000a004", action: "pin", actor_nickname: "한결", actor_role: "co_leader", target_nickname: null, reason: null, detail: null, created_at: iso(-90 * H), reportable: true, reported: false },
  ];
  const requests = [
    { id: "r-1", name: "성미산 둘레길 입구", category: "park", lat: 37.5663, lon: 126.9104, region_code: "서울 마포구", note: "정문 앞 광장", source_url: "https://map.naver.com/p/entry/place/1", status: "PENDING", user_id: P.새벽솔, nickname: "새벽솔", user_pending: 2, created_at: iso(-5 * H), decided_at: null, decision_note: null, meet_place_id: null },
    { id: "r-2", name: "우리 아파트 앞 공터", category: "plaza", lat: 37.56, lon: 126.9, region_code: "서울 마포구", note: "", source_url: null, status: "PENDING", user_id: P.새벽솔, nickname: "새벽솔", user_pending: 2, created_at: iso(-4 * H), decided_at: null, decision_note: null, meet_place_id: null },
  ];
  const reports = [
    { target_type: "CHAT", target_id: "00000000-0000-4000-8000-00000000f001", reason: "회비·입금 요구 의심", priority: 10, report_count: 1, created_at: iso(-2 * H), room_id: ROOM, room_title: "망원 새벽 크루", target_user_id: P.연남토끼, target_nickname: "연남토끼", preview: "정모 전에 회비 1만원 (가림) 으로 먼저", status: "ACTIVE" },
    { target_type: "ROOM_ACTION", target_id: KICK, reason: "방장 권한 남용 신고", priority: 5, report_count: 1, created_at: iso(-20 * H), room_id: ROOM, room_title: "망원 새벽 크루", target_user_id: me, target_nickname: "새벽러너", preview: "kick · ad", status: "OPEN" },
    { target_type: "PROFILE", target_id: P.한결, reason: "연락처 요구", priority: 0, report_count: 1, created_at: iso(-30 * H), room_id: null, room_title: null, target_user_id: P.한결, target_nickname: "한결", preview: "", status: "OPEN" },
  ];
  const sanctions = [
    { id: "s-1", user_id: "00000000-0000-4000-8000-0000000000c1", nickname: "러닝마켓", stage: 3, reason: "욕설·비하", starts_at: iso(-24 * H), ends_at: iso(6 * 24 * H), lifted_at: null, lift_reason: null, appeal_id: "ap-1", appeal_status: "OPEN", appeal_body: "상대가 먼저 욕을 했어요. 기간을 줄여 주세요." },
    { id: "s-2", user_id: P.한결, nickname: "한결", stage: 0, reason: "연락처 요구", starts_at: iso(-48 * H), ends_at: iso(-48 * H), lifted_at: null, lift_reason: null, appeal_id: null, appeal_status: null, appeal_body: null },
  ];
  const calls = [];
  const ok = (data) => ({ data, error: null });
  const match = (row, { col, op, value }) => {
    const cell = row[col];
    if (op === "eq") return cell === value;
    if (op === "neq") return cell !== value;
    if (op === "in") return value.includes(cell);
    if (op === "is") return cell === value || (value === null && cell === undefined);
    if (op === "like") return new RegExp(`^${String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*")}$`).test(String(cell ?? ""));
    if (cell === null || cell === undefined) return false;
    return op === "gt" ? cell > value : op === "gte" ? cell >= value : op === "lt" ? cell < value : cell <= value;
  };
  const rpcs = {
    is_admin: () => ok(admin),
    get_meet_eligibility: () => ok({ meet_age_ok: true, birth_year_set: true, needs_birthday_check: false, sanctioned: false, temp: 37.2, level: 3, runs: 4, account_days: 30, is_premium: false, crew_conditions_on: false, meet_min_temp_on: false, limits: { crew_rooms_owned: { used: 1, limit: 1 }, chat_rooms: { used: 1, limit: 3 }, meetups_hosting: { used: 0, limit: 2 }, place_requests_pending: { used: 0, limit: 2 } }, can_create_room: false, room_blockers: ["LIMIT_CREW_ROOMS_OWNED"], can_open_meetup: true, meetup_blockers: [] }),
    get_my_temp_history: () => ok([]),
    get_running_temps: (args) => ok(args.p_users.map((user_id) => ({ user_id, temp: 37.4 }))),
    get_room_events: () => ok([]),
    touch_room: () => ok(null),
    record_user_consent: () => ok(null),
    list_my_notifications: () => ok(notes.map((note) => ({ ...note }))),
    count_my_unread_notifications: () => ok(notes.filter((note) => !note.read_at).length),
    mark_meet_notifications_read: (args) => { let n = 0; for (const note of notes) if (args.p_ids.includes(note.id) && !note.read_at) { note.read_at = new Date().toISOString(); n += 1; } return ok(n); },
    mark_all_meet_notifications_read: () => { let n = 0; for (const note of notes) if (!note.read_at) { note.read_at = new Date().toISOString(); n += 1; } return ok(n); },
    update_room_settings: (args) => {
      const room = tables.chat_rooms[0];
      const description = args.p_description.replace(/01\d[-\s]?\d{3,4}[-\s]?\d{4}/g, "(가림)");
      Object.assign(room, { title: args.p_title, description, rules: args.p_rules.join("\n"), pace_label: args.p_pace_label, region_code: args.p_region_code });
      return ok({ changed: ["소개", "페이스 조", "규칙"], masked: description !== args.p_description, mask_kinds: description !== args.p_description ? ["phone"] : [] });
    },
    list_room_bans: () => ok(bans.map((ban) => ({ ...ban }))),
    lift_room_ban: (args) => { const ban = bans.find((row) => row.user_id === args.p_user); ban.lifted_at = new Date().toISOString(); ban.lifted_by_nickname = "새벽러너"; return ok(null); },
    get_room_action_log: () => ok(log.map((line) => ({ ...line }))),
    report_room_action: (args) => { const line = log.find((row) => row.id === args.p_action_id); if (line) { line.reported = true; line.reportable = false; } return ok("rep-1"); },
    request_meet_place: () => ok("req-9"),
    create_meetup_at: (args) => ok({ meetup_id: "u-at", status: "recruiting", region_code: args.p.region_code ?? "서울 마포구" }),
    admin_list_place_requests: (args) => ok(requests.filter((row) => row.status === args.p_status).map((row) => ({ ...row }))),
    admin_approve_place_request: (args) => { const row = requests.find((item) => item.id === args.p_request_id); row.status = "APPROVED"; return ok("place-new"); },
    admin_reject_place_request: (args) => { const row = requests.find((item) => item.id === args.p_request_id); row.status = "REJECTED"; row.decision_note = args.p_reason; return ok(null); },
    admin_report_queue: () => ok(reports.map((row) => ({ ...row }))),
    admin_decide_report: (args) => { const i = reports.findIndex((row) => row.target_id === args.p_target_id); reports.splice(i, 1); return ok({ decision: args.p_confirm ? "ACTIONED" : "DISMISSED", sanction_id: args.p_stage !== null ? "s-new" : null }); },
    admin_list_sanctions: () => ok(sanctions.filter((row) => !row.lifted_at).map((row) => ({ ...row }))),
    admin_lift_sanction: (args) => { sanctions.find((row) => row.id === args.p_sanction_id).lifted_at = new Date().toISOString(); return ok(null); },
    admin_decide_appeal: (args) => { const row = sanctions.find((item) => item.appeal_id === args.p_appeal_id); row.appeal_status = args.p_accept ? "ACCEPTED" : "REJECTED"; if (args.p_accept) row.lifted_at = new Date().toISOString(); return ok(null); },
    admin_set_plan_limit: (args) => { const row = tables.plan_limits.find((item) => item.key === args.p_key); row.free_limit = args.p_free; row.pass_limit = args.p_pass; return ok(null); },
    admin_set_flag: (args) => { tables.feature_flags.find((item) => item.key === args.p_key).enabled = args.p_enabled; return ok(null); },
  };
  window.__liveCalls = calls;
  window.__robomLiveDb = {
    async rpc(fn, args = {}) { calls.push({ rpc: fn, args }); return (rpcs[fn] ?? (() => ok(null)))(args); },
    async query(table, spec) {
      calls.push({ from: table, filters: spec.filters ?? [] });
      let rows = (tables[table] ?? []).filter((row) => (spec.filters ?? []).every((filter) => match(row, filter)));
      if (spec.order) rows = [...rows].sort((a, b) => (a[spec.order.col] < b[spec.order.col] ? -1 : a[spec.order.col] > b[spec.order.col] ? 1 : 0) * (spec.order.ascending ? 1 : -1));
      if (spec.limit) rows = rows.slice(0, spec.limit);
      return ok(rows.map((row) => ({ ...row })));
    },
    async insert(table, row) { calls.push({ insert: table, row }); return ok(null); },
    listen(name, spec, onRow, onStatus) { onStatus?.("SUBSCRIBED"); return () => {}; },
  };
}

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
/** 새 화면 하나(선택자)의 글자 맞춤 검사(도구 fitcheck.js). 0 이어야 한다. */
async function fit(page, selector, name) {
  if (!fitSource) return;
  const issues = await page.evaluate(({ src, sel }) => { if (!window.__fitcheck) (0, eval)(src); const root = document.querySelector(sel); return root ? window.__fitcheck(root) : [{ kind: "missing", text: sel }]; }, { src: fitSource, sel: selector });
  if (process.env.FIT_SOFT && issues.length) { console.log(`FIT ${name}: ${JSON.stringify(issues.slice(0, 8))}`); return; }
  assert.deepEqual(issues, [], `${name} 글자 맞춤: ${JSON.stringify(issues.slice(0, 5))}`);
}
const calls = (page, name) => page.evaluate((fn) => window.__liveCalls.filter((call) => call.rpc === fn).map((call) => call.args), name);
const waitCall = (page, name) => page.waitForFunction((fn) => window.__liveCalls.some((call) => call.rpc === fn), name);

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withPage(width, height, run, { member = true, admin = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(ctx);
  if (member) {
    await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } });
    await ctx.addInitScript(installFakeDb, { me: ME, admin, kick: KICK_ID });
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  try { await run(page); } finally { await ctx.close(); }
  assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
}
/** 방 정보(참여자) 열기: 시안 2판 MeetC 는 머리줄 ⋯ → 「참여자」, 몰래 모드 머리줄은 「정보」 단추. */
async function openInfo(page) {
  const dots = page.locator(".t3k-dots").first();
  if (await dots.isVisible()) { await dots.click(); await page.locator('.t3k-sheet-row:has-text("참여자")').click(); }
  else await page.locator(".mc-infobtn").first().click();
}
async function open(page, path, ready) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForSelector(ready, { timeout: 20_000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
}
const dialog = (page, text) => page.locator("dialog[open]", { hasText: text });

try {
  // ── 회원: 알림 패널 · 톡방 방장 화면 (4폭) ──
  for (const [width, height] of [[1024, 900], [1280, 900], [1440, 1000], [1920, 1080]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/chat/", ".mb-live .t3k-row-in");
      // 알림 패널: 안 읽은 점 → 열기 → 모두 읽음
      await page.locator(".nb-dot").waitFor();
      await page.locator(".sh-bell").click();
      const panel = page.locator(".nb-panel");
      await panel.getByText("새 멤버 · 새벽솔님").waitFor();
      assert.match(await panel.innerText(), /새 알림 2/);
      assert.match(await panel.innerText(), /장소 요청 승인 · 성미산 둘레길/);
      await fit(page, ".nb-panel", `알림 패널 ${width}`);
      if (width === 1440) await axe(page, "알림 패널");
      await panel.getByRole("button", { name: "정모" }).click();
      assert.doesNotMatch(await panel.locator(".nb-list").innerText(), /새 멤버/, `${width}: 정모 칸만`);
      await panel.getByRole("button", { name: "모두 읽음" }).click();
      await waitCall(page, "mark_all_meet_notifications_read");
      await page.locator(".nb-dot").waitFor({ state: "detached" });
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });

      // 방 창 열기(§55, 따로 뜨는 창 주소) → 방 정보 서랍("정보" 버튼)
      await open(page, await page.locator(".t3k-row-in", { hasText: "망원 새벽 크루" }).getAttribute("href"), ".mb-live .t3k-dots");
      const infoButton = page.locator(".t3k-dots, .mc-infobtn").first();
      if (await infoButton.isVisible()) await openInfo(page);
      const info = page.locator("#mc-info");
      await info.getByRole("heading", { name: "방장 활동 기록" }).waitFor();
      assert.match(await info.innerText(), /정모 10분 전 도착/, `${width}: 방 규칙 3줄 보임`);
      // 좁은 폭의 방 정보는 화면 높이에 붙은 서랍(안에서 스크롤)이라, 다 보이게 창을 잠깐 키워서 잰다.
      await page.setViewportSize({ width, height: 2600 });
      await fit(page, "#mc-info", `방 정보 ${width}`);
      await page.setViewportSize({ width, height });

      // 톡방 정보 편집(방장)
      await info.getByRole("button", { name: "정보 편집" }).click();
      const settings = dialog(page, "톡방 정보 편집");
      await settings.waitFor();
      await settings.getByLabel(/소개/).fill("토요일 새벽 6시 · 문의 010-1234-5678");
      await settings.locator(".rt-warn").waitFor();
      await settings.getByRole("radio", { name: "7:00" }).click();
      await settings.getByLabel("규칙 2줄").fill("페이스 조 지키기");
      await fit(page, "dialog[open]", `정보 편집 ${width}`);
      if (width === 1440) await axe(page, "정보 편집");
      await settings.getByRole("button", { name: "저장" }).click();
      await waitCall(page, "update_room_settings");
      const saved = (await calls(page, "update_room_settings"))[0];
      assert.deepEqual({ ...saved, p_description: undefined }, { p_room_id: "c-mangwondawnadmincrew", p_title: "망원 새벽 크루", p_description: undefined, p_region_code: "서울 마포구", p_pace_label: "7:00", p_rules: ["정모 10분 전 도착", "페이스 조 지키기"] });
      await settings.waitFor({ state: "detached" }).catch(() => settings.waitFor({ state: "hidden" }));

      // 내보낸 사람 · 해제
      if (await infoButton.isVisible() && !(await info.isVisible())) await openInfo(page);
      await info.getByRole("button", { name: "내보낸 사람" }).click();
      const bans = dialog(page, "내보낸 사람");
      await bans.getByText("러닝마켓").waitFor();
      assert.match(await bans.innerText(), /해제함/);
      await fit(page, "dialog[open]", `내보낸 사람 ${width}`);
      if (width === 1440) await axe(page, "내보낸 사람");
      await bans.getByRole("button", { name: "러닝마켓 해제" }).click();
      await bans.getByRole("alertdialog").getByRole("button", { name: "해제" }).click();
      await waitCall(page, "lift_room_ban");
      assert.deepEqual((await calls(page, "lift_room_ban"))[0], { p_room_id: "c-mangwondawnadmincrew", p_user: "00000000-0000-4000-8000-0000000000c1" });
      await bans.getByRole("button", { name: "러닝마켓 해제" }).waitFor({ state: "detached" });
      await page.keyboard.press("Escape");

      // 방장 활동 기록 · 전체 보기 · 거르기 · 신고(운영팀)
      if (await infoButton.isVisible() && !(await info.isVisible())) await openInfo(page);
      await info.getByRole("button", { name: /전체 보기/ }).click();
      const log = dialog(page, "방장 활동 기록");
      await log.getByRole("group", { name: "기록 거르기" }).getByRole("button", { name: "말 막기", exact: true }).click();
      assert.match(await log.innerText(), /한결님이 연남토끼님 말 막기 1일/);
      assert.doesNotMatch(await log.locator(".rt-log").innerText(), /내보냈어요/);
      await fit(page, "dialog[open]", `활동 기록 ${width}`);
      if (width === 1440) await axe(page, "활동 기록");
      await log.getByRole("button", { name: /^신고: 한결님이 연남토끼님 말 막기/ }).click();
      const report = dialog(page, "방장 행동 신고");
      await report.getByText("부당한 내보내기").click();
      await fit(page, "dialog[open]", `방장 행동 신고 ${width}`);
      await report.getByRole("button", { name: "신고 보내기" }).click();
      await waitCall(page, "report_room_action");
      assert.deepEqual((await calls(page, "report_room_action"))[0], { p_action_id: "00000000-0000-4000-8000-00000000a002", p_reason: "unfair_kick", p_details: "" });
      await dialog(page, "운영팀 검토 뒤 결과 알림").waitFor();
      assert.equal(await noOverflow(page), true, `${width}: 톡방 가로 넘침`);
    });
  }

  // ── 알림에서 바로 방장 행동 신고(내보내진 사람) ──
  await withPage(1440, 1000, async (page) => {
    await open(page, `/meet/chat/?report=${KICK_ID}`, ".mb-live .t3k");
    const report = dialog(page, "방장 행동 신고");
    await report.getByText("톡방에서 내보내짐").waitFor();
    await report.getByText("권한 남용").click();
    await report.getByRole("button", { name: "신고 보내기" }).click();
    await waitCall(page, "report_room_action");
    assert.equal((await calls(page, "report_room_action"))[0].p_action_id, KICK_ID);
  });

  // ── 정모 열기 1단계(⑲ 19-M1): 지도 가운데 핀을 화살표로 옮김 → 장소 이름 → [다음] → create_meetup_at(핀 소수 넷째 자리 · 이름) ──
  for (const [width, height] of [[1024, 900], [1280, 900], [1440, 1000], [1920, 1080]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/meet/", ".mb-live .m3-list");
      await page.locator('.ui-head-actions button:has-text("정모 열기"), .m3-make').filter({ visible: true }).first().click();
      const create = page.locator("dialog.ui-modal[open]");
      await create.locator(".mk-card-top").click(); // 시안 2판 MeetB: 장소 칸 → 온 화면 지도
      const map = create.getByRole("group", { name: /정모 장소 핀/ });
      await map.waitFor();
      await map.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowUp");
      assert.match(await create.locator(".mc1-chips").innerText(), /공공장소만/);
      await create.getByLabel("장소 이름", { exact: true }).fill("성미산 둘레길 입구");
      await fit(page, ".mc1", `정모 장소 핀 ${width}`);
      if (width === 1440) await axe(page, "정모 장소 핀");
      await create.locator(".mc1-next").click();
      await create.locator('button[type="submit"]').click();
      if (!MEET_PIN_ANYWHERE_ON) {
        // 로봄 장소에서만(약관 제14조): 아무 자리와 이름은 안 보내지고, 장소를 고르면 그 장소로 간다.
        await create.getByText(/로봄 장소 300m 안에서만|모이는 곳: |정모 장소/).first().waitFor();
        assert.equal((await calls(page, "create_meetup_at")).length, 0, `${width}: 아무 자리는 안 보냄`);
        await create.locator(".mk-card-top").click();
        await create.getByRole("textbox", { name: /로봄 코스 · 장소 이름 찾기/ }).fill("망원");
        await create.getByRole("option", { name: /망원한강공원/ }).first().click();
        await create.locator(".mc1-next").click();
        await create.locator('button[type="submit"]').click();
        await waitCall(page, "create_meetup_at");
        const made = (await calls(page, "create_meetup_at"))[0].p;
        assert.equal(made.place_id, "00000000-0000-4000-8000-00000000a001", `${width}: 고른 장소`);
        assert.equal(made.pin, undefined, `${width}: 좌표를 안 보냄`);
        assert.equal(made.min_members, 3, `${width}: 최소 3명`);
        return;
      }
      await waitCall(page, "create_meetup_at");
      const sent = (await calls(page, "create_meetup_at"))[0].p;
      assert.equal(sent.pin.label, "성미산 둘레길 입구", `${width}: 핀 이름`);
      for (const v of [sent.pin.lat, sent.pin.lon]) assert.equal(Math.round(v * 1e4) / 1e4, v, `${width}: 핀 소수 넷째 자리`);
      assert.ok(sent.pin.lat > 33 && sent.pin.lat < 39 && sent.pin.lon > 124 && sent.pin.lon < 132, `${width}: 한국 안`);
    });
  }

  // ── 운영 화면 /admin/ ──
  for (const [width, height] of [[1024, 900], [1280, 900], [1440, 1000], [1920, 1080]]) {
    await withPage(width, height, async (page) => {
      await open(page, "/admin/", ".ad-wrap #ad-place");
      const place = page.locator("#ad-place");
      await place.getByText("성미산 둘레길 입구").first().waitFor();
      const reports = page.locator("#ad-report");
      await reports.getByText("회비·입금 요구 의심").first().waitFor();
      await page.locator("#ad-sanction").getByText("러닝마켓").first().waitFor();
      await page.locator("#ad-limit").getByText("place_requests_pending").waitFor();
      await page.waitForFunction(() => !document.querySelector(".ad-sw[disabled]"));
      await fit(page, "main", `운영 화면 ${width}`);
      assert.equal(await noOverflow(page), true, `${width}: 운영 화면 가로 넘침`);
      if (width !== 1440) return;
      await axe(page, "운영 화면");
      // 장소 요청: 종류 고쳐서 승인 · 다음 요청 거절(사유)
      await place.getByRole("radiogroup", { name: "장소 종류" }).getByRole("radio", { name: "둘레길" }).click();
      await place.locator(".ad-btn--go").click();
      await waitCall(page, "admin_approve_place_request");
      const approved = (await calls(page, "admin_approve_place_request"))[0];
      assert.deepEqual({ id: approved.p_request_id, category: approved.p_category, lat: approved.p_lat, lon: approved.p_lon }, { id: "r-1", category: "trail", lat: 37.5663, lon: 126.9104 });
      await place.getByText("우리 아파트 앞 공터").first().waitFor();
      await place.getByRole("radiogroup", { name: "거절 사유" }).getByRole("radio", { name: "공공장소 아님" }).click();
      await place.locator(".ad-btn--no").click();
      await waitCall(page, "admin_reject_place_request");
      assert.deepEqual((await calls(page, "admin_reject_place_request"))[0], { p_request_id: "r-2", p_reason: "공공장소 아님" });
      await place.getByText("검토 대기 없음").waitFor();
      // 신고함: 회비 요구(우선 10) 기각 → 방장 행동 확정 + 방장 권한 회수
      assert.equal(await reports.locator("tbody tr").first().locator(".ad-pr").innerText(), "10");
      await reports.getByRole("button", { name: "기각" }).click();
      await waitCall(page, "admin_decide_report");
      await reports.getByRole("button", { name: "방장 권한 남용 신고" }).click();
      await reports.getByRole("radio", { name: /가벼움/ }).click();
      await reports.getByLabel("확정하면 방장 권한 회수").check();
      await reports.getByRole("button", { name: "신고 확정" }).click();
      await page.waitForFunction(() => window.__liveCalls.filter((call) => call.rpc === "admin_decide_report").length === 2);
      const decided = await calls(page, "admin_decide_report");
      assert.deepEqual(decided[0], { p_target_type: "CHAT", p_target_id: "00000000-0000-4000-8000-00000000f001", p_confirm: false, p_severity: null, p_stage: null, p_note: null, p_revoke_leader: false });
      assert.deepEqual(decided[1], { p_target_type: "ROOM_ACTION", p_target_id: KICK_ID, p_confirm: true, p_severity: "light", p_stage: null, p_note: null, p_revoke_leader: true });
      // 제재: 이의 신청 받아들임
      const sanction = page.locator("#ad-sanction");
      await sanction.getByRole("button", { name: "받아들임 · 제재 풀기" }).click();
      await waitCall(page, "admin_decide_appeal");
      assert.deepEqual((await calls(page, "admin_decide_appeal"))[0], { p_appeal_id: "ap-1", p_accept: true, p_note: null });
      // 한도: 장소 요청 대기 프리미엄 5 → 6 · 스위치 켬
      const limit = page.locator("#ad-limit");
      await limit.getByLabel("장소 요청 대기 프리미엄", { exact: true }).fill("6");
      await limit.getByRole("button", { name: "저장" }).click();
      await waitCall(page, "admin_set_plan_limit");
      assert.deepEqual((await calls(page, "admin_set_plan_limit"))[0], { p_key: "place_requests_pending", p_free: 2, p_pass: 6 });
      await limit.getByRole("switch", { name: "정모 열기 온도" }).click();
      await waitCall(page, "admin_set_flag");
      assert.deepEqual((await calls(page, "admin_set_flag"))[0], { p_key: "meet.create_min_temp", p_enabled: true });
      await limit.locator('[role="switch"][aria-checked="true"]').waitFor();
    });
  }
  // 운영자 아님 · 손님
  await withPage(1440, 900, async (page) => {
    await open(page, "/admin/", ".ad-gate");
    await page.getByText("운영자만 · 권한 없음").waitFor();
    assert.equal(await page.locator("#ad-place").count(), 0);
    assert.equal((await calls(page, "admin_list_place_requests")).length, 0, "운영자 아니면 목록을 부르지 않음");
  }, { admin: false });
  await withPage(1280, 900, async (page) => {
    await open(page, "/admin/", ".ad-gate");
    await page.getByText("운영자 로그인 필요").waitFor();
    await axe(page, "운영 화면 손님");
  }, { member: false });

  // ── 손님 미리 보기: 알림 패널(점 없음 · 미리 보기) · 방장 화면 ──
  await withPage(1440, 1000, async (page) => {
    await open(page, "/meet/chat/", ".t3k-row-in");
    assert.equal(await page.locator(".nb-dot").count(), 0, "손님은 알림 점 없음");
    await page.locator(".sh-bell").click();
    const panel = page.locator(".nb-panel");
    await panel.getByText("미리 보기").waitFor();
    assert.match(await panel.innerText(), /크루방 열림 · 3명 모임/);
    await fit(page, ".nb-panel", "알림 패널 손님");
    await page.keyboard.press("Escape");
    await open(page, await page.locator(".t3k-row-in", { hasText: "합정 새벽 크루" }).getAttribute("href"), ".t3k-dots, .mc-infobtn");
    await openInfo(page);
    const info = page.locator("#mc-info");
    await info.getByRole("button", { name: "정보 편집" }).click();
    const settings = dialog(page, "톡방 정보 편집");
    await settings.getByLabel("규칙 1줄").fill("정모 10분 전 도착");
    await settings.getByRole("button", { name: "저장" }).click();
    await info.locator(".rt-join-list").getByText("정모 10분 전 도착").waitFor();
    await info.getByRole("button", { name: "내보낸 사람" }).click();
    await dialog(page, "내보낸 사람").getByText("미리 보기").waitFor();
    await page.keyboard.press("Escape");
    assert.match(await info.locator("#mc-i-log").locator("..").locator("..").innerText(), /방장 활동 기록/);
  }, { member: false });

  console.log(`admin e2e: 알림 패널 · 톡방 정보 편집 · 내보낸 사람 해제 · 방장 활동 기록 · 방장 행동 신고 · 장소 요청 핀 · 운영 화면(승인·거절·신고 결정·이의 신청·한도·스위치) — 1024·1280·1440·1920${fitSource ? " · fitcheck 0" : ""} · 통과`);
} finally {
  await browser.close();
  server?.close?.();
}
