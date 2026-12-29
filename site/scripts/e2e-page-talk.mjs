// 크로미움만(손가락 밀기 · 가짜 시계). WebKit 은 e2e-page-meet 가 톡 창 한 번을 본다.
// ⑱-19 톡방 여러 창 · ⑱-20 왕관을 브라우저에서 본다(폰 360 · 태블릿 세로 820 · 태블릿 가로 1024 · PC 1440 · 1680).
// 1) 미리 보기(로그인 창구가 없는 빌드. 보기용 방은 여기서만 그린다. 진짜 사이트의 손님 화면은 e2e-page-meet-v2 가 본다): 톡방 목록에서 방을 누르면 따로 뜨는 창 대신 화면 아래 톡 창(폰은 방 창 + 위 열린 방 칩). 창 수 · 접기 · 펼치기 ·
//    닫기 · 크게(나눈 칸 · 뒤로 = 작게) · ⋯ 메뉴 순서 옮기기 · 치던 글 기억 · 창끼리 겹침 0 · 화면 밖 0. 폰: 칩 줄 · 칩/옆으로 밀어 방 바꿈.
//    왕관 네 곳(톡 글 이름 앞 · 멤버 목록 맨 위 · 프로필(관리 창) · 정모 참가자 줄)이 같은 부품(RoleMark) — 그림 모양까지 같음.
// 2) 회원(가짜 서버): 창 5개 → 펼친 창만 실시간(채널 수 = 펼친 창 수), 접힌 띠는 숫자만(코랄 + 숫자 · @). 1분 동안 요청 수를 잰다.
//    옛 방식(방마다 따로 뜨는 창 = 쪽 5개)도 같은 가짜 서버로 재서 "지금 → 바뀐 뒤" 숫자를 찍는다(PR 글에 적음).
// 먼저 build + prerender(`npm run test:e2e` 가 함께 돌린다). 창 배치 규칙은 lib/talk/dock.ts 를 그대로 불러 기대값을 계산한다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { dockAvail, layoutDock, talkDevice } from "../lib/talk/dock.ts";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_TALK_PORT ?? 4207);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const ME = "00000000-0000-4000-8000-00000000a11c";
const DOCK_KEY = "robom.talk.dock.v1";
const PREVIEW_ROOMS = ["mapo-hangang", "hapjeong-dawn", "ahn-half", "robom-mapo", "robom-seoul"];
const LIVE_ROOMS = ["c-talkroomaaaaaaaaaaa", "c-talkroombbbbbbbbbbb", "c-talkroomccccccccccc", "c-talkroomddddddddddd", "c-talkroomeeeeeeeeeee"];

