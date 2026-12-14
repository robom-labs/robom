// ⑲ 게시판 서버 창구(lib/live/board-v2.ts) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 부르는 서버 이름 · 인자 이름이 migration 과 맞는지 ② 한도 · 말머리가 SQL 과 같은지 ③ 보내기 전 검사 ④ 받은 줄 → 화면 모양 · 커서.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const b = await import("../lib/live/board-v2.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");

const BOARD_SQL = readFileSync(fileURLToPath(new URL("../../supabase/migrations/20261212130000_v2s_board.sql", import.meta.url)), "utf8");
const BOARD_NAMES = ["listBoard", "searchBoard", "getBoardPost", "listBoardComments", "createBoardPost", "updateBoardPost", "addBoardComment", "recommendPost", "boardTextOk"];

/** 가짜 서버: 부른 이름 · 인자를 적어 두고 정해 둔 답을 줌. */
function fakeDb(answers = {}) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args) { calls.push({ fn, args }); return answers[fn] ?? { data: null, error: null }; },
    async query(table, spec) { calls.push({ table, spec }); return answers[table] ?? { data: [], error: null }; },
    async insert() { return { data: null, error: null }; },
    listen() { return () => {}; },
  };
}
/** migration 안 public.<fn>( … ) 의 인자 이름. */
function sqlParams(fn) {
  const m = new RegExp(`create or replace function public\\.${fn}\\s*\\(([\\s\\S]*?)\\)\\s*(returns)`, "i").exec(BOARD_SQL);
  assert.ok(m, `migration 에 public.${fn} 없음`);
  return m[1].split(",").map((p) => p.trim().split(/\s+/)[0]).filter(Boolean);
}

test("부르는 서버 이름 · 인자 이름이 migration 과 같음", async () => {
  for (const name of BOARD_NAMES) assert.match(BOARD_SQL, new RegExp(`create or replace function public\\.${LIVE_RPC[name]}\\(`), name);
  const db = fakeDb();
  await b.listBoard(db, { cat: "질문", tab: "best", cursor: { before: "t", beforeId: "i" } });
  await b.searchBoard(db, "하프 페이스");
  await b.getBoardPost(db, "p");
  await b.listBoardComments(db, "p", { after: "t", afterId: "c" });
  await b.createBoardPost(db, { cat: "잡담", title: "제목입니다", body: "본문" });
  await b.updateBoardPost(db, "p", { title: "새 제목" });
  await b.addBoardComment(db, "p", "댓글", "c");
  await b.recommendPost(db, "p", false);
  await b.boardTextOk(db, "제목", null);
  for (const { fn, args } of db.calls.filter((c) => c.fn)) {
    const known = new Set(sqlParams(fn));
    for (const key of Object.keys(args)) assert.ok(known.has(key), `${fn}: 인자 ${key} 가 SQL 에 없음`);
  }
  assert.equal(db.calls.filter((c) => c.fn).length, 9);
});

test("한도 · 말머리가 SQL 과 같음", () => {
  const limit = (key) => Number(new RegExp(`when '${key}' then (\\d+)`).exec(BOARD_SQL)[1]);
  assert.deepEqual([b.BOARD_LIMITS.postPerMin, b.BOARD_LIMITS.postPerDay, b.BOARD_LIMITS.newPostPerDay, b.BOARD_LIMITS.newCommentPerDay,
                    b.BOARD_LIMITS.commentPerMin, b.BOARD_LIMITS.recommendPerMin, b.BOARD_LIMITS.newDays, b.BOARD_LIMITS.page, b.BOARD_LIMITS.pageMax, b.BOARD_LIMITS.commentsPage],
                   ["post_per_min", "post_per_day", "new_post_per_day", "new_comment_per_day", "comment_per_min", "recommend_per_min", "new_days", "page", "page_max", "comments_page"].map(limit));
  assert.match(BOARD_SQL, /board_cat in \('질문', '잡담', '훈련', '장비', '대회', '공지'\)/);
  assert.deepEqual([...b.BOARD_CATS], ["질문", "잡담", "훈련", "장비", "대회"]);
  assert.match(BOARD_SQL, /char_length\(title\) between 2 and 60/);
  for (const code of Object.keys(b.BOARD_TEXT)) assert.ok(BOARD_SQL.includes(`'${code}'`), `서버에 없는 코드 ${code}`);
});

