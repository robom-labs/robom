// 피드 2차 서버 창구(lib/live/feed-v2.ts) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 부르는 서버 이름 · 인자 이름이 migration 정의와 맞는지(저장소 supabase/migrations 를 읽어 봄)
// ② 보내기 전 검사가 서버 경계값 · 오류 코드 · 한 줄과 같은지 ③ 받은 줄 → 화면 모양 ④ 금지 길.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const f2 = await import("../lib/live/feed-v2.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");

const MIGRATIONS = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));
const SQL = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(MIGRATIONS + f, "utf8")).join("\n");
const FEED2_SQL = readFileSync(MIGRATIONS + "20261211100000_v2s_feed2.sql", "utf8");

/** migration 에서 public.<fn> 의 마지막 정의의 인자 이름들(기본값 있는 것 표시). */
function sqlParams(fn) {
  const re = new RegExp(`create or replace function public\\.${fn}\\s*\\(`, "gi");
  let last = -1;
  for (const m of SQL.matchAll(re)) last = m.index + m[0].length;
  assert.ok(last > 0, `migration 에 public.${fn} 없음`);
  let depth = 1, i = last;
  for (; i < SQL.length && depth > 0; i += 1) { if (SQL[i] === "(") depth += 1; else if (SQL[i] === ")") depth -= 1; }
  const inside = SQL.slice(last, i - 1).replace(/--[^\n]*/g, "");
  const parts = [];
  let d = 0, cur = "";
  for (const ch of inside) { if (ch === "(") d += 1; if (ch === ")") d -= 1; if (ch === "," && d === 0) { parts.push(cur); cur = ""; } else cur += ch; }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => { const name = p.trim().split(/\s+/)[0]; return { name, optional: /\bdefault\b/i.test(p) }; });
}
function fakeDb(answers = {}) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args = {}) { calls.push({ fn, args }); const a = answers[fn]; return typeof a === "function" ? a(args) : a ?? { data: null, error: null }; },
    async query() { throw new Error("query 를 쓰면 안 됨"); },
    async insert() { throw new Error("insert 를 쓰면 안 됨"); },
    listen() { return () => {}; },
  };
}
const U = "11111111-2222-4333-8444-555555555555", P = "66666666-7777-4888-9999-aaaaaaaaaaaa", F = "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff";
const PATH = `${U}/${P}/${F}.jpg`;

test("부르는 함수 이름 · 인자 이름이 migration 정의와 맞음(필수 인자 빠짐 0)", async () => {
  const db = fakeDb({ [LIVE_RPC.listFeed2]: { data: [], error: null } });
  await f2.listFeedV2(db, { scope: "region", region: "서울", cursor: { before: "2026-12-11T00:00:00Z", beforeId: U }, limit: 10 });
  await f2.attachFeedPhoto(db, { postId: P, objectPath: PATH, width: 2048, height: 1536, byteSize: 204_800, alt: "노을" });
  await f2.removeFeedPhoto(db, P);
  await f2.getFeedPrefs(db);
  await f2.setFeedPrefs(db, { autoPostRuns: true, autoRegion: "서울" });
  await f2.reportFeed(db, { type: "POST", id: P }, "광고");
  const used = new Set(db.calls.map((c) => c.fn));
  for (const fn of ["list_feed2", "attach_feed_photo", "remove_feed_photo", "get_feed_prefs", "set_feed_prefs", "submit_report"]) assert.ok(used.has(fn), `${fn} 을 부름`);
  for (const { fn, args } of db.calls) {
    const params = sqlParams(fn);
    const names = new Set(params.map((p) => p.name));
    for (const key of Object.keys(args)) assert.ok(names.has(key), `${fn}: 인자 ${key} 가 SQL 에 없음`);
    for (const p of params) if (!p.optional) assert.ok(p.name in args, `${fn}: 필수 인자 ${p.name} 빠짐`);
  }
});