/** 브라우저 안 가짜 서버 창구(lib/live LiveDb 모양). 실시간 채널은 열고 닫힌 것을 센다. 바깥 변수를 쓰지 않는다. */
function installFakeLiveDb({ me, rooms }) {
  const now = Date.now();
  const H = 3_600_000;
  const iso = (offset) => new Date(now + offset).toISOString();
  const P = { 한강새벽: "00000000-0000-4000-8000-0000000000c1", 달빛페이스: "00000000-0000-4000-8000-0000000000c2", 초보러너: "00000000-0000-4000-8000-0000000000c3" };
  const titles = ["망원러너스", "토요 한강 10K", "마포구 러너", "입문 러너", "러닝화"];
  const tables = {
    profiles: [{ user_id: me, nickname: "새벽러너" }, ...Object.entries(P).map(([nickname, user_id]) => ({ user_id, nickname }))],
    feature_flags: [],
    chat_rooms: rooms.map((id, i) => ({ id, title: titles[i], kind: "crew", is_official: false, status: "open", owner_id: i === 0 ? me : P.한강새벽, sido: "서울", region_code: "서울 마포구", description: "", rules: "", member_count: 30 + i, recruit_deadline: null, close_at: null, pinned_message_id: null, created_at: iso(-10 * 24 * H) })),
    chat_members: rooms.flatMap((id, i) => [
      { room_id: id, user_id: me, role: i === 0 ? "leader" : "member", muted_until: null, last_read_at: iso(-5 * H), joined_at: iso(-9 * 24 * H) },
      { room_id: id, user_id: P.한강새벽, role: i === 0 ? "member" : "leader", muted_until: null, last_read_at: null, joined_at: iso(-9 * 24 * H) },
      { room_id: id, user_id: P.달빛페이스, role: "co_leader", muted_until: null, last_read_at: null, joined_at: iso(-8 * 24 * H) },
      { room_id: id, user_id: P.초보러너, role: "member", muted_until: null, last_read_at: null, joined_at: iso(-7 * 24 * H) },
    ]),
    chat_messages: rooms.flatMap((id, i) => [
      { id: `${i}-1`, room_id: id, sender_id: P.한강새벽, body: "내일 새벽 6시 망원에서 봬요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-3 * H) },
      { id: `${i}-2`, room_id: id, sender_id: P.달빛페이스, body: "있어요, 제가 맡을게요", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-2 * H) },
      { id: `${i}-3`, room_id: id, sender_id: P.초보러너, body: i === 1 ? "@새벽러너 코스 알려 주세요" : "6분 30초 조 있나요?", sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: iso(-1 * H) },
    ]),
  };
  const calls = [];
  const active = new Set();
  const opened = [];
  const ok = (data) => ({ data, error: null });
  const nick = (id) => tables.profiles.find((row) => row.user_id === id)?.nickname ?? null;
  const match = (row, { col, op, value }) => {
    const cell = row[col];
    if (op === "eq") return cell === value;
    if (op === "neq") return cell !== value;
    if (op === "in") return value.includes(cell);
    if (op === "is") return cell === value || (value === null && cell === undefined);
    if (cell === null || cell === undefined) return false;
    return op === "gt" ? cell > value : op === "gte" ? cell >= value : op === "lt" ? cell < value : cell <= value;
  };
  const rpcs = {
    get_meet_eligibility: () => ok({ meet_age_ok: true, birth_year_set: true, needs_birthday_check: false, sanctioned: false, sanction_until: null, meetup_join_banned_until: null, temp: 36.8, level: 1, runs: 0, account_days: 20, is_premium: false, crew_conditions_on: false, meet_min_temp_on: false, limits: { crew_rooms_owned: { used: 1, limit: 1 }, chat_rooms: { used: 5, limit: 10 } }, can_create_room: true, room_blockers: [], can_open_meetup: true, meetup_blockers: [] }),
    get_my_temp_history: () => ok([]),
    get_running_temps: (args) => ok(args.p_users.map((user_id) => ({ user_id, temp: 37.2 }))),
    get_room_events: () => ok([]),
    touch_room: (args) => { for (const row of tables.chat_members) if (row.room_id === args.p_room_id && row.user_id === me) row.last_read_at = new Date().toISOString(); return ok(null); },
    list_room_groups: () => ok(tables.chat_members.filter((row) => row.user_id === me).map((member) => {
      const r = tables.chat_rooms.find((item) => item.id === member.room_id);
      const msgs = tables.chat_messages.filter((item) => item.room_id === r.id).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
      const last = msgs.at(-1);
      const unread = msgs.filter((item) => item.sender_id !== me && (!member.last_read_at || item.created_at > member.last_read_at)).length;
      return { grp: "mine", room_id: r.id, title: r.title, room_type: "crew", status: r.status, member_count: r.member_count, joined: true, unread, last_body: last?.body ?? null, last_sender: last ? nick(last.sender_id) : null, last_at: last?.created_at ?? null };
    })),
    send_chat: (args) => {
      const row = { id: `s${calls.length}`, room_id: args.p_room_id, sender_id: me, body: args.p_body, sticker_id: null, masked: false, mask_kinds: [], status: "ACTIVE", created_at: new Date().toISOString() };
      tables.chat_messages.push(row);
      return ok({ id: row.id, body: row.body, masked: false, mask_kinds: [], warning: null });
    },
  };
  window.__liveCalls = calls;
  window.__talkChannels = { active, opened };
  window.__robomLiveDb = {
    async rpc(fn, args = {}) { calls.push({ rpc: fn, args, at: Date.now() }); return (rpcs[fn] ?? (() => ok(null)))(args); },
    async query(table, spec) {
      calls.push({ from: table, filters: spec.filters ?? [], at: Date.now() });
      let rows = (tables[table] ?? []).filter((row) => (spec.filters ?? []).every((filter) => match(row, filter)));
      if (spec.order) rows = [...rows].sort((a, b) => (a[spec.order.col] < b[spec.order.col] ? -1 : a[spec.order.col] > b[spec.order.col] ? 1 : 0) * (spec.order.ascending ? 1 : -1));
      if (spec.limit) rows = rows.slice(0, spec.limit);
      return ok(rows.map((row) => ({ ...row })));
    },
    async insert(table, row) { calls.push({ insert: table, at: Date.now() }); (tables[table] ??= []).push(row); return ok(null); },
    listen(name, spec, onRow, onStatus) {
      active.add(name);
      opened.push(name);
      onStatus?.("SUBSCRIBED");
      return () => { active.delete(name); };
    },
  };
}

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
const dockSeed = (ids, collapsed = []) => JSON.stringify({ wins: ids.map((roomId, i) => ({ roomId, collapsed: collapsed.includes(i), focusAt: i + 1, seenAt: 0 })), big: false, split: 2 });

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function withPage(width, height, { signedIn, dock = null, touch = false, auth = true }, run) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: touch });
  await ctx.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
  await stubKmaWeather(ctx);
  // auth: false = 로그인 창구가 없는 빌드의 미리 보기 화면(e2e-page-meet 과 같은 꼴 · 모임 정모 카드 · 상세가 보이는 곳).
  if (auth) {
    await ctx.addInitScript((seed) => { window.__robomAuthMock = seed; }, signedIn ? { signedIn: true, state: { termsOk: true, profileOk: true, quizOk: true, appSeen: true } } : { signedIn: false });
    await ctx.addInitScript(installFakeLiveDb, { me: ME, rooms: LIVE_ROOMS });
  }
  // 처음 한 번만 창 모양을 심는다(다시 읽어도 그 사이 바뀐 모양이 남게).
  if (dock) await ctx.addInitScript(([key, value]) => { if (!sessionStorage.getItem("talk-seeded")) { localStorage.setItem(key, value); sessionStorage.setItem("talk-seeded", "1"); } }, [DOCK_KEY, dock]);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  try { await run(page, ctx); } finally { await ctx.close(); }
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
}

