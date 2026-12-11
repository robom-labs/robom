// 블록 줄 기기 저장(lib/blocks/store) · 앱으로 하루 보내기(lib/blocks/bridge) 시험 — ⑱-16 · ⑱-18 · ⑱-4.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";
import { pathToFileURL } from "node:url";

register("./support/ts-resolve.mjs", import.meta.url);
const S = await import("../lib/blocks/store.ts");
const Br = await import("../lib/blocks/bridge.ts");

const memory = () => {
  const map = new Map();
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: (key) => map.delete(key), map };
};
const run = (min = 30) => ({ kind: "run", title: "이지런", min, workout: { mode: "run", kind: "easy", min, steps: [{ kind: "warmup", min: 5, effort: 1 }, { kind: "easy", min: min - 10, effort: 1 }, { kind: "cooldown", min: 5, effort: 1 }], source: "fit" } });
const warm = { kind: "warmup", title: "준비 운동", min: 5, moves: [{ moveId: "leg-swing", sec: 30, sets: 1, restSec: 0 }] };
const gym = { kind: "strength", title: "근력", min: 15, moves: [{ moveId: "squat", reps: 10, sets: 2, restSec: 20 }] };
const ok = (edit) => {
  assert.ok(edit.ok, `고치기 실패: ${edit.reason}`);
  return edit.days;
};
const WED = "2026-12-09"; // 수요일(주: 12/6 일 ~ 12/12 토)

test("주 보기: 일 ~ 토 7날 · 하루 분 · 주 합계(제안 블록은 빼고)", () => {
  assert.deepEqual(S.weekDates(WED), ["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"]);
  let days = ok(S.insertBlock(S.emptyDays(), warm, { date: WED }, 1));
  days = ok(S.insertBlock(days, run(30), { date: WED }, 2));
  days = ok(S.insertBlock(days, { ...gym, suggested: true }, { date: WED }, 3));
  days = ok(S.insertBlock(days, run(40), { date: "2026-12-12" }, 4));
  const week = S.weekView(days, "2026-12-11");
  assert.equal(week.sunday, "2026-12-06");
  assert.deepEqual(week.days.map((day) => day.min), [0, 0, 0, 35, 0, 0, 40]);
  assert.equal(week.min, 75);
});

test("넣기: 자리 지정 · 하루 2줄(아침 · 저녁)까지 · 세 번째 줄은 막힘", () => {
  let days = ok(S.insertBlock(S.emptyDays(), run(30), { date: WED }, 1));
  days = ok(S.insertBlock(days, warm, { date: WED, index: 0 }, 2));
  assert.deepEqual(S.dayLines(days, WED)[0].blocks.map((block) => block.kind), ["warmup", "run"]);
  assert.equal(S.dayLines(days, WED)[0].slot, null);
  days = ok(S.insertBlock(days, gym, { date: WED, slot: "pm" }, 3));
  const lines = S.dayLines(days, WED);
  assert.deepEqual(lines.map((line) => line.slot), ["am", "pm"], "두 번째 줄이 생기면 아침 · 저녁으로 나뉨");
  assert.deepEqual(lines[1].blocks.map((block) => block.kind), ["strength"]);
  const full = S.insertBlock(days, warm, { date: WED, slot: null }, 4);
  assert.deepEqual(full, { ok: false, reason: "day-full" });
  days = ok(S.insertBlock(days, warm, { date: WED, slot: "pm", index: 0 }, 5));
  assert.deepEqual(S.dayLines(days, WED)[1].blocks.map((block) => block.kind), ["warmup", "strength"]);
  const ids = days.lines.flatMap((line) => line.blocks.map((block) => block.id));
  assert.equal(new Set(ids).size, ids.length, "블록 id 는 겹치지 않음");
  assert.ok(days.lines.every((line) => line.updatedAt >= 1));
});

