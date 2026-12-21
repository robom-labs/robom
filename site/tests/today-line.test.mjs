// 오늘 할 것 한 줄(?run=today-<날짜>): 타이머 · 오늘 카드 · 훈련 화면 폰이 같은 줄(lib/train-week/today composeToday)을 읽어요.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

class MemoryStorage {
  #map = new Map();
  getItem(key) { return this.#map.get(key) ?? null; }
  setItem(key, value) { this.#map.set(key, String(value)); }
  removeItem(key) { this.#map.delete(key); }
  clear() { this.#map.clear(); }
}
const local = new MemoryStorage();
globalThis.window = Object.assign(new EventTarget(), { localStorage: local });

const DATE = "2026-12-20";
const S = await import("../lib/sequence/index.ts");
const { composeToday, todayLineId, todayView } = await import("../lib/train-week/today.ts");
const M = await import("../app/today/day-model.ts");
const { markTodayDone } = await import("../components/sequence/record.ts");
const { emptyDays, writeDays, readDays } = await import("../lib/blocks/store.ts");
const { toDayMessage, parseDayMessage } = await import("../lib/blocks/bridge.ts");
const { lineMinutes } = await import("../lib/blocks/types.ts");
const { abilityOf, readSettings, saveSettings } = await import("../lib/train-week/settings.ts");
const { readMe } = await import("../lib/me-values/index.ts");
const { readyModel } = await import("../components/sequence/screen.ts");
const { readLog } = await import("../lib/records/quick.ts");
const { createStored, readPlan, writePlan } = await import("../lib/plan-store/store.ts");
const { programBlockId } = await import("../lib/plan-day/adapter.ts");
const { programDay, programGym, programGymBlockId, programRun } = await import("../lib/train-week/program.ts");
const { addDaysIso } = await import("../lib/dates.ts");
const { startLine } = await import("../lib/blocks/kit.ts");
const { KIT_DATA } = await import("../lib/blocks/kit-data.ts");
const { SETUP_STORAGE_KEY, todaySetup } = await import("../lib/blocks/kit-store.ts");

const run = (over = {}) => ({ id: "r1", kind: "run", title: "40분 이지런", min: 40, workout: { mode: "run", kind: "easy", min: 40, level: 3, source: "fit", steps: [{ kind: "easy", min: 40, effort: 1 }] }, ...over });
const gym = { id: "g1", kind: "strength", title: "코어", min: 10, moves: [{ moveId: "plank", sec: 40, sets: 2, restSec: 20 }] };
const put = (blocks, date = DATE) => writeDays({ ...emptyDays(), lines: [{ id: "l1", date, slot: null, blocks, updatedAt: 1 }] });
const reset = () => local.clear();
const started = (line, made = line) => ({ ...S.newSequence(made, { day: DATE, now: 0, id: "seq1" }), source: S.lineKey(line) });
/** 모든 차례를 끝까지. */
function playThrough(state) {
  let now = 0;
  let s = S.step(state, { type: "start", now }).state;
  for (let guard = 0; s.status !== "done" && guard < 20_000; guard += 1) {
    now += 5_000;
    s = S.step(s, s.status === "gap" ? { type: "go", now } : { type: "tick", now }).state;
  }
  return s;
}

test("줄 id: today-<날짜>만 오늘 줄 · 저장된 줄 id 는 아님 · 훈련 화면이 만드는 id 와 같음", () => {
  assert.equal(S.todayLineDate(todayLineId(DATE)), DATE);
  for (const id of ["l-abc-0", "today-", "today-2026-12-2", "xtoday-2026-12-20", "today-2026-12-20-1", ""]) assert.equal(S.todayLineDate(id), null, id);
});

test("담은 것이 없으면 null · 있으면 준비 운동 → 러닝 → 근력 → 마무리 한 줄", () => {
  reset();
  assert.equal(composeToday(DATE), null);
  put([gym, run()]);
  const line = composeToday(DATE);
  assert.equal(line.id, `today-${DATE}`);
  assert.deepEqual(line.blocks.map((block) => block.kind), ["warmup", "run", "strength", "cooldown"]);
  assert.equal(lineMinutes(line), 60);
});

test("멈춘 진행: 같은 훈련이면 이어 하고, 멈춘 뒤 훈련을 바꿨으면 이어 열지 않음", () => {
  reset();
  put([run(), gym]);
  const kept = started(composeToday(DATE));
  assert.equal(S.sameLine(kept, composeToday(DATE)), true);
  // 저장했다 다시 읽어도(멈춤) 그대로 · 블록 순서는 안 봄
  const paused = S.step(S.step(kept, { type: "start", now: 0 }).state, { type: "pause", now: 5_000 }).state;
  assert.equal(S.sameLine(S.parseSeq(JSON.stringify(paused)), composeToday(DATE)), true);
  assert.equal(S.sameLine(kept, { blocks: [...composeToday(DATE).blocks].reverse() }), true);
  saveSettings({ warm: 10 });
  assert.equal(S.sameLine(kept, composeToday(DATE)), false, "준비 운동 시간을 바꿈");
  saveSettings({ warm: 5 });
  assert.equal(S.sameLine(kept, composeToday(DATE)), true);
  put([run({ id: "r2", title: "20분 템포런" }), gym]);
  assert.equal(S.sameLine(kept, composeToday(DATE)), false, "다른 러닝");
  put([run({ min: 30 }), gym]);
  assert.equal(S.sameLine(kept, composeToday(DATE)), false, "같은 러닝, 다른 시간");
  put([run()]);
  assert.equal(S.sameLine(kept, composeToday(DATE)), false, "근력을 뺌");
  put([run(), gym]);
  saveSettings({ care: false });
  assert.equal(S.sameLine(kept, composeToday(DATE)), false, "준비 운동 · 마무리를 끔");
});

test("끝: 기록에 오늘 줄 id · 끝까지 한 블록은 오늘 끝낸 블록에(근력만 한 날도)", () => {
  reset();
  put([run(), gym]);
  const done = playThrough(started(composeToday(DATE)));
  assert.equal(done.status, "done");
  const saved = S.recordWorkout(S.summarize(done), local, 9);
  assert.equal(saved.run.workout.lineId, `today-${DATE}`);
  assert.equal(readLog(local)[0].workout.lineId, `today-${DATE}`);
  assert.equal(markTodayDone(done, undefined, local), true);
  assert.deepEqual(M.parseDone(local.getItem(M.DONE_STORAGE_KEY), DATE).ids.filter((id) => id === "r1" || id === "g1"), ["r1", "g1"]);

  reset();
  put([gym]);
  const only = playThrough(started(composeToday(DATE)));
  assert.equal(S.recordWorkout(S.summarize(only), local, 9), null, "달리기가 없으면 달리기 기록 없음");
  assert.equal(markTodayDone(only, undefined, local), true);
  assert.deepEqual(M.parseDone(local.getItem(M.DONE_STORAGE_KEY), DATE).ids, ["g1"]);
});

test("프로그램 러닝: 끝까지 하면 프로그램 그날에 완료 + 기록 id · 중간에 그만두거나 내 훈련표 러닝이면 안 남음", () => {
  reset();
  const made = createStored({ km: 10, goal: "finish", goalSec: null, level: 1, mode: "period", weeks: 8, weekdays: [0, 1, 2, 3, 4, 5], today: DATE }, 0);
  assert.equal(made.ok, true);
  const date = made.stored.plan.weeks.flatMap((week) => week.sessions).map((session) => session.date).find((day) => programRun(made.stored, day));
  assert.ok(date, "훈련 있는 날");
  const start = () => ({ ...S.newSequence(composeToday(date), { day: date, now: 0, id: "seq2" }), source: "" });
  writePlan(made.stored, local);
  assert.ok(composeToday(date)?.blocks.some((block) => block.id === programBlockId(made.stored.id, date)), "오늘 할 것 = 프로그램 러닝");

  let stopped = S.step(start(), { type: "start", now: 0 }).state;
  stopped = S.step(S.step(stopped, { type: "tick", now: 30_000 }).state, { type: "stop", now: 31_000 }).state;
  markTodayDone(stopped, undefined, local);
  assert.equal(readPlan(local).marks[date], undefined, "중간에 그만둠");

  const done = playThrough(start());
  const saved = S.recordWorkout(S.summarize(done), local, 9);
  assert.equal(markTodayDone(done, saved.run.id, local), true);
  assert.equal(readPlan(local).marks[date].state, "done");
  assert.equal(readPlan(local).marks[date].runId, saved.run.id);

  writePlan(made.stored, local);
  put([run()], date);
  const mine = playThrough(start());
  assert.equal(markTodayDone(mine, "x", local), true);
  assert.equal(readPlan(local).marks[date], undefined, "내 훈련표 러닝을 한 날");
});

test("프로그램 근력 · 자리와 도구: 기기에 저장된 값으로 만든 줄에도 들어가고, 근력만 한 날도 끝낸 것으로 남음", () => {
  reset();
  const made = createStored({ km: 10, goal: "finish", goalSec: null, level: 1, mode: "period", weeks: 8, weekdays: [1, 3, 5], today: DATE }, 0);
  assert.equal(made.ok, true);
  writePlan(made.stored, local);
  const dates = made.stored.plan.weeks.slice(0, 2).flatMap((week) => Array.from({ length: 7 }, (_, by) => addDaysIso(week.sunday, by)));
  const stand = { floor: false, band: false };
  const date = dates.find((day) => { const { run: their, gym: side } = programDay(made.stored, day, programGym(true, stand)); return !their && side; });
  assert.ok(date, "근력만 있는 날");
  const id = programGymBlockId(made.stored.id, date);
  const line = composeToday(date);
  assert.deepEqual(line.blocks.map((block) => block.id), [id]);
  // 설정 › 근력에서 밴드를 고르면 시작하는 줄도 바뀜
  local.setItem(SETUP_STORAGE_KEY, JSON.stringify({ v: 1, floor: false, band: true, answered: true, closed: 0, today: null, log: [] }));
  assert.notDeepEqual(composeToday(date).blocks[0].moves, line.blocks[0].moves);
  assert.deepEqual(composeToday(date).blocks[0].moves, programDay(made.stored, date, programGym(true, { floor: false, band: true })).gym.refs);
  const done = playThrough({ ...S.newSequence(composeToday(date), { day: date, now: 0, id: "seq3" }), source: "" });
  assert.equal(markTodayDone(done, undefined, local), true);
  assert.deepEqual(M.parseDone(local.getItem(M.DONE_STORAGE_KEY), date).ids, [id]);
  saveSettings({ programGym: false });
  assert.equal(composeToday(date), null);
});

test("끝: 중간에 그만둔 블록 · 건너뛴 블록 · 저장된 줄 · 다른 날은 끝낸 것으로 적지 않음 · [했어요]는 남김", () => {
  reset();
  put([run(), gym]);
  let s = S.step(started(composeToday(DATE)), { type: "start", now: 0 }).state;
  s = S.step(s, { type: "tick", now: 30_000 }).state;
  s = S.step(s, { type: "stop", now: 31_000 }).state;
  assert.equal(s.status, "done");
  assert.equal(markTodayDone(s, undefined, local), false);
  assert.equal(local.getItem(M.DONE_STORAGE_KEY), null);

  const runs = [{ id: "r1", state: "done", sec: 9, sets: 0, estM: 0, m: null }, { id: "g1", state: "skipped", sec: 0, sets: 0, estM: 0, m: null }];
  assert.equal(markTodayDone({ lineId: "l1", runs, startDay: DATE }, undefined, local), false, "저장된 줄은 지금처럼");
  assert.equal(markTodayDone({ lineId: `today-${DATE}`, runs, startDay: "2026-12-21" }, undefined, local), false, "다른 날");
  M.writeDone({ date: DATE, ids: ["x"], rest: false }, local);
  assert.equal(markTodayDone({ lineId: `today-${DATE}`, runs, startDay: DATE }, undefined, local), true);
  assert.deepEqual(M.parseDone(local.getItem(M.DONE_STORAGE_KEY), DATE).ids, ["x", "r1"]);
});

test("오늘 화면 바로 넣기 셋 모두: 넣으면 오늘 할 것에 나오고, 시작하면 준비 운동 · 마무리에 동작이 채워짐(블록 id 그대로)", () => {
  for (const pick of M.QUICK_PICKS) {
    reset();
    const line = M.quickLine(pick, DATE, 1);
    writeDays({ ...emptyDays(), lines: [line] });
    const today = composeToday(DATE);
    const main = line.blocks.filter((block) => block.kind !== "warmup" && block.kind !== "cooldown").map((block) => block.id);
    assert.ok(main.length && main.every((id) => today?.blocks.some((block) => block.id === id)), pick);
    const made = startLine(today, { data: KIT_DATA, setup: todaySetup(DATE), date: DATE, level: 3, recent: () => [] });
    assert.deepEqual(made.line.blocks.map((block) => block.id), today.blocks.map((block) => block.id), pick);
    for (const block of made.line.blocks) if (block.kind === "warmup" || block.kind === "cooldown" || block.kind === "strength") assert.ok(block.moves?.length, `${pick} ${block.title}`);
    // 동작을 채운 뒤에도 같은 훈련으로 알아봐 이어 하기가 됨
    assert.equal(S.sameLine(started(today, made.line), today), true, pick);
  }
});

test("앱으로 넘길 때도 같은 줄", () => {
  reset();
  put([run(), gym]);
  const line = composeToday(DATE);
  const sent = toDayMessage(line.date, [line], (id) => ({ name: id }));
  assert.equal(sent.ok, true);
  const got = parseDayMessage(sent.json);
  assert.equal(got.lines.length, 1);
  assert.equal(got.lines[0].id, `today-${DATE}`);
  assert.deepEqual(got.lines[0].blocks.map((block) => block.id), line.blocks.map((block) => block.id));
});

test("오늘 N분: 준비 운동 · 마무리까지 더해 30분 · 훈련표의 러닝과 근력만 바뀜 · 맞출 것이 없으면 null", () => {
  reset();
  put([run(), gym]);
  const days = readDays();
  const lines = M.fitStored(days, composeToday(DATE), 30);
  writeDays({ ...days, lines });
  assert.equal(lineMinutes(composeToday(DATE)), 30);
  assert.equal(M.fitStored(readDays(), composeToday(DATE), 30), null, "이미 30분");
  assert.equal(M.fitStored({ lines: [] }, composeToday(DATE), 30), null, "훈련표에 없는 것(프로그램)");
});

test("화면 잇기: 타이머는 today-<날짜>를 composeToday 로 · 저장된 줄은 그대로 · 오늘 카드도 composeToday", () => {
  const host = readFileSync(new URL("../components/sequence/SequenceHost.tsx", import.meta.url), "utf8");
  assert.match(host, /return date \? composeToday\(date\) : readDays\(\)\.lines\.find\(\(item\) => item\.id === id\) \?\? null;/);
  assert.match(host, /isToday \? \[line\] : dayLines\(readDays\(\), line\.date\)/);
  assert.match(host, /kept\.lineId === id && \(!isToday \|\| !line \|\| sameLine\(kept, line\)\)/);
  const card = readFileSync(new URL("../app/today/DayCard.tsx", import.meta.url), "utf8");
  assert.match(card, /composeToday\(todayIso\)/);
  assert.equal(M.quickTitle("walkrun"), "걷기·달리기 20분");
});

test("시작 화면의 전체 분 = 폰 카드의 전체 분(동작을 채우며 다시 잰 분으로 바뀌지 않음)", () => {
  reset();
  put([run(), gym]);
  const line = composeToday(DATE);
  const { line: made } = startLine(line, { data: KIT_DATA, setup: todaySetup(DATE), date: DATE, level: 1, recent: () => [] });
  const measured = { ...made, blocks: made.blocks.map((block) => (block.kind === "warmup" ? { ...block, min: block.min - 1 } : block)) };
  const total = lineMinutes(line);
  assert.equal(lineMinutes(measured) === total, false);
  assert.equal(readyModel(S.newSequence(S.keepMinutes(measured, line), { day: DATE, now: 0 })).min, total);
  assert.equal(total, todayView({ days: readDays(), stored: readPlan(), settings: readSettings(), ability: abilityOf(readSettings(), readMe()), date: DATE }, "/train/").totalMin);
});

test("타이머 글: 훈련 화면의 모든 러닝에서 옛 말 0 · 거리 훈련은 거리로 · 색은 훈련 화면의 점과 같음", async () => {
  const { runOptions } = await import("../components/sequence/run-options.ts");
  const { menuOf } = await import("../lib/train-week/menu.ts");
  const { runBlock, TAGS } = await import("../lib/train-week/item.ts");
  const { blockColor, cueSpeech, runNumbers } = await import("../components/sequence/screen.ts");
  const OLD = /블록|조깅|이지(?!런)|지속주|LSD|회복런|템포(?!런)|스트라이드|입문|초급|걷뛰/; // 시안 2판 이름(롱런 · 템포런)은 새 이름
  const COLOR = { easy: "easy", tempo: "tempo", interval: "fast", lsd: "lsd", race: "race", rest: "rest" };
  const me = readMe();
  const base = abilityOf(readSettings(), me);
  let seen = 0;
  for (const ability of [base, { ...base, rec: false, cls: 2 }]) for (const min of [20, 30, 45, 60, 90]) for (const item of menuOf(ability, min)) {
    const line = { id: "today-2026-12-20", date: DATE, slot: null, updatedAt: 1, blocks: [{ ...runBlock(item), id: "r1" }] };
    const [block] = S.buildBlocks(line, runOptions(ability));
    assert.equal(blockColor(block), COLOR[TAGS[item.tag].tone], item.name);
    block.phases.forEach((phase, index) => {
      const nums = runNumbers({ phase, left: phase.sec, nextPhase: block.phases[index + 1] ?? null }, block, index);
      const words = [nums.name, ...nums.cells.map((cell) => cell.value), cueSpeech({ type: "phase", index, phase })];
      assert.ok(words.every((word) => word && !OLD.test(word)), `${item.name}: ${words.join(" / ")}`);
      const step = item.steps[phase.group];
      assert.equal(!!phase.goal, (phase.type === "rest" ? step.rest.m : step.m) != null, `${item.name}: 거리로 정한 구간만 거리 글`);
      seen += 1;
    });
  }
  assert.ok(seen > 100);
  const dict = JSON.parse(readFileSync(new URL("../data/moves/moves.json", import.meta.url), "utf8"));
  assert.deepEqual(dict.moves.map((move) => move.name).filter((name) => OLD.test(name)), [], "동작 이름에도 옛 말 0");
});