/** 지금 놓인 창 · 띠 · 묶음과 상자들. */
const dockState = (page) => page.evaluate(() => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; };
  const dock = document.querySelector(".tk-dock:not([data-device=phone])");
  const main = document.querySelector(".sh-main");
  return {
    vw: document.documentElement.clientWidth,
    left: main ? Math.round(main.getBoundingClientRect().left) : 0,
    vh: window.innerHeight,
    order: [...document.querySelectorAll(".tk-dock .tk-win, .tk-dock .tk-bar")].map((el) => el.dataset.room),
    open: [...document.querySelectorAll(".tk-dock .tk-win")].map((el) => el.dataset.room),
    bars: [...document.querySelectorAll(".tk-dock .tk-bar")].map((el) => el.dataset.room),
    more: document.querySelector(".tk-dock .tk-more-btn")?.textContent?.trim() ?? null,
    boxes: dock ? [...dock.querySelectorAll(":scope > .tk-win, :scope > .tk-bar, :scope > .tk-more")].map(box) : [],
    side: document.querySelector(".sh-side") ? box(document.querySelector(".sh-side")) : null,
    widths: [...document.querySelectorAll(".tk-dock .tk-win")].map((el) => Math.round(el.getBoundingClientRect().width)),
  };
});
/** 창끼리 겹침 0 · 화면 밖 0 · 옆 메뉴 위 0. */
function noOverlap(state, label) {
  const { boxes, vw, vh, side } = state;
  for (const [i, a] of boxes.entries()) {
    assert.ok(a.x >= -0.5 && a.r <= vw + 0.5 && a.b <= vh + 0.5 && a.y >= -0.5, `${label}: 창이 화면 밖 ${JSON.stringify(a)}`);
    if (side && side.r > 0) assert.ok(a.x >= side.r - 0.5, `${label}: 옆 메뉴와 겹침`);
    for (const b of boxes.slice(i + 1)) assert.ok(a.r <= b.x + 0.5 || b.r <= a.x + 0.5 || a.b <= b.y + 0.5 || b.b <= a.y + 0.5, `${label}: 창끼리 겹침`);
  }
}
/** 기대값 = lib/talk/dock.ts 의 같은 규칙(이 화면의 실제 폭으로). */
function expected(state, ids, collapsed = [], frameRight = 0) {
  const wins = ids.map((roomId, i) => ({ roomId, collapsed: collapsed.includes(i), focusAt: i + 1, seenAt: 0 }));
  const layout = layoutDock(talkDevice(state.vw), dockAvail(state.vw, state.left, frameRight), wins);
  return { open: layout.placed.filter((w) => w.shape === "open").map((w) => w.roomId), bars: layout.placed.filter((w) => w.shape === "bar").map((w) => w.roomId), overflow: layout.overflow.length };
}