test("빼기 · 줄 안 순서 바꾸기 · 되돌리기(바로 전 하나)", () => {
  let days = ok(S.insertBlock(S.emptyDays(), warm, { date: WED }, 1));
  days = ok(S.insertBlock(days, run(30), { date: WED }, 2));
  days = ok(S.insertBlock(days, gym, { date: WED }, 3));
  const line = S.dayLines(days, WED)[0];
  const moved = ok(S.reorderBlock(days, line.id, 2, 0, 4));
  assert.deepEqual(S.dayLines(moved, WED)[0].blocks.map((block) => block.kind), ["strength", "warmup", "run"]);
  assert.equal(moved.undo.what, "reorder");
  assert.deepEqual(S.reorderBlock(moved, line.id, 1, 1, 5), { ok: false, reason: "same" });
  const removed = ok(S.removeBlock(moved, line.blocks[0].id, 6));
  assert.deepEqual(S.dayLines(removed, WED)[0].blocks.map((block) => block.kind), ["strength", "run"]);
  const back = S.undoDays(removed);
  assert.deepEqual(S.dayLines(back, WED)[0].blocks.map((block) => block.kind), ["strength", "warmup", "run"]);
  assert.equal(S.undoDays(back), null, "되돌리기는 한 번");
  // 마지막 블록을 빼면 줄도 지워지고 지운 표시가 남음
  let single = ok(S.insertBlock(S.emptyDays(), run(30), { date: WED }, 1));
  const only = single.lines[0];
  single = ok(S.removeBlock(single, only.blocks[0].id, 7));
  assert.equal(single.lines.length, 0);
  assert.deepEqual(single.gone, [{ id: only.id, at: 7 }]);
  assert.deepEqual(S.removeBlock(single, "없음", 8), { ok: false, reason: "no-block" });
});

test("날에서 날로 옮기기 · 프로그램 블록은 같은 주 안에서만(⑱-18)", () => {
  let days = ok(S.insertBlock(S.emptyDays(), run(30), { date: WED }, 1));
  days = ok(S.insertBlock(days, { ...run(40), program: { id: "first5k", week: 2, index: 1 } }, { date: WED }, 2));
  const [mine, prog] = S.dayLines(days, WED)[0].blocks;
  const moved = ok(S.moveBlock(days, mine.id, { date: "2026-12-10" }, 3));
  assert.deepEqual(S.dayLines(moved, WED)[0].blocks.map((block) => block.id), [prog.id]);
  assert.deepEqual(S.dayLines(moved, "2026-12-10")[0].blocks.map((block) => block.id), [mine.id], "id 그대로 옮겨짐");
  assert.deepEqual(S.moveBlock(moved, prog.id, { date: "2026-12-13" }, 4), { ok: false, reason: "program-week" }, "다음 주(12/13 일)로는 안 됨");
  const inWeek = ok(S.moveBlock(moved, prog.id, { date: "2026-12-12" }, 5));
  assert.equal(S.dayLines(inWeek, WED).length, 0, "빈 줄은 지워짐");
  assert.deepEqual(S.dayLines(inWeek, "2026-12-12")[0].blocks[0].program, { id: "first5k", week: 2, index: 1 }, "프로그램 딱지 그대로");
  // 같은 줄 안에서도 옮기기(index)
  let three = ok(S.insertBlock(S.emptyDays(), warm, { date: WED }, 1));
  three = ok(S.insertBlock(three, run(30), { date: WED }, 2));
  three = ok(S.insertBlock(three, gym, { date: WED }, 3));
  const first = S.dayLines(three, WED)[0].blocks[0];
  const end = ok(S.moveBlock(three, first.id, { date: WED, index: 9 }, 4));
  assert.deepEqual(S.dayLines(end, WED)[0].blocks.map((block) => block.kind), ["run", "strength", "warmup"]);
});

test("복사(Alt 끌기): 새 id · 프로그램 딱지 없음 · 원래 블록은 그대로", () => {
  let days = ok(S.insertBlock(S.emptyDays(), { ...run(40), program: { id: "first5k", week: 1, index: 0 } }, { date: WED }, 1));
  const source = days.lines[0].blocks[0];
  days = ok(S.copyBlock(days, source.id, { date: "2026-12-20" }, 2));
  const copy = S.dayLines(days, "2026-12-20")[0].blocks[0];
  assert.notEqual(copy.id, source.id);
  assert.equal(copy.program, undefined);
  assert.deepEqual(copy.workout, source.workout);
  copy.workout.steps[0].min = 99;
  assert.equal(S.findBlock(days, source.id).block.workout.steps[0].min, 5, "복사본을 고쳐도 원래 것은 안 바뀜");
  assert.equal(days.undo.what, "copy");
});