test("보내기 전 검사: 말머리 · 제목 2~60 · 본문 1~2000 · 공지는 운영만 · 찾기 두 글자", async () => {
  assert.equal(b.postProblem({ cat: "질문", title: "제목", body: "본" }), null);
  assert.equal(b.postProblem({ cat: "부상", title: "제목", body: "본" }), "INVALID_INPUT");
  assert.equal(b.postProblem({ cat: "공지", title: "제목", body: "본" }), "NOTICE_ADMIN_ONLY");
  assert.equal(b.postProblem({ cat: "공지", title: "제목", body: "본" }, true), null);
  assert.equal(b.postProblem({ cat: "질문", title: " 한 ", body: "본" }), "INVALID_INPUT");
  assert.equal(b.postProblem({ cat: "질문", title: "가".repeat(61), body: "본" }), "INVALID_INPUT");
  assert.equal(b.postProblem({ cat: "질문", title: "제목", body: "가".repeat(2001) }), "INVALID_INPUT");
  const db = fakeDb();
  assert.equal((await b.searchBoard(db, " 하 ")).error.code, "SEARCH_TOO_SHORT");
  assert.equal((await b.addBoardComment(db, "p", "가".repeat(501))).error.code, "INVALID_INPUT");
  assert.equal(db.calls.length, 0, "막힌 것은 서버로 안 보냄");
});

test("받은 줄 → 화면 모양 · 커서 · 오류 코드", async () => {
  const row = (id, extra = {}) => ({ id, cat: "질문", title: "t", author_id: null, author_nickname: "닉", author_color: null, author_level: 3, created_at: `c-${id}`, edited_at: null,
    up_count: 2, comment_count: 1, best_at: `b-${id}`, pinned: false, recommended: false, mine: false, link_ok: true, ...extra });
  const db = fakeDb({ [LIVE_RPC.listBoard]: { data: [row("n", { pinned: true, cat: "공지" }), row("a"), row("z")], error: null } });
  const list = await b.listBoard(db);
  assert.equal(list.ok, true);
  assert.deepEqual(list.data.map((r) => [r.id, r.pinned, r.authorId, r.authorLevel, r.upCount]), [["n", true, null, 3, 2], ["a", false, null, 3, 2], ["z", false, null, 3, 2]]);
  assert.deepEqual(b.nextCursor(list.data), { before: "c-z", beforeId: "z" });
  assert.deepEqual(b.nextCursor(list.data, "best"), { before: "b-z", beforeId: "z" });
  assert.equal(b.nextCursor([{ ...list.data[0] }]), null, "공지만 있으면 다음 쪽 없음");
  const comments = [{ id: "c1", parentId: null, createdAt: "1" }, { id: "r1", parentId: "c1", createdAt: "2" }];
  assert.deepEqual(b.nextCommentCursor(comments), { after: "1", afterId: "c1" });
  const off = await b.listBoard(fakeDb({ [LIVE_RPC.listBoard]: { data: null, error: { message: "BOARD_OFF", hint: "게시판 준비 중", code: "P0001" } } }));
  assert.deepEqual([off.error.code, off.error.text], ["BOARD_OFF", "게시판 준비 중"]);
  const flag = await b.boardEnabled(fakeDb({ feature_flags: { data: [{ key: "board.enabled", enabled: false }], error: null } }));
  assert.deepEqual(flag, { ok: true, data: false });
  const empty = await b.getBoardPost(fakeDb({ [LIVE_RPC.getBoardPost]: { data: [], error: null } }), "p");
  assert.equal(empty.error.code, "NOT_FOUND");
});