test("사진 검사 = 서버 경계값(2048px · 3MB · JPEG · 대체 글 200자) · 오류 한 줄이 서버 hint 와 같음", () => {
  const ok = { type: "image/jpeg", size: 3_145_728, width: 2048, height: 1 };
  assert.equal(f2.feedPhotoProblem(ok), null, "안쪽 끝 통과");
  for (const bad of [{ ...ok, size: 3_145_729 }, { ...ok, size: 0 }, { ...ok, width: 2049 }, { ...ok, height: 0 }, { ...ok, type: "image/png" }, { ...ok, width: 10.5 }]) {
    assert.equal(f2.feedPhotoProblem(bad)?.code, "FEED_PHOTO_INVALID", JSON.stringify(bad));
  }
  assert.equal(f2.feedPhotoProblem(ok, "가".repeat(200)), null);
  assert.equal(f2.feedPhotoProblem(ok, "가".repeat(201))?.code, "FEED_PHOTO_INVALID");
  // 서버 숫자 · 한 줄과 같은지(migration 글에서 읽음)
  assert.match(FEED2_SQL, /p_width not between 1 and 2048/);
  assert.match(FEED2_SQL, /p_byte_size not between 1 and 3145728/);
  assert.match(FEED2_SQL, /char_length\(v_alt\) > 200/);
  assert.match(FEED2_SQL, /interval '1 hour'/);
  for (const [code, text] of Object.entries(f2.FEED_PHOTO_TEXT)) assert.ok(FEED2_SQL.includes(`'${code}', '${text}'`), `${code} 한 줄이 서버와 같음`);
  assert.equal(f2.FEED_PHOTO_LIMITS.maxBytes, 3_145_728);
});

test("사진 경로 · 줄이기 · 붙이기 전에 걸리면 서버를 안 부름", async () => {
  assert.equal(f2.feedPhotoPath(U, P, F), PATH);
  assert.equal(f2.feedPhotoPath(U.toUpperCase(), P, F), PATH, "소문자로");
  assert.equal(f2.feedPhotoPath("me", P, F), null);
  assert.deepEqual(f2.fitFeedPhoto(4032, 3024), { width: 2048, height: 1536 });
  assert.deepEqual(f2.fitFeedPhoto(1000, 800), { width: 1000, height: 800 });
  assert.deepEqual(f2.fitFeedPhoto(10000, 1), { width: 2048, height: 1 });
  const db = fakeDb();
  assert.equal((await f2.attachFeedPhoto(db, { postId: P, objectPath: PATH, width: 2049, height: 10, byteSize: 10 })).error.code, "FEED_PHOTO_INVALID");
  assert.equal((await f2.attachFeedPhoto(db, { postId: U, objectPath: PATH, width: 10, height: 10, byteSize: 10 })).error.code, "FEED_PHOTO_INVALID", "다른 글 경로");
  assert.equal((await f2.attachFeedPhoto(db, { postId: P, objectPath: PATH.replace(".jpg", ".png"), width: 10, height: 10, byteSize: 10 })).error.code, "FEED_PHOTO_INVALID");
  assert.equal(db.calls.length, 0, "서버 안 부름");
  const ok = fakeDb({ [LIVE_RPC.attachFeedPhoto]: { data: { id: F, object_path: PATH }, error: null } });
  assert.deepEqual((await f2.attachFeedPhoto(ok, { postId: P, objectPath: PATH, width: 10, height: 10, byteSize: 10, alt: "  노을 " })).data, { id: F, objectPath: PATH });
  assert.equal(ok.calls[0].args.p_alt, "노을");
  const one = fakeDb({ [LIVE_RPC.attachFeedPhoto]: { data: null, error: { message: "FEED_PHOTO_ONE", hint: "사진은 글마다 1장", code: "P0001" } } });
  assert.deepEqual((await f2.attachFeedPhoto(one, { postId: P, objectPath: PATH, width: 10, height: 10, byteSize: 10 })).error, { code: "FEED_PHOTO_ONE", text: "사진은 글마다 1장", hint: "사진은 글마다 1장", raw: "FEED_PHOTO_ONE" });
  const rm = fakeDb({ [LIVE_RPC.removeFeedPhoto]: { data: { removed: [PATH] }, error: null } });
  assert.deepEqual((await f2.removeFeedPhoto(rm, P)).data, [PATH]);
});