test('"지난주처럼": 주 통째 복사 · 받는 주 프로그램 블록은 남고 보내는 주 프로그램은 안 옮김', () => {
  let days = ok(S.insertBlock(S.emptyDays(), warm, { date: "2026-12-02" }, 1)); // 지난주 수
  days = ok(S.insertBlock(days, run(30), { date: "2026-12-02" }, 2));
  days = ok(S.insertBlock(days, { ...run(20), program: { id: "p", week: 1, index: 0 } }, { date: "2026-12-04" }, 3)); // 지난주 금(프로그램)
  days = ok(S.insertBlock(days, gym, { date: "2026-12-05", slot: "pm" }, 4)); // 지난주 토 저녁
  days = ok(S.insertBlock(days, gym, { date: "2026-12-07" }, 5)); // 이번 주 월(내 블록 → 바뀜)
  days = ok(S.insertBlock(days, { ...run(25), program: { id: "p", week: 2, index: 0 } }, { date: WED }, 6)); // 이번 주 수(프로그램 → 남음)
  const next = ok(S.copyWeek(days, "2026-12-03", "2026-12-08", 7));
  assert.equal(S.dayLines(next, "2026-12-07").length, 0, "월요일 내 블록은 지난주처럼(없음)");
  assert.deepEqual(S.dayLines(next, WED)[0].blocks.map((block) => [block.kind, block.min, !!block.program]), [["run", 25, true], ["warmup", 5, false], ["run", 30, false]], "프로그램 블록은 제자리(0번째)에 남음");
  assert.equal(S.dayLines(next, "2026-12-11").length, 0, "지난주 프로그램 블록은 안 옮김");
  assert.equal(S.dayLines(next, "2026-12-12")[0].slot, "pm", "시간대도 그대로");
  assert.equal(S.dayLines(next, "2026-12-02")[0].blocks.length, 2, "지난주는 그대로");
  const ids = next.lines.flatMap((line) => line.blocks.map((block) => block.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(next.undo.what, "copy-week");
  assert.deepEqual(S.copyWeek(days, "2026-12-14", WED, 8), { ok: false, reason: "empty-week" });
  assert.deepEqual(S.copyWeek(days, WED, "2026-12-12", 8), { ok: false, reason: "same" });
});

test('"내 하루 저장" → 내 루틴 목록 → 다른 날에 한 번에 넣기', () => {
  let days = ok(S.insertBlock(S.emptyDays(), warm, { date: WED }, 1));
  days = ok(S.insertBlock(days, run(30), { date: WED }, 2));
  days = ok(S.insertBlock(days, { ...gym, suggested: true }, { date: WED }, 3));
  const saved = S.saveDay(days, days.lines[0].id, "  퇴근 뒤 기본  ", 4);
  assert.ok(saved.ok);
  assert.equal(saved.saved.name, "퇴근 뒤 기본");
  assert.deepEqual(saved.saved.blocks.map((block) => block.kind), ["warmup", "run"], "흐린 제안은 저장 안 함");
  days = ok(S.useSaved(saved.days, saved.saved.id, { date: "2026-12-10" }, 5));
  const used = S.dayLines(days, "2026-12-10")[0].blocks;
  assert.deepEqual(used.map((block) => block.kind), ["warmup", "run"]);
  assert.ok(used.every((block) => !saved.saved.blocks.some((item) => item.id === block.id)), "넣을 때마다 새 id");
  assert.equal(S.removeSaved(days, saved.saved.id).mine.length, 0);
  assert.deepEqual(S.useSaved(days, "없음", { date: WED }, 6), { ok: false, reason: "no-saved" });
  assert.equal(S.saveDay(days, "없음", "x", 7).ok, false);
});

test("두 기기 맞추기: 나중 것이 남고 진 쪽은 되돌리기 후보 · 지운 줄은 안 되살아남 · 하루 2줄 정리", () => {
  const line = (id, date, updatedAt, title, slot = null) => ({ id, date, slot, updatedAt, blocks: [{ id: `${id}-b`, kind: "run", title, min: 30 }] });
  const local = { ...S.emptyDays(), lines: [line("a", WED, 10, "PC 것"), line("b", "2026-12-10", 50, "이 기기만"), line("c", "2026-12-11", 5, "지울 것")] };
  const remote = { lines: [line("a", WED, 20, "폰 것"), line("c", "2026-12-11", 5, "지울 것"), line("d", "2026-12-12", 7, "폰만")], gone: [{ id: "c", at: 30 }] };
  const merged = S.mergeLines(local, remote);
  assert.deepEqual(merged.lines.map((item) => [item.id, item.blocks[0].title]), [["a", "폰 것"], ["b", "이 기기만"], ["d", "폰만"]]);
  assert.deepEqual(merged.lost.map((item) => [item.id, item.blocks[0].title]), [["a", "PC 것"]]);
  assert.deepEqual(merged.gone, [{ id: "c", at: 30 }]);
  const { days, lost } = S.mergeDays(local, remote, 99);
  assert.equal(lost.length, 1);
  assert.equal(days.undo.what, "sync");
  assert.equal(S.undoDays(days).lines.find((item) => item.id === "a").blocks[0].title, "PC 것", "되돌리면 이 기기 것");
  // 지운 뒤에 다시 고친 줄은 살아요
  const revived = S.mergeLines({ lines: [line("c", WED, 40, "다시 고침")] }, { lines: [], gone: [{ id: "c", at: 30 }] });
  assert.equal(revived.lines.length, 1);
  assert.equal(revived.gone.length, 0);
  // 같은 날 세 줄(두 기기에서 따로 만듦) → 새 2줄만, 시간대 나눔
  const crowd = S.mergeLines({ lines: [line("x", WED, 1, "가장 옛것", "am"), line("y", WED, 3, "둘째", "am")] }, { lines: [line("z", WED, 5, "가장 새것", "am")] });
  assert.deepEqual(crowd.lines.map((item) => [item.id, item.slot]), [["z", "am"], ["y", "pm"]]);
  assert.deepEqual(crowd.lost.map((item) => item.id), ["x"]);
  // 이긴 게 없으면 되돌리기는 그대로
  const quiet = S.mergeDays(local, { lines: [] }, 1);
  assert.equal(quiet.days.undo, null);
  assert.equal(quiet.days.lines.length, 3);
});

test("기기 저장: 쓰기 → 읽기 같음 · 틀린 글자는 빈 것 · 틀린 블록은 버림", () => {
  const store = memory();
  let days = ok(S.insertBlock(S.emptyDays(), run(30), { date: WED }, 1));
  days = S.saveDay(days, days.lines[0].id, "기본", 2).days;
  assert.equal(S.writeDays(days, store), true);
  assert.deepEqual(S.readDays(store), JSON.parse(JSON.stringify(days)));
  assert.ok(store.map.has(S.DAYS_STORAGE_KEY) && S.DAYS_STORAGE_KEY === "robom:days:v1");
  assert.deepEqual(S.parseDays("{깨짐"), S.emptyDays());
  assert.deepEqual(S.parseDays(JSON.stringify({ v: 2, lines: [] })), S.emptyDays());
  const bad = S.parseDays(JSON.stringify({ v: 1, lines: [{ id: "l", date: WED, slot: null, updatedAt: 1, blocks: [{ id: "b", kind: "fly", title: "x", min: 3 }, { id: "c", kind: "run", title: "달리기", min: 30 }] }, { id: "m", date: "12/9", slot: null, updatedAt: 1, blocks: [] }] }));
  assert.deepEqual(bad.lines.map((line) => line.blocks.map((block) => block.id)), [["c"]]);
  assert.equal(S.writeDays(days, null), false, "저장 못 하면 false(된 척 안 함)");
  assert.equal(typeof S.subscribeDays(() => {}), "function");
});

// ── 앱으로 하루 보내기 ──

const dayFixture = () => {
  let days = ok(S.insertBlock(S.emptyDays(), warm, { date: WED }, 1));
  days = ok(S.insertBlock(days, { kind: "run", title: "인터벌 400m × 8 — 아주 긴 제목이 앱 한도 마흔 글자를 넘어가면 잘려요", min: 40, workout: { mode: "run", kind: "interval", min: 40, level: 5, steps: [{ kind: "warmup", min: 10, effort: 1 }, { kind: "interval", m: 400, effort: 3, reps: 8, rest: { kind: "jog", min: 1.5, effort: 1 } }, { kind: "cooldown", min: 8, effort: 1 }], source: "fit" } }, { date: WED }, 2));
  days = ok(S.insertBlock(days, { ...gym, suggested: true }, { date: WED }, 3));
  days = ok(S.insertBlock(days, { kind: "walk", title: "편하게 걷기", min: 20, workout: { mode: "walk", kind: "easy", min: 20, speed: "easy", steps: [{ kind: "walk", min: 20, effort: 1 }], source: "fit" } }, { date: WED, slot: "pm" }, 4));
  return days;
};

test("robom:day 만들기 → 되읽기 같음 · 제목 40자 · 제안 블록 빠짐 · 몸 자료 없음", () => {
  const days = dayFixture();
  const made = Br.toDayMessage(WED, days.lines, (id) => (id === "leg-swing" ? { name: "다리 흔들기", sides: true } : undefined));
  assert.ok(made.ok);
  assert.equal(made.msg.type, "robom:day");
  assert.equal(made.msg.lines.length, 2);
  assert.deepEqual(made.msg.lines.map((line) => line.slot), ["am", "pm"]);
  assert.deepEqual(made.msg.lines[0].blocks.map((block) => block.kind), ["warmup", "run"], "흐린 제안은 안 보냄");
  assert.equal(Array.from(made.msg.lines[0].blocks[1].title).length, 40);
  assert.deepEqual(made.msg.lines[0].blocks[0].moves, [{ moveId: "leg-swing", name: "다리 흔들기", sets: 1, restSec: 0, sec: 30, sides: true }]);
  assert.deepEqual(Object.keys(made.msg.lines[0].blocks[1].workout).sort(), ["kind", "min", "mode", "steps"], "수준 · 출처 같은 칸은 안 실음");
  assert.ok(!/weight|height|age|hr|몸무게|심박/.test(made.json));
  assert.deepEqual(Br.parseDayMessage(made.json), made.msg);
  assert.deepEqual(Br.toDayMessage("2026-12-01", days.lines), { ok: false, reason: "no-blocks" });
});

test("robom:day 한도: 앱과 같은 검사(구간 60 · 분 600 · m 100000 · 반복 40) — 넘으면 고치지 않고 실패", () => {
  const steps = (list) => [{ id: "l", date: WED, slot: null, updatedAt: 1, blocks: [{ id: "b", kind: "run", title: "달리기", min: 30, workout: { mode: "run", kind: "easy", min: 30, steps: list, source: "custom" } }] }];
  const one = { kind: "easy", min: 1, effort: 1 };
  assert.ok(Br.toDayMessage(WED, steps(Array(60).fill(one))).ok);
  assert.deepEqual(Br.toDayMessage(WED, steps(Array(61).fill(one))), { ok: false, reason: "bad-block", blockId: "b" });
  assert.equal(Br.toDayMessage(WED, steps([{ kind: "easy", min: 601, effort: 1 }])).ok, false);
  assert.equal(Br.toDayMessage(WED, steps([{ kind: "easy", m: 100001, effort: 1 }])).ok, false);
  assert.ok(Br.toDayMessage(WED, steps([{ kind: "easy", m: 100000, effort: 1 }])).ok);
  assert.equal(Br.toDayMessage(WED, steps([{ kind: "interval", m: 400, effort: 3, reps: 41, rest: { kind: "jog", min: 1, effort: 1 } }])).ok, false);
  assert.equal(Br.toDayMessage(WED, steps([{ kind: "easy", min: 5, m: 1000, effort: 1 }])).ok, false, "분 · m 둘 다는 안 됨");
  assert.equal(Br.toDayMessage(WED, steps([{ kind: "easy", min: 5, effort: 4 }])).ok, false);
});

test("robom:day 되읽기: 틀린 모양은 null", () => {
  const good = Br.toDayMessage(WED, dayFixture().lines);
  assert.ok(good.ok);
  const bad = (change) => {
    const copy = JSON.parse(good.json);
    change(copy);
    return Br.parseDayMessage(JSON.stringify(copy));
  };
  assert.equal(Br.parseDayMessage("{깨짐"), null);
  assert.equal(Br.parseDayMessage(JSON.stringify({ type: "robom:run", steps: [] })), null);
  assert.equal(bad((msg) => (msg.v = 2)), null);
  assert.equal(bad((msg) => (msg.date = "12/9")), null);
  assert.equal(bad((msg) => (msg.lines = [])), null);
  assert.equal(bad((msg) => msg.lines.push(msg.lines[0], msg.lines[0])), null, "줄 3개");
  assert.equal(bad((msg) => (msg.lines[0].slot = "noon")), null);
  assert.equal(bad((msg) => (msg.lines[0].blocks[0].kind = "yoga")), null);
  assert.equal(bad((msg) => (msg.lines[0].blocks[1].workout.steps = [])), null);
  assert.equal(bad((msg) => (msg.lines[0].blocks[1].workout.kind = "sprint")), null);
  assert.equal(bad((msg) => (msg.lines[0].blocks[1].workout.steps[0].kind = "fly")), null);
  assert.equal(bad((msg) => (msg.lines[0].blocks[0].moves[0].sets = 0)), null);
  assert.equal(bad((msg) => (msg.lines[0].blocks[0].moves[0].reps = 10)), null, "횟수 · 초 둘 다는 안 됨");
  assert.equal(bad((msg) => (msg.lines[0].blocks[0].min = 0)), null);
  assert.equal(Br.parseDayMessage("x".repeat(Br.DAY_LIMITS.chars + 1)), null);
  // 긴 제목은 되읽을 때도 40자
  const long = bad((msg) => (msg.lines[0].blocks[0].title = "가".repeat(80)));
  assert.equal(long.lines[0].blocks[0].title.length, 40);
});

test("sendDayToApp: 웹뷰가 있을 때만 보냄 · 없으면 false(보낸 척 안 함)", () => {
  const made = Br.toDayMessage(WED, dayFixture().lines);
  const sent = [];
  assert.equal(Br.sendDayToApp(made, { ReactNativeWebView: { postMessage: (data) => sent.push(data) } }), true);
  assert.deepEqual(sent, [made.json]);
  assert.equal(Br.sendDayToApp(made, {}), false);
  assert.equal(Br.sendDayToApp(made, undefined), false);
  assert.equal(Br.sendDayToApp({ ok: false, reason: "no-blocks" }, { ReactNativeWebView: { postMessage: () => sent.push("x") } }), false);
  assert.equal(sent.length, 1);
});

const APP_WORKOUT = "/Volumes/러닝봄작업/robom-app/src/apps/mobile/robom/run/workout.ts";
test("앱 파일이 있으면: 블록마다 steps 를 앱 parseSiteRun 이 그대로 받음", { skip: !existsSync(APP_WORKOUT) && "앱 저장소 없음(CI)" }, async () => {
  const app = await import(pathToFileURL(APP_WORKOUT).href);
  const made = Br.toDayMessage(WED, dayFixture().lines);
  for (const line of made.msg.lines) for (const block of line.blocks) {
    if (!block.workout) continue;
    const got = app.parseSiteRun(JSON.stringify({ type: "robom:run", title: block.title, steps: block.workout.steps }));
    assert.ok(got, `${block.title}: 앱이 받음`);
    assert.equal(got.title, block.title);
  }
});
