// 내 플랜 판(lib/plan-day, ⑱-3 · 16 · 18): 목록 id ↔ 저장 · 끌기 한 일 → 저장 · 저절로 넣어 주기 · 하루 합계 · ! 조건 ·
// 프로그램 블록 같은 주 안 옮기기 · 플랜 세션 어댑터(옛 저장 그대로) · 오늘 N분 · 블록 안 고치기 · 그만두기.
//   node --experimental-strip-types --test tests/plan-day.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const P = await import("../lib/plan-day/index.ts");
const S = await import("../lib/blocks/store.ts");
const PS = await import("../lib/plan-store/store.ts");

const ok = (edit) => {
  assert.ok(edit.ok, `고치기 실패: ${edit.reason}`);
  return edit.days;
};
const WED = "2026-12-09"; // 주: 12/6 일 ~ 12/12 토
const THU = "2026-12-10";
const NEXT_MON = "2026-12-14";
const run = (kind = "easy", min = 30) => P.workoutBlock("run", kind, min, 5);
const MOVES = { squat: { name: "스쿼트", dose: { unit: "reps", value: 12, sets: 2, perSide: false } }, "calf-stretch": { name: "종아리", dose: { unit: "sec", value: 30, sets: 1, perSide: true } }, "a-march": { name: "A 행진", dose: { unit: "m", value: 20, sets: 2, perSide: false } } };
const moveOf = (id) => MOVES[id];
const kinds = (days, date) => S.dayLines(days, date).map((line) => line.blocks.map((block) => `${block.kind}${block.suggested ? "?" : ""}`));

test("목록 id: 날짜~시간대 · 빈 날도 목록 하나 · 줄 하나면 다른 시간대 빈 자리", () => {
  assert.equal(P.listKey(WED, null), "2026-12-09~x");
  assert.deepEqual(P.parseKey("2026-12-09~pm"), { date: WED, slot: "pm" });
  assert.equal(P.parseKey("월~x"), null);
  assert.deepEqual(P.dayLists(S.emptyDays(), WED).map((item) => item.key), ["2026-12-09~x"]);
  const days = ok(S.insertBlock(S.emptyDays(), run(), { date: WED }, 1));
  const lists = P.dayLists(days, WED);
  assert.deepEqual(lists.map((item) => [item.key, item.extra]), [["2026-12-09~x", false], ["2026-12-09~pm", true]]);
  const { lists: board } = P.boardLists(days, S.weekDates(WED));
  assert.equal(Object.keys(board).length, 8, "7날 + 저녁 빈 자리 하나");
  assert.equal(board["2026-12-09~x"].length, 1);
});

