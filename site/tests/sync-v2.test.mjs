// ⑱ 맞추기 서버 창구(lib/live/sync-v2.ts) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 부르는 서버 이름 · 인자 이름이 migration 의 함수 정의와 맞는지 ② 한도 · 이름 목록이 SQL 과 같은지
// ③ 보내기 전 검사의 경계값 ④ 받은 줄 → 화면 모양 · 늦게 온 고침.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const s = await import("../lib/live/sync-v2.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");

const MIGRATIONS = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));
const SQL = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(MIGRATIONS + f, "utf8")).join("\n");
const SYNC_SQL = readFileSync(`${MIGRATIONS}20261212090000_v2s_sync.sql`, "utf8");

/** migration 에서 public.<fn> 의 마지막 정의의 인자 이름들(기본값 있는 것 표시). */
function sqlParams(fn) {
  const re = new RegExp(`create or replace function public\\.${fn}\\s*\\(`, "gi");
  let last = -1;
  for (const m of SQL.matchAll(re)) last = m.index + m[0].length;
  assert.ok(last > 0, `migration 에 public.${fn} 없음`);
  let depth = 1, i = last;
  for (; i < SQL.length && depth > 0; i += 1) { if (SQL[i] === "(") depth += 1; else if (SQL[i] === ")") depth -= 1; }
  const inside = SQL.slice(last, i - 1).replace(/--[^\n]*/g, "");
  if (!inside.trim()) return [];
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
const TODAY = "2026-12-11";
const blk = (id, kind, min = 10) => ({ id, kind, title: kind, min });
const line = (extra = {}) => ({ id: "L1", date: TODAY, slot: "am", blocks: [blk("b1", "warmup", 8), blk("b2", "run", 30)], updatedAt: 1_765_400_000_000, ...extra });
const UUID = "11111111-2222-4333-8444-555555555555", UUID2 = "11111111-2222-4333-8444-666666666666";

test("부르는 함수 이름 · 인자 이름이 migration 정의와 맞음(필수 인자 빠짐 0)", async () => {
  const db = fakeDb({ [LIVE_RPC.syncPutLines]: { data: { results: [] }, error: null } });
  await s.pullSync(db);
  await s.pullSync(db, "2026-12-11T00:00:00Z");
  await s.putLines(db, [line()], TODAY);
  await s.deleteLine(db, "L1", 1);
  await s.revertLine(db, "L1");
  await s.putItem(db, { kind: "workout", id: "W1", name: "언덕 6개", body: { mode: "run" }, updatedAt: 1 });
  await s.deleteItem(db, "workout", "W1", 2);
  await s.revertItem(db, "workout", "W1");
  await s.setFavorite(db, "course", "hangang-banpo-5k", true);
  await s.putSettings(db, { metronome_bpm: 180 });
  await s.putResume(db, { lineId: "L1", date: TODAY, blockIndex: 1, stepIndex: 2, sec: 30, summary: { left_blocks: 2 }, updatedAt: 3 });
  await s.clearResume(db, 4);
  await s.clearResume(db);
  await s.mergeRuns(db, UUID, UUID2, "watch");
  await s.splitRuns(db, UUID);
  await s.setRestDay(db, TODAY, true, 5, TODAY);
  await s.setRestDay(db, TODAY, false, undefined, TODAY);
  await s.revertRestDay(db, TODAY);
  const used = new Set(db.calls.map((c) => c.fn));
  const names = ["sync_pull", "sync_put_lines", "sync_revert_line", "sync_put_item", "sync_revert_item", "sync_set_favorite", "sync_put_settings", "sync_put_resume", "sync_clear_resume", "merge_runs", "split_runs", "sync_set_rest_day", "sync_revert_rest_day"];
  for (const fn of names) assert.ok(used.has(fn), `${fn} 을 부름`);
  for (const { fn, args } of db.calls) {
    const params = sqlParams(fn);
    const known = new Set(params.map((p) => p.name));
    for (const key of Object.keys(args)) assert.ok(known.has(key), `${fn}: 인자 ${key} 가 SQL 에 없음`);
    for (const p of params) if (!p.optional) assert.ok(p.name in args, `${fn}: 필수 인자 ${p.name} 빠짐`);
  }
  // LIVE_RPC 의 ⑱ 이름은 모두 이 migration 에 있음
  for (const fn of names) assert.match(SYNC_SQL, new RegExp(`create or replace function public\\.${fn}\\(`), fn);
});

test("한도 · 블록 종류 · 몸 자료 열쇠 · 설정 이름이 SQL 과 같음", () => {
  const camel = (k) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()).replace(/Days$/, "Days");
  const rows = [...SYNC_SQL.matchAll(/\('([a-z_]+)', (\d+), (\d+), (\d+)\)/g)];
  assert.equal(rows.length, Object.keys(s.SYNC_LIMITS).length, "한도 개수");
  for (const [, key, def] of rows) assert.equal(s.SYNC_LIMITS[camel(key)], Number(def), `기본값 ${key}`);
  const payload = JSON.parse(/\('sync\.limits', false, '(\{[^']+\})'\)/.exec(SYNC_SQL)[1]);
  for (const [key, value] of Object.entries(payload)) if (key !== "note") assert.equal(s.SYNC_LIMITS[camel(key)], value, `스위치 payload ${key}`);
  const kinds = /coalesce\(b ->> 'kind', ''\) not in \(([^)]+)\)/.exec(SYNC_SQL)[1].split(",").map((k) => k.trim().replace(/'/g, ""));
  assert.deepEqual(kinds, [...s.SYNC_BLOCK_KINDS]);
  const bodyKeys = /'\^\((weight\|[^)]+)\)\$'/.exec(SYNC_SQL)[1];
  assert.equal(s.SYNC_BODY_KEY.source, `^(${bodyKeys})$`);
  const settingKeys = /where k not in \(([\s\S]+?)\)\)/.exec(SYNC_SQL)[1].split(",").map((k) => k.trim().replace(/'/g, ""));
  assert.deepEqual([...settingKeys].sort(), [...s.SYNC_SETTING_KEYS].sort());
  for (const [key, [lo, hi]] of Object.entries(s.SYNC_SETTING_RANGE)) assert.match(SYNC_SQL, new RegExp(`\\('${key}', ${lo}, ${hi}\\)`), `범위 ${key}`);
  for (const [code, text] of Object.entries(s.SYNC_TEXT)) if (code !== "INVALID_INPUT") assert.match(SYNC_SQL, new RegExp(`when '${code}' then '${text}'`), `한 줄 ${code}`);
  for (const text of Object.values(s.SYNC_TEXT)) assert.doesNotMatch(text, /[0-9]/, `오류 한 줄에 숫자 · 날짜 없음: ${text}`);
  // 무료 · 프리미엄 나누기 스위치: 꺼짐 · 숫자 칸 빈 값(정하지 않음)
  const tier = JSON.parse(/\('sync\.tier_limits', false, '(\{[^']+\})'\)/.exec(SYNC_SQL)[1]);
  for (const grade of ["free", "premium"]) assert.deepEqual(tier[grade], { routines: null, workouts: null, favorites: null }, grade);
  // 기획 방 자료형이 이 가지에 들어오면 블록 종류를 그대로 맞춰 봄(가지 v2/blocks-types 25d7511)
  const blocksTypes = fileURLToPath(new URL("../lib/blocks/types.ts", import.meta.url));
  if (existsSync(blocksTypes)) {
    const listed = /BLOCK_KINDS: readonly BlockKind\[\] = \[([^\]]+)\]/.exec(readFileSync(blocksTypes, "utf8"))[1].split(",").map((k) => k.trim().replace(/"/g, ""));
    assert.deepEqual(listed, [...s.SYNC_BLOCK_KINDS], "lib/blocks BLOCK_KINDS 와 같음");
  }
});

test("서버에 몸 자료 · 위치 칸 이름을 만들지 않음", () => {
  const tables = [...SYNC_SQL.matchAll(/create table if not exists public\.(\w+) \(([\s\S]+?)\n\);/g)];
  assert.equal(tables.length, 7);
  for (const [, name, body] of tables) {
    const columns = body.split("\n").map((l) => l.trim().split(/\s+/)[0]).filter((c) => /^[a-z_]+$/.test(c));
    for (const column of columns) assert.doesNotMatch(column, /weight|height|age$|birth|hr|heart|lat|lon|lng|gps|route|polyline|track|coord/, `${name}.${column}`);
  }
});

test("jsonbBytes = Postgres jsonb 글자 길이(': ' · ', ')", () => {
  assert.equal(s.jsonbBytes({ a: 1, b: [1, 2], c: "가" }), new TextEncoder().encode('{"a": 1, "b": [1, 2], "c": "가"}').length);
  assert.equal(s.jsonbBytes([]), 2);
  assert.equal(s.jsonbBytes({ a: undefined, b: null }), '{"b": null}'.length);
});

test("블록 줄 검사 경계값(서버와 같은 코드)", () => {
  assert.equal(s.lineProblem(line(), TODAY), null);
  assert.equal(s.lineProblem(line({ blocks: [] }), TODAY), null, "빈 줄 통과");
  assert.equal(s.lineProblem(line({ slot: null }), TODAY), null);
  assert.equal(s.lineProblem(line({ slot: "noon" }), TODAY), "INVALID_INPUT");
  assert.equal(s.lineProblem(line({ id: "bad id!" }), TODAY), "INVALID_INPUT");
  assert.equal(s.lineProblem(line({ id: "x".repeat(65) }), TODAY), "INVALID_INPUT");
  assert.equal(s.lineProblem(line({ seq: 9 }), TODAY), null);
  assert.equal(s.lineProblem(line({ seq: 10 }), TODAY), "INVALID_INPUT");
  assert.equal(s.lineProblem(line({ date: "2026-02-30" }), TODAY), "INVALID_INPUT");
  assert.equal(s.lineProblem(line({ date: "2028-01-15" }), TODAY), null, "+400일");
  assert.equal(s.lineProblem(line({ date: "2028-01-16" }), TODAY), "SYNC_DATE_RANGE", "+401일");
  assert.equal(s.lineProblem(line({ date: "2025-11-06" }), TODAY), null, "−400일");
  assert.equal(s.lineProblem(line({ date: "2025-11-05" }), TODAY), "SYNC_DATE_RANGE", "−401일");
  assert.equal(s.lineProblem(line({ name: "가".repeat(40) }), TODAY), null);
  assert.equal(s.lineProblem(line({ name: "가".repeat(41) }), TODAY), "INVALID_INPUT");
  const many = (n) => Array.from({ length: n }, (_, i) => blk(`k${i}`, "rest", 1));
  assert.equal(s.lineProblem(line({ blocks: many(12) }), TODAY), null);
  assert.equal(s.lineProblem(line({ blocks: many(13) }), TODAY), "SYNC_TOO_MANY_BLOCKS");
  assert.equal(s.lineProblem(line({ blocks: [{ id: "z", kind: "swim" }] }), TODAY), "INVALID_INPUT");
  assert.equal(s.lineProblem(line({ blocks: [{ kind: "run" }] }), TODAY), "INVALID_INPUT");
  assert.equal(s.lineProblem(line({ blocks: [{ ...blk("a", "run"), note: "가".repeat(6000) }] }), TODAY), "SYNC_TOO_BIG");
  const deep = JSON.parse('{"x":{"x":{"x":{"x":{"x":{"x":{"x":{"x":{"x":1}}}}}}}}}');
  assert.equal(s.lineProblem(line({ blocks: [{ ...blk("a", "run"), ...deep }] }), TODAY), "SYNC_TOO_DEEP");
  // 블록 줄 깊이: blocks › block › workout › steps › step › rest › 값 = 7 (한도 10 안)
  const real = { ...blk("r", "run", 30), workout: { mode: "run", kind: "interval", min: 30, source: "fit", steps: [{ kind: "main", min: 3, effort: "hard", reps: 6, rest: { kind: "jog", min: 2, effort: "rest" } }] } };
  assert.equal(s.lineProblem(line({ blocks: [real] }), TODAY), null);
  for (const bad of [{ weightKg: 70 }, { hr_max: 190 }, { "max-hr": 1 }, { polyline: "x" }, { points: [] }, { me: { birthYear: 1990 } }]) {
    assert.equal(s.lineProblem(line({ blocks: [{ ...blk("a", "run"), workout: { mode: "run", ...bad } }] }), TODAY), "BODY_DATA_NOT_STORED", JSON.stringify(bad));
  }
});

test("설정 검사 경계값 · 몸 자료는 설정에도 없음", () => {
  assert.equal(s.settingsProblem({ metronome_bpm: 150 }), null);
  assert.equal(s.settingsProblem({ metronome_bpm: 220 }), null);
  assert.equal(s.settingsProblem({ metronome_bpm: 149 }), "INVALID_INPUT");
  assert.equal(s.settingsProblem({ metronome_bpm: 221 }), "INVALID_INPUT");
  assert.equal(s.settingsProblem({ metronome_bpm: 180.5 }), "INVALID_INPUT");
  assert.equal(s.settingsProblem({ metronome_bpm: "180" }), "INVALID_INPUT");
  assert.equal(s.settingsProblem({ auto_blocks: "ask", voice: "minji", voice_on: true, fit_level: 8, walk_speed: "brisk" }), null);
  assert.equal(s.settingsProblem({ auto_blocks: "sometimes" }), "INVALID_INPUT");
  assert.equal(s.settingsProblem({ fit_level: 9 }), "INVALID_INPUT");
  assert.equal(s.settingsProblem({ voice: null }), null, "null = 지움");
  assert.equal(s.settingsProblem({ theme: "dark" }), "INVALID_INPUT");
  assert.equal(s.settingsProblem({ weight_kg: 70 }), "BODY_DATA_NOT_STORED");
  assert.equal(s.settingsProblem({}), "INVALID_INPUT");
});

test("같은 달리기 규칙: 시작 600초(경계) · 겹침 70% 넘게", () => {
  const at = (sec) => new Date(Date.UTC(2026, 11, 11, 10, 0, sec)).toISOString();
  assert.deepEqual(s.sameRun({ completedAt: at(0), durationSec: 1800 }, { completedAt: at(41), durationSec: 1841 }), { same: true, startGapSec: 0, overlapPct: 100 });
  assert.equal(s.sameRun({ completedAt: at(0), durationSec: 3000 }, { completedAt: at(600), durationSec: 3000 }).same, true, "600초");
  assert.equal(s.sameRun({ completedAt: at(0), durationSec: 3000 }, { completedAt: at(601), durationSec: 3000 }).same, false, "601초");
  const seventy = s.sameRun({ completedAt: at(1000), durationSec: 1000 }, { completedAt: at(700), durationSec: 1000 });
  assert.deepEqual([seventy.same, seventy.overlapPct], [false, 70], "70% 는 아님");
  const seventyOne = s.sameRun({ completedAt: at(1000), durationSec: 1000 }, { completedAt: at(710), durationSec: 1000 });
  assert.deepEqual([seventyOne.same, seventyOne.overlapPct], [true, 71]);
});

test("보내기 전에 걸리면 서버를 부르지 않음 · 보내는 모양", async () => {
  const db = fakeDb();
  assert.equal((await s.putLines(db, [line({ blocks: [{ ...blk("a", "run"), lat: 37.5 }] })], TODAY)).error.code, "BODY_DATA_NOT_STORED");
  assert.equal((await s.putLines(db, [], TODAY)).error.code, "INVALID_INPUT");
  assert.equal((await s.putLines(db, Array.from({ length: 32 }, (_, i) => line({ id: `L${i}` })), TODAY)).error.code, "SYNC_BATCH_LIMIT");
  assert.equal((await s.putItem(db, { kind: "workout", id: "W", name: "x", body: { mode: "swim" }, updatedAt: 1 })).error.code, "INVALID_INPUT");
  assert.equal((await s.putItem(db, { kind: "routine", id: "R", name: "x", body: { moves: [{ reps: 3 }] }, updatedAt: 1 })).error.code, "INVALID_INPUT");
  assert.equal((await s.putItem(db, { kind: "day", id: "D", name: "", body: { blocks: [] }, updatedAt: 1 })).error.code, "INVALID_INPUT");
  assert.equal((await s.setFavorite(db, "race", "x", true)).error.code, "INVALID_INPUT");
  assert.equal((await s.putResume(db, { lineId: "L1", date: TODAY, blockIndex: 100, stepIndex: 0, sec: 0, updatedAt: 1 })).error.code, "INVALID_INPUT");
  assert.equal((await s.putResume(db, { lineId: "L1", date: TODAY, blockIndex: 0, stepIndex: 0, sec: 0, summary: { lon: 1 }, updatedAt: 1 })).error.code, "BODY_DATA_NOT_STORED");
  assert.equal((await s.mergeRuns(db, UUID, UUID)).error.code, "INVALID_INPUT");
  assert.equal(db.calls.length, 0, "서버 안 부름");
  assert.deepEqual(s.linePayload(line({ name: "  평일 아침 ", seq: 1, updatedAt: 12.6 })),
    { id: "L1", date: TODAY, slot: "am", blocks: line().blocks, client_ms: 13, seq: 1, name: "평일 아침" });
  assert.deepEqual(Object.keys(s.linePayload(line({ slot: undefined }))).sort(), ["blocks", "client_ms", "date", "id", "slot"]);
});

test("받은 줄 → 화면 모양 · 늦게 온 고침은 서버 줄로", async () => {
  const serverLine = { id: "L1", date: TODAY, slot: "pm", seq: 1, name: null, blocks: [blk("q", "walk")], schema_version: 1, client_ms: 99, rev: 3, updated_at: "2026-12-11T01:00:00Z", deleted: false, can_revert: true };
  const db = fakeDb({
    [LIVE_RPC.syncPutLines]: { data: { results: [{ id: "L1", applied: false, line: serverLine }], now: "x" }, error: null },
    [LIVE_RPC.syncPull]: { data: {
      now: "2026-12-11T01:00:00Z", next_since: "2026-12-11T00:59:30Z", full: false, lines: [serverLine],
      items: [{ kind: "day", id: "D1", name: "퇴근 런", body: { blocks: [] }, schema_version: 1, client_ms: 5, rev: 1, updated_at: "t", deleted: false, can_revert: false }],
      favorites: [{ kind: "course", item_id: "a", on: false, updated_at: "t" }],
      settings: { settings: { metronome_bpm: 180 }, rev: 2, updated_at: "t" },
      resume: { line_id: "L1", date: TODAY, block_index: 1, step_index: 2, sec: 30, summary: null, paused_at: "t", client_ms: 7, rev: 1, updated_at: "t", cleared: false },
      merges: [{ id: UUID, timer_id: UUID, watch_id: UUID2, distance_from: "watch", start_gap_sec: 41, overlap_pct: 97, split: false, updated_at: "t",
        merged: { completed_at: "t", duration_sec: 1800, distance_km: 5.03, timer_km: 4.85, watch_km: 5.03, avg_hr: 158, max_hr: null, cadence_spm: 176, elevation_gain_m: 12, plan_session_id: null } }],
    }, error: null },
    [LIVE_RPC.syncRevertLine]: { data: null, error: { message: "NOTHING_TO_REVERT", hint: "되돌릴 것 없음", code: "P0001" } },
  });
  const put = await s.putLines(db, [line()], TODAY);
  assert.equal(put.ok, true);
  assert.deepEqual([put.data[0].applied, put.data[0].line.rev, put.data[0].line.updatedAt, put.data[0].line.slot], [false, 3, 99, "pm"]);
  const pulled = await s.pullSync(db, "2026-12-11T00:00:00Z");
  assert.equal(pulled.ok, true);
  const p = pulled.data;
  assert.equal(p.nextSince, "2026-12-11T00:59:30Z");
  assert.equal(p.lines[0].canRevert, true);
  assert.equal(p.items[0].name, "퇴근 런");
  assert.equal(p.favorites[0].on, false);
  assert.equal(p.settings.settings.metronome_bpm, 180);
  assert.deepEqual([p.resume.blockIndex, p.resume.stepIndex, p.resume.sec], [1, 2, 30]);
  assert.deepEqual([p.merges[0].distanceFrom, p.merges[0].merged.distanceKm, p.merges[0].merged.avgHr, p.merges[0].merged.maxHr], ["watch", 5.03, 158, null]);
  assert.deepEqual(db.calls.find((c) => c.fn === "sync_pull").args, { p_since: "2026-12-11T00:00:00Z" });
  const reverted = await s.revertLine(db, "L1");
  assert.deepEqual([reverted.ok, reverted.error.code, reverted.error.text], [false, "NOTHING_TO_REVERT", "되돌릴 것 없음"]);
});

test("[오늘은 쉬기]: 날짜 경계 · 받은 줄 → activeStreak 에 넣을 날짜", async () => {
  const db = fakeDb({ [LIVE_RPC.syncSetRestDay]: { data: { applied: false, day: { date: TODAY, rest: false, client_ms: 9, rev: 2, updated_at: "t", can_revert: true } }, error: null } });
  assert.equal((await s.setRestDay(db, "2026-12-12", true, 1, TODAY)).ok, true, "내일");
  assert.equal((await s.setRestDay(db, "2026-12-13", true, 1, TODAY)).error.code, "SYNC_DATE_RANGE", "모레");
  assert.equal((await s.setRestDay(db, "2025-11-06", true, 1, TODAY)).ok, true, "−400일");
  assert.equal((await s.setRestDay(db, "2025-11-05", true, 1, TODAY)).error.code, "SYNC_DATE_RANGE", "−401일");
  assert.equal((await s.setRestDay(db, "2026-02-30", true, 1, TODAY)).error.code, "INVALID_INPUT");
  const late = await s.setRestDay(db, TODAY, true, 1, TODAY);
  assert.deepEqual([late.data.applied, late.data.day.rest, late.data.day.rev, late.data.day.canRevert], [false, false, 2, true]);
  assert.deepEqual(db.calls.filter((c) => c.fn === "sync_set_rest_day").length, 3, "걸린 3번은 안 부름");
  const day = (date, rest, rev) => ({ date, rest, rev, updatedAt: 0, serverAt: "", canRevert: false });
  assert.deepEqual(s.restDates([day("2026-12-10", true, 1), day("2026-12-09", true, 1), day("2026-12-10", false, 2), day("2026-12-08", true, 3), day("2026-12-08", false, 1)]), ["2026-12-08", "2026-12-09"]);
});

test("store.ts 모양 창구: pullDays 는 지운 줄을 gone 으로 · pushDays 는 지운 것 먼저 31개씩 · 서버가 이긴 것만", async () => {
  const srv = (extra) => ({ id: "L1", date: TODAY, slot: "am", seq: 0, name: null, blocks: [blk("b1", "run", 30)], schema_version: 1, client_ms: 5, rev: 2, updated_at: "2026-12-11T01:00:00Z", deleted: false, can_revert: false, ...extra });
  const pulled = fakeDb({ [LIVE_RPC.syncPull]: { data: { now: "n", next_since: "2026-12-11T02:00:00Z", full: false, lines: [srv({ name: "아침" }), srv({ id: "L2", deleted: true, blocks: [], client_ms: 9 })] }, error: null } });
  const p = await s.pullDays(pulled, "2026-12-11T00:00:00Z");
  assert.equal(p.ok, true);
  assert.deepEqual(p.data.lines, [{ id: "L1", date: TODAY, slot: "am", blocks: [blk("b1", "run", 30)], name: "아침", updatedAt: 5 }]);
  assert.deepEqual(p.data.gone, [{ id: "L2", at: 9 }]);
  assert.equal(p.data.nextSince, "2026-12-11T02:00:00Z");
  assert.deepEqual(pulled.calls[0].args, { p_since: "2026-12-11T00:00:00Z" });
  const noName = await s.pullDays(fakeDb({ [LIVE_RPC.syncPull]: { data: { lines: [srv({})] }, error: null } }));
  assert.equal("name" in noName.data.lines[0], false, "이름 없는 줄엔 name 칸 없음(BlockLine 과 같게)");
  const failed = await s.pullDays(fakeDb({ [LIVE_RPC.syncPull]: { data: null, error: { code: "42501", message: "AUTH_REQUIRED" } } }));
  assert.equal(failed.ok, false);

  // 보내기: 걸리면 서버를 부르지 않음.
  const quiet = fakeDb();
  assert.equal((await s.pushDays(quiet, { gone: [{ id: "bad id", at: 1 }] }, TODAY)).ok, false);
  assert.equal((await s.pushDays(quiet, { lines: [line({ date: "2020-01-01" })] }, TODAY)).error.code, "SYNC_DATE_RANGE");
  assert.equal(quiet.calls.length, 0);
  const none = await s.pushDays(quiet, {}, TODAY);
  assert.deepEqual(none, { ok: true, data: { lines: [], gone: [], sent: 0 } });
  assert.equal(quiet.calls.length, 0, "보낼 것 없으면 부르지 않음");

  // 40줄 + 지운 것 2 → 31 · 11 두 번, 지운 것이 맨 앞. 서버가 이긴 줄 하나 · 지운 표시가 이긴 것 하나.
  const lines = Array.from({ length: 40 }, (_, i) => line({ id: `N${i}`, updatedAt: 100 + i }));
  const db = fakeDb({ [LIVE_RPC.syncPutLines]: ({ p_lines }) => ({ data: { results: p_lines.map((e) =>
    e.id === "N3" ? { id: "N3", applied: false, line: srv({ id: "N3", client_ms: 999, name: "서버" }) }
      : e.id === "N39" ? { id: "N39", applied: false, line: srv({ id: "N39", deleted: true, blocks: [], client_ms: 888 }) }
      : { id: e.id, applied: true, rev: 1, updated_at: "x" }) }, error: null }) });
  const r = await s.pushDays(db, { lines, gone: [{ id: "G1", at: 50.4 }, { id: "G2", at: 60 }] }, TODAY);
  assert.equal(r.ok, true);
  assert.deepEqual(db.calls.map((c) => c.args.p_lines.length), [31, 11]);
  assert.deepEqual(db.calls[0].args.p_lines.slice(0, 3), [{ id: "G1", deleted: true, client_ms: 50 }, { id: "G2", deleted: true, client_ms: 60 }, s.linePayload(lines[0])]);
  assert.equal(r.data.sent, 42);
  assert.deepEqual(r.data.lines.map((l) => [l.id, l.updatedAt, l.name]), [["N3", 999, "서버"]]);
  assert.deepEqual(r.data.gone, [{ id: "N39", at: 888 }]);

  // 둘째 묶음에서 거절되면 그 오류.
  let n = 0;
  const half = fakeDb({ [LIVE_RPC.syncPutLines]: () => (++n === 2 ? { data: null, error: { code: "P0001", message: "SYNC_DAY_FULL", hint: "하루 줄 수 한도" } } : { data: { results: [] }, error: null }) });
  const r2 = await s.pushDays(half, { lines }, TODAY);
  assert.equal(r2.ok, false);
  assert.equal(half.calls.length, 2);
});