const report = {};
try {
  // ── 1) 미리 보기(로그인 창구 없음) ──
  for (const [width, height] of [[1440, 1000], [1680, 1050], [1024, 768], [820, 1180], [360, 800]]) {
    const phone = width < 768;
    await withPage(width, height, { signedIn: false, auth: false, touch: phone }, async (page) => {
      await open(page, "/meet/chat/", ".t3k-row-in");
      const row = page.locator(".t3k-list .t3k-row", { hasText: "마포 한강 러너" }).locator(".t3k-row-in");
      if (phone) {
        // 폰: 방 창(같은 탭) + 위 열린 방 칩. 다른 방도 열면 칩 2개 → 칩 · 옆으로 밀기로 방 바꿈.
        await Promise.all([page.waitForURL(/\/meet\/chat\/room\/\?room=mapo-hangang$/), row.click()]);
        await page.locator('.tk-chips[data-place="top"] .tk-chip[aria-current="true"]').waitFor({ state: "attached" }); // 폰에서 연 방이 하나면 방 단추 줄은 숨김(시안 2판 MeetC)
        await open(page, "/meet/chat/", ".t3k-row-in");
        // 칩은 이 브라우저에 저장된 창 모양이라 화면이 붙은 뒤 그려진다 — 뜰 때까지 기다린 뒤 개수는 그대로 꼭 1.
        await page.locator('.tk-dock[data-device="phone"] .tk-chip').first().waitFor();
        assert.equal(await page.locator('.tk-dock[data-device="phone"] .tk-chip').count(), 1, `${width}: 목록 화면에도 열린 방 칩`);
        await Promise.all([page.waitForURL(/room=hapjeong-dawn$/), page.locator(".t3k-list .t3k-row", { hasText: "합정 새벽 크루" }).locator(".t3k-row-in").click()]);
        const chips = page.locator('.tk-chips[data-place="top"] .tk-chip');
        await chips.nth(1).waitFor();
        assert.equal(await chips.count(), 2, `${width}: 칩 2개`);
        const at = (id) => page.waitForFunction((room) => location.search === `?room=${room}`, id);
        await page.locator('.tk-chips[data-place="top"] .tk-chip-go', { hasText: "마포 한강 러너" }).click();
        await at("mapo-hangang");
        await page.locator("#mc-room-name", { hasText: "마포 한강 러너" }).waitFor();
        // 대화를 왼쪽으로 밀면 오른쪽 칩 방으로.
        const log = await page.locator(".mc-log").boundingBox();
        await page.evaluate(({ x, y }) => {
          const fire = (type, cx) => { const t = new Touch({ identifier: 1, target: document.querySelector(".mc-log"), clientX: cx, clientY: y }); document.querySelector(".mc-log").dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === "touchend" ? [] : [t], changedTouches: [t] })); };
          fire("touchstart", x + 250); fire("touchend", x + 60);
        }, { x: log.x, y: log.y + 80 });
        await at("hapjeong-dawn");
        await page.locator("#mc-room-name", { hasText: "합정 새벽 크루" }).waitFor();
        assert.equal(await noOverflow(page), true, `${width}: 칩 줄 가로 넘침 0`);
        await axe(page, `폰 방 창 칩 줄 ${width}`);
        // 모임 화면: 열린 방 칩이 하단바 위에 따라다님 · 누르면 그 방 창.
        await open(page, "/meet/", ".m3-list .m3-row");
        const dockChips = page.locator('.tk-dock[data-device="phone"] .tk-chip');
        await dockChips.nth(1).waitFor();
        assert.equal(await dockChips.count(), 2, `${width}: 모임 화면에도 칩 2개`);
        const tabs = await page.locator(".sh-tabs").boundingBox();
        const strip = await page.locator('.tk-dock[data-device="phone"]').boundingBox();
        if (tabs) assert.ok(strip.y + strip.height <= tabs.y + 1, `${width}: 칩 줄은 하단바 위`);
        await Promise.all([page.waitForURL(/room=mapo-hangang$/), dockChips.locator(".tk-chip-go", { hasText: "마포 한강 러너" }).click()]);
        return;
      }
      // PC · 태블릿: 따로 뜨는 창(popup) 없이 화면 아래 톡 창.
      let popup = false;
      page.on("popup", () => { popup = true; });
      await row.click();
      await page.locator('.tk-dock .tk-win[data-room="mapo-hangang"]').waitFor();
      assert.equal(popup, false, `${width}: 따로 뜨는 창 없음`);
      assert.match(page.url(), /\/meet\/chat\/$/, `${width}: 보던 화면 그대로`);
      // 다섯 방 → 기기마다 창 수(lib/talk/dock 규칙 그대로) · 겹침 0.
      await page.evaluate(([key, value]) => { localStorage.setItem(key, value); }, [DOCK_KEY, dockSeed(PREVIEW_ROOMS)]);
      await open(page, "/meet/chat/", ".tk-dock .tk-win");
      let state = await dockState(page);
      const want = expected(state, PREVIEW_ROOMS);
      assert.deepEqual([state.open, state.bars], [want.open, want.bars], `${width}: 펼친 창 · 접힌 띠`);
      assert.equal(state.more, want.overflow ? `＋${want.overflow}` : null, `${width}: ＋N 묶음`);
      if (width === 1440) assert.deepEqual([state.open.length, state.bars.length, state.more], [4, 1, null], "1440: 펼친 4 + 접힌 1(옆 메뉴가 없어 한 칸 더)");
      if (width === 1680) assert.deepEqual([state.open.length, state.bars.length, state.more], [4, 1, null], "1680: 펼친 4");
      if (width === 1024) assert.equal(state.open.length, 3, "1024: 펼친 3");
      if (width === 820) assert.equal(state.open.length, 2, "820: 아래 반반 2개");
      if (width >= 1440) assert.ok(state.widths.every((w) => w === 260), `${width}: 창 너비 260`);
      else if (width >= 1024) assert.ok(state.widths.every((w) => w === 280), `${width}: 창 너비 280`);
      else assert.equal(state.widths[0], state.widths[1], `${width}: 반반`);
      noOverlap(state, `${width} 창 5개`);
      assert.equal(await noOverflow(page), true, `${width}: 가로 넘침 0`);
      if (width >= 1440) {
        // 화면 틀 오른쪽 곁칸(--frame-right, 플랜 폰 미리보기 등): 창은 그 왼쪽에만 · 창 수는 남은 폭 안에서.
        await page.evaluate(() => document.documentElement.style.setProperty("--frame-right", "360px"));
        await page.waitForFunction((edge) => [...document.querySelectorAll(".tk-dock > *")].every((el) => el.getBoundingClientRect().right <= edge + 0.5), width - 360);
        const framed = await dockState(page);
        const wantFramed = expected(framed, PREVIEW_ROOMS, [], 360);
        assert.deepEqual([framed.open.length, framed.bars.length, framed.more], [wantFramed.open.length, wantFramed.bars.length, wantFramed.overflow ? `＋${wantFramed.overflow}` : null], `${width}: 곁칸 360 창 수`);
        assert.ok(framed.boxes.every((box) => box.r <= width - 360 + 0.5), `${width}: 곁칸과 겹침 0`);
        noOverlap(framed, `${width} 곁칸 360`);
        await page.evaluate(() => document.documentElement.style.removeProperty("--frame-right"));
        await page.waitForFunction((n) => document.querySelectorAll(".tk-dock .tk-win").length === n, state.open.length);
      }
      // 왕관 · 깃발: 미리 보기 "합정 새벽 크루" 는 내가 방장(머리에 방장) · 톡 글 이름 앞 왕관.
      const lead = page.locator('.tk-win[data-room="hapjeong-dawn"]');
      if (await lead.count()) assert.equal(await lead.locator('.tk-name .rm-tag[data-mark="leader"]').count(), 1, `${width}: 내가 방장인 방`);
      // 접기 → 띠 · 띠 누르기 → 펼침 · 닫기.
      const first = state.open.at(-1);
      await page.locator(`.tk-dock .tk-win[data-room="${first}"] button[aria-label$="접기"]`).click();
      await page.locator(`.tk-bar[data-room="${first}"]`).waitFor();
      await page.locator(`.tk-bar[data-room="${first}"] .tk-bar-open`).click();
      await page.locator(`.tk-win[data-room="${first}"]`).waitFor();
      // 치던 글은 창마다 남음(다시 읽어도).
      await page.locator(`.tk-win[data-room="${first}"] input`).fill("저는 5K만 뛰고");
      await open(page, "/meet/chat/", ".tk-dock .tk-win");
      assert.equal(await page.locator(`.tk-win[data-room="${first}"] input`).inputValue(), "저는 5K만 뛰고", `${width}: 치던 글 기억`);
      // ⋯ 메뉴(방 이름) → 왼쪽으로: 순서가 바뀜.
      const order = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).wins.map((win) => win.roomId), DOCK_KEY);
      const before = (await order()).indexOf(first);
      await page.locator(`.tk-win[data-room="${first}"] .tk-name`).click();
      await page.getByRole("menuitem", { name: "왼쪽으로" }).click();
      assert.equal((await order()).indexOf(first), before - 1, `${width}: 왼쪽으로 옮김(창 모양 저장)`);
      // 크게: 나눈 칸(PC 4 · 태블릿 가로 3 · 세로 2까지) · 뒤로 = 작게(쪽은 그대로).
      await page.locator(`.tk-dock .tk-win[data-room="${first}"] button[aria-label$="크게"]`).click();
      await page.locator(".tk-big").waitFor();
      const split = await page.locator(".tk-split button").count();
      assert.equal(split, width >= 1440 ? 4 : width >= 1024 ? 3 : 2, `${width}: 나누기 고르기`);
      await page.locator(".tk-split button").last().click();
      assert.equal(await page.locator(".tk-panes .tk-win").count(), split, `${width}: ${split}칸`);
      await axe(page, `톡 크게 ${width}`);
      await page.goBack();
      await page.locator(".tk-big").waitFor({ state: "detached" });
      assert.match(page.url(), /\/meet\/chat\/$/, `${width}: 뒤로 = 크게 닫힘(쪽 그대로)`);
      await page.locator(`.tk-dock .tk-win[data-room="${first}"] .tk-head button[aria-label$="닫기"]`).click();
      await page.locator(`.tk-dock [data-room="${first}"]`).waitFor({ state: "detached" });
      assert.equal((await order()).includes(first), false, `${width}: 닫기(저장에서도 빠짐)`);
      noOverlap(await dockState(page), `${width} 닫은 뒤`);
      if (width === 1440 || width === 820) await axe(page, `톡 창 ${width}`);
      // 모임 화면에서도 같은 창이 따라다님.
      await open(page, "/meet/", ".tk-dock .tk-win");
      noOverlap(await dockState(page), `${width} 모임 화면`);
    });
  }

  // ── 왕관 네 곳(미리 보기 · 1440) — 같은 부품 · 같은 그림 ──
  await withPage(1440, 1000, { signedIn: false, auth: false }, async (page) => {
    await open(page, "/meet/chat/room/?room=mapo-hangang", ".mc-log .mc-msg");
    const chatCrown = page.locator('.mc-log .mc-msg .rm-ava[data-role-mark="leader"]').first();
    await chatCrown.waitFor();
    const crownSvg = await chatCrown.locator(".rm-mark").innerHTML();
    assert.equal(await page.locator('.mc-log .mc-who .rm-tag[data-mark="leader"]').count() > 0, true, "① 톡 글 이름 앞: 방장");
    await openInfo(page);
    const top = page.locator("#mc-info .mc-members li").first();
    assert.equal(await top.locator('.rm-ava[data-role-mark="leader"]').count(), 1, "② 멤버 목록 맨 위 = 방장 금 왕관");
    assert.equal(await top.locator(".rm-mark").innerHTML(), crownSvg, "② 같은 그림");
    await open(page, "/meet/chat/room/?room=hapjeong-dawn", ".mc-log .mc-msg");
    await openInfo(page);
    const members = page.locator("#mc-info .mc-members li");
    assert.equal(await members.nth(0).locator('.rm-ava[data-role-mark="leader"]').count(), 1, "② 맨 위 방장");
    assert.equal(await members.nth(1).locator('.rm-ava[data-role-mark="co"]').count(), 1, "② 다음 부방장(은 왕관)");
    await page.locator('#mc-info .mc-members button[aria-label="연남새벽 관리"]').click();
    const prof = page.locator("dialog[open] .mc-prof");
    await prof.waitFor();
    assert.equal(await prof.locator('.rm-ava[data-role-mark="co"]').count(), 1, "③ 프로필: 은 왕관");
    const silver = await prof.locator(".rm-mark").innerHTML();
    assert.equal(silver, crownSvg, "③ 금 · 은은 색만 다른 같은 그림");
    await page.keyboard.press("Escape");
  });
  // ④ 모임 = 정모 목록(시안 2판 MeetA): 줄을 누르면 정모 쪽(MeetB). 시안의 정모 쪽에는 연 사람 줄이 없어 깃발은 톡방 참여자 줄에서만 본다(③).
  await withPage(1440, 1000, { signedIn: false, auth: false }, async (page) => {
    await open(page, "/meet/", ".m3-list .m3-row");
    const pickBtn = page.locator(".m3-list .m3-row", { hasText: "목요일 저녁 5K" });
    await pickBtn.evaluate((button) => new Promise((done) => { const tick = () => (Object.keys(button).some((key) => key.startsWith("__react")) ? done() : requestAnimationFrame(tick)); tick(); }));
    await pickBtn.click();
    await page.locator(".m3-page").filter({ hasText: "목요일 저녁 5K" }).first().waitFor();
    await axe(page, "왕관 · 깃발 모임");
  });

  // ── 2) 회원(가짜 서버): 펼친 창만 실시간 · 접힌 띠 숫자 · 1분 요청 수 ──
  for (const [width, height] of [[1440, 1000], [1680, 1050], [820, 1180], [360, 800]]) {
    await withPage(width, height, { signedIn: true, dock: dockSeed(LIVE_ROOMS) }, async (page) => {
      await page.clock.install();
      await open(page, "/meet/chat/", ".t3k-row-in");
      await page.locator(".t3k-t small").first().waitFor();
      const channels = () => page.evaluate(() => [...window.__talkChannels.active].sort());
      const callCount = () => page.evaluate(() => window.__liveCalls.length);
      if (width < 768) {
        await page.locator('.tk-dock[data-device="phone"] .tk-chip').nth(4).waitFor();
        assert.deepEqual(await channels(), [], `${width}: 목록 화면 칩은 실시간 없음`);
        const badge = page.locator('.tk-chip[data-new]');
        assert.ok(await badge.count() >= 1, `${width}: 새 글 칩`);
        assert.equal(await page.locator(".tk-chip .tk-badge[data-mention]").count(), 1, `${width}: @ 칩`);
        report[width] = { channels: 0, websockets: 1 };
        return;
      }
      await page.locator(".tk-dock .tk-win").first().waitFor();
      const want = expected(await dockState(page), LIVE_ROOMS);
      await page.waitForFunction((n) => document.querySelectorAll(".tk-dock .tk-win .tk-msg").length >= n * 3, want.open.length);
      const state = await dockState(page);
      assert.deepEqual([state.open, state.bars], [want.open, want.bars], `${width}: 회원 창 배치`);
      const live = await channels();
      assert.deepEqual(live, want.open.map((id) => `room:${id}`).sort(), `${width}: 실시간 = 펼친 창만`);
      // 접힌 띠: 새 글이면 코랄 + 숫자, @ 이면 @.
      for (const id of want.bars) {
        const bar = page.locator(`.tk-bar[data-room="${id}"]`);
        assert.equal(await bar.getAttribute("data-new"), "true", `${width}: ${id} 새 글 띠`);
        const mention = id === LIVE_ROOMS[1];
        assert.equal((await bar.locator(".tk-badge").innerText()).trim(), mention ? "@" : "3", `${width}: ${id} 띠 표시`);
      }
      // 왕관: 내가 방장인 방(첫 방) 머리 · 톡 글 이름 앞 금/은 왕관(서버 역할).
      const anyOpen = page.locator(".tk-dock .tk-win").first();
      await anyOpen.locator('.rm-ava[data-role-mark="co"]').first().waitFor();
      // 1분(숫자만 60초에 한 번 · 보일 때만) 동안 요청 수.
      const atOpen = await callCount();
      await page.clock.fastForward(60_000);
      await page.waitForFunction((n) => window.__liveCalls.length > n, atOpen);
      await page.waitForTimeout(300);
      const minute = await page.evaluate((n) => window.__liveCalls.slice(n).map((call) => call.rpc ?? call.from), atOpen);
      const perMinute = minute.filter((name) => !/notif/i.test(name)); // 위 종(공용 틀)은 톡과 따로
      assert.deepEqual(perMinute, ["list_room_groups"], `${width}: 1분에 숫자 한 번만(${minute})`);
      // 접힌 띠를 펼치면: 그 방 구독 + 가장 오래 본 펼친 창이 접힘 → 채널 수 그대로.
      if (want.bars.length) {
        await page.locator(`.tk-bar[data-room="${want.bars[0]}"] .tk-bar-open`).click();
        await page.waitForFunction((id) => window.__talkChannels.active.has(`room:${id}`), want.bars[0]);
        assert.equal((await channels()).length, want.open.length, `${width}: 펼쳐도 채널 수 그대로`);
      }
      // 화면이 숨으면 끊고(실시간 0) 다시 보이면 다시 잇는다.
      await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
      assert.deepEqual(await channels(), [], `${width}: 숨기면 실시간 0`);
      await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" }); document.dispatchEvent(new Event("visibilitychange")); });
      assert.equal((await channels()).length, want.open.length, `${width}: 다시 보이면 다시 이음`);
      report[width] = { windows: LIVE_ROOMS.length, open: want.open.length, bars: want.bars.length, channels: live.length, websockets: 1, openRequests: atOpen, perMinute: perMinute.length };
      if (width === 1440) await axe(page, `회원 톡 창 ${width}`);
    });
  }

  // ── 기준: 같은 목록 쪽(톡 창 0개) — 창이 더한 요청만 따로 본다 ──
  await withPage(1440, 1000, { signedIn: true }, async (page) => {
    await open(page, "/meet/chat/", ".t3k-row-in");
    await page.locator(".t3k-t small").first().waitFor();
    await page.waitForTimeout(500);
    report.listOnly = await page.evaluate(() => window.__liveCalls.length);
  });

  // ── 옛 방식(방마다 따로 뜨는 창 = 쪽 하나씩) 같은 가짜 서버로 재기: 창 5개 = 쪽 5개 ──
  await withPage(1440, 1000, { signedIn: true }, async (page) => {
    let calls = 0, chans = 0, perMinute = 0;
    for (const id of LIVE_ROOMS) {
      const win = await page.context().newPage();
      await win.clock.install();
      await open(win, `/meet/chat/room/?room=${id}`, ".mc-log .mc-msg");
      await win.waitForTimeout(300);
      calls += await win.evaluate(() => window.__liveCalls.length);
      chans += await win.evaluate(() => window.__talkChannels.active.size);
      const n = await win.evaluate(() => window.__liveCalls.length);
      await win.clock.fastForward(60_000);
      await win.waitForTimeout(300);
      perMinute += await win.evaluate((from) => window.__liveCalls.slice(from).filter((call) => !/notif/i.test(call.rpc ?? "")).length, n);
    }
    report.old = { windows: LIVE_ROOMS.length, websockets: LIVE_ROOMS.length, channels: chans, openRequests: calls, perMinute };
  });
  console.log(`TALK_COUNTS ${JSON.stringify(report)}`);
  console.log("e2e-page-talk: 톡 창 수(360 · 820 · 1024 · 1440 · 1680) · 접기 · 크게 · 순서 · 치던 글 · 겹침 0 · 폰 칩 · 왕관 네 곳 · 펼친 창만 실시간 — 통과");
} finally {
  await browser.close();
  server?.close?.();
}