test("목록 2판: 줄 → 화면 모양(사진 · 기록 id · 저절로) · 쪽 나누기 · 지역 없으면 서버 안 부름", async () => {
  const row = (i, extra = {}) => ({ id: `0000000${i}-0000-4000-8000-000000000000`, author_id: U, author_nickname: "러너", author_color: null, body: "글", topic: null, region: "서울",
    created_at: `2026-12-11T00:0${i}:00Z`, edited_at: null, run_km: "9.10", run_sec: 2730, run_pace_sec: 300, cheer_count: 2, comment_count: 1, cheered: false, mine: true,
    activity_id: P, auto_posted: true, photo: { object_path: PATH, width: 2048, height: 1536, alt: "노을" }, ...extra });
  const db = fakeDb({ [LIVE_RPC.listFeed2]: { data: [row(2), row(1, { photo: null, activity_id: null, auto_posted: false, run_km: null, run_sec: null })], error: null } });
  const page = (await f2.listFeedV2(db, { limit: 2 })).data;
  assert.deepEqual(page.posts[0].photo, { objectPath: PATH, width: 2048, height: 1536, alt: "노을" });
  assert.deepEqual([page.posts[0].activityId, page.posts[0].autoPosted, page.posts[0].run.km], [P, true, 9.1]);
  assert.deepEqual([page.posts[1].photo, page.posts[1].activityId, page.posts[1].autoPosted, page.posts[1].run], [null, null, false, null]);
  assert.deepEqual(page.next, { before: "2026-12-11T00:01:00Z", beforeId: "00000001-0000-4000-8000-000000000000" });
  assert.equal((await f2.listFeedV2(db, { limit: 5 })).data.next, null, "덜 오면 끝");
  assert.equal(db.calls.at(-1).args.p_limit, 5);
  await f2.listFeedV2(db, { limit: 500 });
  assert.equal(db.calls.at(-1).args.p_limit, 50, "쪽 크기 50까지");
  const before = db.calls.length;
  assert.equal((await f2.listFeedV2(db, { scope: "region" })).error.code, "INVALID_INPUT");
  assert.equal(db.calls.length, before);
  assert.equal(f2.toFeedPhoto({ width: 1 }), null);
  assert.equal(f2.toFeedPhoto(null), null);
});

test("저절로 올리기 설정: 기본 꺼짐 모양 · undefined 는 그대로 · 지역 비우기 · 틀린 지역은 서버 안 부름", async () => {
  const db = fakeDb({ [LIVE_RPC.feedPrefs]: { data: { auto_post_runs: false, auto_region: null, switch_on: false }, error: null },
                      [LIVE_RPC.setFeedPrefs]: (args) => ({ data: { auto_post_runs: args.p_auto_post_runs ?? false, auto_region: args.p_auto_region || null, switch_on: false }, error: null }) });
  assert.deepEqual((await f2.getFeedPrefs(db)).data, { autoPostRuns: false, autoRegion: null, switchOn: false });
  await f2.setFeedPrefs(db, { autoPostRuns: true });
  assert.deepEqual(db.calls.at(-1).args, { p_auto_post_runs: true, p_auto_region: null }, "지역은 그대로(null)");
  await f2.setFeedPrefs(db, { autoRegion: null });
  assert.deepEqual(db.calls.at(-1).args, { p_auto_post_runs: null, p_auto_region: "" }, "지역 비우기 = 빈 글");
  const n = db.calls.length;
  assert.equal((await f2.setFeedPrefs(db, { autoRegion: "평양" })).error.code, "INVALID_INPUT");
  assert.equal(db.calls.length, n);
  assert.match(FEED2_SQL, /'feed\.auto_post_runs', false/, "서버 스위치 기본 꺼짐");
  assert.match(FEED2_SQL, /auto_post_runs boolean not null default false/, "회원 설정 기본 꺼짐");
});

test("신고: 이유 2~100자 · 옛 submit_report 인자 그대로", async () => {
  const db = fakeDb({ [LIVE_RPC.reportContent]: { data: F, error: null } });
  assert.equal((await f2.reportFeed(db, { type: "POST", id: P }, "광")).error.code, "INVALID_INPUT");
  assert.equal((await f2.reportFeed(db, { type: "COMMENT", id: "x" }, "광고")).error.code, "INVALID_INPUT");
  assert.equal(db.calls.length, 0);
  assert.equal((await f2.reportFeed(db, { type: "COMMENT", id: P }, " 광고 ", " 같은 글 반복 ")).data, F);
  assert.deepEqual(db.calls[0].args, { next_target_type: "COMMENT", next_target_id: P, next_reason: "광고", next_details: "같은 글 반복" });
});

test("이 파일은 금지 길을 쓰지 않음(표 직접 쓰기 · 서비스 열쇠 · 주소창)", () => {
  const src = readFileSync(fileURLToPath(new URL("../lib/live/feed-v2.ts", import.meta.url)), "utf8").replace(/\/\/[^\n]*/g, "");
  for (const bad of [/\.insert\(/, /\.query\(/, /service_role/i, /location\./, /localStorage/, /console\./]) assert.doesNotMatch(src, bad);
});