test("끌기 한 일 → 저장: 날에서 날로 · 칸 안 순서 · 복사 · 빼기 · 되돌리기", () => {
  let days = ok(S.insertBlock(S.emptyDays(), run("easy"), { date: WED }, 1));
  days = ok(S.insertBlock(days, P.routineBlock(P.routineById("strength-10"), moveOf), { date: WED }, 2));
  const [a, b] = S.dayLines(days, WED)[0].blocks;
  // 칸 안 순서: b 를 0번째로
  days = ok(P.applyDrag(days, { kind: "move", item: b, from: { list: `${WED}~x`, index: 1 }, to: { list: `${WED}~x`, index: 0 } }, 3));
  assert.deepEqual(kinds(days, WED), [["strength", "run"]]);
  // 다른 날(빈 날)로
  days = ok(P.applyDrag(days, { kind: "move", item: a, from: { list: `${WED}~x`, index: 1 }, to: { list: `${THU}~x`, index: 0 } }, 4));
  assert.deepEqual(kinds(days, THU), [["run"]]);
  // 되돌리기 한 번
  const back = S.undoDays(days);
  assert.deepEqual(kinds(back, WED), [["strength", "run"]]);
  // Alt 복사: 새 id
  days = ok(P.applyDrag(days, { kind: "copy", item: { ...a, id: "x~2" }, source: a, from: { list: `${THU}~x`, index: 0 }, to: { list: `${WED}~x`, index: 1 } }, 5));
  const ids = days.lines.flatMap((line) => line.blocks.map((block) => block.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(kinds(days, WED), [["strength", "run"]]);
  // 저녁 빈 자리에 놓으면 아침 · 저녁 두 줄
  days = ok(P.applyDrag(days, { kind: "move", item: S.dayLines(days, THU)[0].blocks[0], from: { list: `${THU}~x`, index: 0 }, to: { list: `${WED}~pm`, index: 0 } }, 6));
  assert.deepEqual(S.dayLines(days, WED).map((line) => line.slot), ["am", "pm"]);
  // 빼기
  const gone = S.dayLines(days, WED)[1].blocks[0];
  days = ok(P.applyDrag(days, { kind: "remove", item: gone, from: { list: `${WED}~pm`, index: 0 } }, 7));
  assert.equal(S.dayLines(days, WED).length, 1);
});

test("저절로 넣어 주기: 늘 넣기(바로 들어감 + 동작 채움) · 묻기(흐린 제안) · 안 넣기 · 한 번에 되돌리기", () => {
  const always = ok(P.addBlock(S.emptyDays(), run("interval"), `${WED}~x`, undefined, 1, "always", moveOf));
  assert.deepEqual(kinds(always, WED), [["warmup", "run", "cooldown"]]);
  assert.equal(S.undoDays(always).lines.length, 0, "넣기 + 앞뒤가 한 번에 되돌려짐");
  const ask = ok(P.addBlock(S.emptyDays(), run("easy"), `${WED}~x`, undefined, 1, "ask"));
  assert.deepEqual(kinds(ask, WED), [["warmup?", "run", "cooldown?"]]);
  assert.equal(P.dayMinutes(S.dayLines(ask, WED)), 30, "흐린 제안은 합계 밖");
  const wu = S.dayLines(ask, WED)[0].blocks[0];
  const accepted = ok(P.acceptBlock(ask, wu.id, 2, (id) => ({ "brisk-walk": MOVES.squat })[id] ?? MOVES.squat));
  assert.deepEqual(kinds(accepted, WED), [["warmup", "run", "cooldown?"]]);
  assert.ok(S.dayLines(accepted, WED)[0].blocks[0].moves.length > 0, "제안을 넣으면 루틴 동작이 채워짐");
  const never = ok(P.addBlock(S.emptyDays(), run("easy"), `${WED}~x`, undefined, 1, "never"));
  assert.deepEqual(kinds(never, WED), [["run"]]);
  // 이미 앞에 준비가 있으면 다시 넣지 않음
  let days = ok(S.insertBlock(S.emptyDays(), P.routineBlock(P.routineById("warmup-5"), moveOf), { date: WED }, 1));
  days = ok(P.addBlock(days, run("easy"), `${WED}~x`, undefined, 2, "always"));
  assert.deepEqual(kinds(days, WED), [["warmup", "run", "cooldown"]]);
  // 입문 · 초급은 늘 넣기가 기본, 그 밖엔 묻기. 고른 값이 먼저.
  assert.equal(P.autoOf({}, 3), "always");
  assert.equal(P.autoOf({}, 6), "ask");
  assert.equal(P.autoOf({ auto: "never" }, 3), "never");
  assert.equal(P.autoOf({}, null), "ask");
});

test("하루 합계 · 힘든 훈련 둘 ! · 완주 전날 ! (막지 않음)", () => {
  let days = ok(S.insertBlock(S.emptyDays(), run("tempo", 30), { date: WED }, 1));
  days = ok(S.insertBlock(days, { kind: "strength", title: "근력", min: 15 }, { date: WED }, 2));
  assert.equal(P.dayMinutes(S.dayLines(days, WED)), 45);
  assert.equal(P.dayCount(S.dayLines(days, WED)), 2);
  assert.equal(P.dayWarn(days, WED).hard, false);
  days = ok(S.insertBlock(days, run("interval", 30), { date: WED, slot: "pm" }, 3));
  assert.equal(P.dayWarn(days, WED).hard, true, "템포 + 인터벌 같은 날(아침 · 저녁 줄 달라도)");
  assert.equal(P.warnLabel(P.dayWarn(days, WED)), "힘든 훈련 둘");
  // 흐린 제안 · 이지런은 힘든 훈련 아님
  assert.equal(P.isHard({ kind: "run", workout: { kind: "interval" }, suggested: true }), false);
  assert.equal(P.isHard(run("easy")), false);
  // 완주 날(goalKm) 전날 훈련
  const finish = { kind: "run", title: "5K 완주", min: 45, workout: { mode: "run", kind: "easy", min: 45, steps: [{ kind: "easy", m: 5000, effort: 1 }], source: "program", goalKm: 5 } };
  days = ok(S.insertBlock(days, finish, { date: THU }, 4));
  assert.equal(P.dayWarn(days, WED).beforeFinish, true);
  assert.equal(P.dayWarn(days, THU).finish, true);
  assert.equal(P.warnOn(P.dayWarn(days, "2026-12-11")), false);
  // 전날을 비우면 ! 없음
  const clear = S.dayLines(days, WED).flatMap((line) => line.blocks).reduce((acc, block) => ok(S.removeBlock(acc, block.id, 9)), days);
  assert.equal(P.dayWarn(clear, THU).finish, false);
});

test("프로그램 블록은 같은 주 안에서만 옮겨짐(다른 주로 끌면 막힘, 복사는 딱지 없이)", () => {
  const block = { ...run("easy"), program: { id: "prog", week: 2, index: 0 } };
  let days = ok(S.insertBlock(S.emptyDays(), block, { date: WED }, 1));
  const placed = S.dayLines(days, WED)[0].blocks[0];
  assert.equal(P.programMoveOk(placed, WED, "2026-12-12"), true);
  assert.equal(P.programMoveOk(placed, WED, NEXT_MON), false);
  assert.equal(P.programMoveOk({}, WED, NEXT_MON), true);
  const far = P.applyDrag(days, { kind: "move", item: placed, from: { list: `${WED}~x`, index: 0 }, to: { list: `${NEXT_MON}~x`, index: 0 } }, 2);
  assert.deepEqual(far, { ok: false, reason: "program-week" });
  days = ok(P.applyDrag(days, { kind: "move", item: placed, from: { list: `${WED}~x`, index: 0 }, to: { list: "2026-12-12~x", index: 0 } }, 3));
  assert.equal(S.dayLines(days, "2026-12-12")[0].blocks[0].program.id, "prog");
  days = ok(P.applyDrag(days, { kind: "copy", item: placed, source: placed, from: { list: "2026-12-12~x", index: 0 }, to: { list: `${NEXT_MON}~x`, index: 0 } }, 4));
  assert.equal(S.dayLines(days, NEXT_MON)[0].blocks[0].program, undefined);
});

test("어댑터: 플랜 엔진 세션 → 블록 줄(옛 저장 그대로) · 주마다 한 번 · 뺀 블록은 다시 안 생김 · 그만두기", () => {
  const made = PS.createStored({ km: 10, goal: "finish", goalSec: null, level: 1, mode: "period", weeks: 8, weekdays: [1, 3, 5], today: "2026-12-06" }, 1);
  assert.ok(made.ok);
  const stored = made.stored;
  const raw = JSON.stringify(stored);
  const lines = P.planLines(stored);
  assert.equal(lines.length, stored.plan.weeks.reduce((sum, week) => sum + week.sessions.length, 0));
  const first = lines[0].blocks[0];
  assert.equal(first.kind, "run");
  assert.equal(first.workout.source, "program");
  assert.equal(first.program.id, stored.id);
  assert.ok(first.workout.steps.length > 0);
  assert.equal(JSON.stringify(stored), raw, "기기 플랜은 그대로(읽기만)");
  assert.ok(PS.parseStored(raw), "옛 저장 모양 그대로 읽힘");

  const week = stored.plan.weeks[0];
  const seeded = P.seedWeek(S.emptyDays(), stored, week.sunday, null, 5, "ask");
  assert.ok(seeded);
  const sessionDates = week.sessions.map((item) => item.date);
  for (const date of sessionDates) assert.deepEqual(kinds(seeded.days, date), [["warmup?", "run", "cooldown?"]]);
  assert.equal(seeded.days.undo, null, "넣은 것은 되돌리기에 안 남음");
  assert.equal(P.seedWeek(seeded.days, stored, week.sunday, seeded.seeded, 6), null, "같은 주는 한 번만");
  // 뺀 블록은 다시 안 생김
  const one = S.dayLines(seeded.days, sessionDates[0])[0].blocks[1];
  const removed = ok(S.removeBlock(seeded.days, one.id, 7));
  assert.equal(P.seedWeek(removed, stored, week.sunday, seeded.seeded, 8), null);
  // 다른 플랜이면 처음부터
  const other = P.seedWeek(S.emptyDays(), { ...stored, id: "other" }, week.sunday, seeded.seeded, 9);
  assert.equal(other.seeded.plan, "other");
  // 그만두기: 플랜 블록 + 붙은 제안이 모두 빠짐, 내 블록은 남음
  let mine = ok(S.insertBlock(seeded.days, { kind: "strength", title: "근력", min: 10 }, { date: sessionDates[0] }, 10));
  mine = P.dropProgram(mine, stored.id, 11);
  assert.deepEqual(mine.lines.flatMap((line) => line.blocks.map((block) => block.kind)), ["strength"]);
  assert.equal(mine.undo, null);
});

test("오늘 N분(fitLine) · 블록 분 · 세트 · 동작 순서", () => {
  let days = ok(P.addBlock(S.emptyDays(), run("easy", 40), `${WED}~x`, undefined, 1, "always", moveOf));
  const line = S.dayLines(days, WED)[0];
  assert.equal(P.dayMinutes([line]), 5 + 40 + 5);
  days = ok(P.fitDay(days, line.id, 30, 2));
  assert.equal(P.dayMinutes(S.dayLines(days, WED)), 30);
  assert.ok(S.dayLines(days, WED)[0].blocks.every((block) => block.kind === "run" || block.min >= 3), "준비 · 마무리 3분 지킴");
  assert.equal(P.dayMinutes(S.undoDays(days).lines), 50, "되돌리기");
  const runBlock = S.dayLines(days, WED)[0].blocks.find((block) => block.kind === "run");
  days = ok(P.setBlockMin(days, runBlock.id, 45, 3));
  assert.equal(S.findBlock(days, runBlock.id).block.min, 45);
  assert.equal(S.findBlock(days, runBlock.id).block.workout.min, 45);
  let gym = ok(S.insertBlock(S.emptyDays(), P.routineBlock(P.routineById("strength-10"), moveOf), { date: WED }, 1));
  const g = S.dayLines(gym, WED)[0].blocks[0];
  assert.deepEqual(g.moves.map((ref) => ref.moveId), ["squat"], "사전에 없는 동작은 빠짐");
  gym = ok(P.setBlockSets(gym, g.id, 1, 2));
  assert.equal(S.findBlock(gym, g.id).block.moves[0].sets, 3);
  assert.ok(S.findBlock(gym, g.id).block.min > g.min, "세트가 늘면 분도 늘어남");
  assert.deepEqual(P.setBlockSets(gym, "nope", 1, 3), { ok: false, reason: "no-block" });
  let drill = ok(S.insertBlock(S.emptyDays(), P.routineBlock({ id: "t", name: "t", group: "drill", min: 6, moves: ["a-march", "squat"] }, moveOf), { date: WED }, 1));
  const d = S.dayLines(drill, WED)[0].blocks[0];
  assert.equal(d.moves[0].sec, 15, "거리 드릴은 초로");
  drill = ok(P.setMoveOrder(drill, d.id, ["squat", "a-march"], 2));
  assert.deepEqual(S.findBlock(drill, d.id).block.moves.map((ref) => ref.moveId), ["squat", "a-march"]);
});

test("서랍: 수준에 맞는 달리기 종류 · 맞는 시간 칩 · 기기 값 읽기", () => {
  assert.deepEqual(P.workoutKinds("run", 0), ["walkrun"], "첫걸음 1은 달리기가 없어 걷뛰");
  assert.equal(P.workoutKinds("run", 5).length, 6);
  assert.equal(P.workoutKinds("walk", 5).length, 6);
  assert.deepEqual(P.kindTimes("run", "lsd", 5), [60], "LSD 는 60분부터");
  assert.deepEqual(P.kindTimes("run", "recovery", 5), [20, 30]);
  const block = P.workoutBlock("walk", "brisk", 30, 3);
  assert.equal(block.kind, "walk");
  assert.equal(block.min, 30);
  assert.deepEqual(P.parsePrefs('{"auto":"never","seeded":{"plan":"p","weeks":["2026-12-06","x"]}}'), { auto: "never", seeded: { plan: "p", weeks: ["2026-12-06"] } });
  assert.deepEqual(P.parsePrefs("{나쁨"), {});
  assert.deepEqual(P.parsePrefs('{"auto":"maybe"}'), {});
});

test("수준 이름 한 벌: 플랜 시작하기 = 플랜 엔진 이름(입문 · 초급 · 중급 · 고급) · 시작 값 → 기기 플랜", async () => {
  const start = await import("../data/plan-start.ts");
  const levels = await import("../lib/plan-engine/levels.ts");
  const maker = await import("../data/plan-maker.ts");
  assert.deepEqual(start.START_LEVELS.map((item) => item.name), levels.LEVEL_NAMES.slice(0, 4));
  assert.deepEqual([...maker.MAKER_LEVELS], levels.LEVEL_NAMES.slice(0, 4));
  const input = start.startInput({ dist: "10K", level: 1, weekdays: [1, 3, 5] }, "2026-12-08");
  assert.deepEqual({ km: input.km, goal: input.goal, level: input.level, weeks: input.weeks }, { km: 10, goal: "finish", level: 1, weeks: 10 });
  const made = PS.createStored(input, 1);
  assert.ok(made.ok, "시작 값으로 기기 플랜이 만들어짐");
  assert.equal(made.stored.plan.weeks.length, 10);
});

test("플랜 고르기 추천: 내 답이 없으면 추천 딱지 0 · 있으면 그 답(거리 · 목표 · 수준 · 주 횟수) 기준", async () => {
  const { GALLERY } = await import("../data/plan.ts");
  assert.equal(P.myAnswers(null, {}), null);
  assert.deepEqual(P.recommendMine(GALLERY, null), [], "답이 없으면 추천 0");
  const sorted = P.byLevel(GALLERY);
  assert.ok(sorted.every((plan, at) => at === 0 || sorted[at - 1].min <= plan.min), "수준 순서");
  // 기기 플랜: 하프 기록 목표 · 중급(2) · 주 4회
  const answers = P.myAnswers({ km: 21.0975, goal: "record", goalSec: 7140, level: 2, mode: "period", weeks: 12, weekdays: [1, 3, 5, 6], today: "2026-12-08" }, {});
  assert.deepEqual(answers, { goals: ["record"], level: 2, weekdays: [1, 3, 5, 6], group: "하프" });
  const rec = P.recommendMine(GALLERY, answers);
  assert.ok(rec.length > 0);
  assert.equal(rec[0].plan.group, "하프", "같은 거리 먼저");
  assert.equal(rec[0].goal, "record");
  assert.ok(rec.every((item) => item.plan.min <= 2 && item.plan.max >= 2 || item.goal === null && item.plan.min <= 2), "내 수준에 맞음");
  // 대회 날짜 맞추기 · 완주 · 입문 → 대회 + 완주 딱지
  const race = P.recommendMine(GALLERY, P.myAnswers({ km: 10, goal: "finish", goalSec: null, level: 0, mode: "race", raceDate: "2027-03-01", weekdays: [1, 3, 5], today: "2026-12-08" }, null));
  assert.ok(race.some((item) => item.goal === "finish" && /완주/.test(item.plan.name)));
  assert.ok(race.every((item) => item.plan.min <= 0 || item.goal === "finish" || item.goal === "race"));
  // 내 값 기록만(플랜 없음): 목표 딱지 없이 수준만
  const me = P.myAnswers(null, { race: { km: 10, sec: 50 * 60 } });
  assert.equal(me.goals.length, 0);
  assert.ok(P.recommendMine(GALLERY, me).every((item) => item.goal === null));
});
