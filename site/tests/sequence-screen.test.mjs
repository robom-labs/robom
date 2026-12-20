// 차례대로 진행 화면(components/sequence/screen.ts · record.ts) 시험 — 점 줄 · 넘어가기 창 단추 · 카운트다운 · 이어 하기 카드 글 · 음성 글 · 느낌 기록.
//   node --experimental-strip-types --test tests/sequence-screen.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const Q = await import("../lib/sequence/index.ts");
const S = await import("../components/sequence/screen.ts");
const R = await import("../components/sequence/record.ts");
const L = await import("../lib/records/quick.ts");

const memory = () => {
  const map = new Map();
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: (key) => map.delete(key) };
};
const MOVES = { squat: { name: "스쿼트" }, lunge: { name: "워킹 런지", sides: true } };
// 준비 135초(런지 10회 × 2, 양쪽 30초씩 · 쉬기 15) → 달리기(이지 20분) → 근력 80초(스쿼트 10회 × 2 · 쉬기 20) → 마무리 5분
const LINE = {
  id: "line-s",
  date: "2026-12-10",
  blocks: [
    { id: "warm", kind: "warmup", title: "준비 운동", min: 3, moves: [{ moveId: "lunge", reps: 10, sets: 2, restSec: 15 }] },
    { id: "run", kind: "run", title: "조깅", min: 20, workout: { mode: "run", kind: "easy", min: 20, steps: [{ kind: "easy", min: 20, effort: 1 }], source: "fit" } },
    { id: "gym", kind: "strength", title: "근력", min: 2, moves: [{ moveId: "squat", reps: 10, sets: 2, restSec: 20 }] },
    { id: "cool", kind: "cooldown", title: "마무리 운동", min: 5 },
  ],
};
const T0 = 5_000_000;
const at = (sec) => T0 + sec * 1000;
const fresh = () => Q.newSequence(LINE, { day: "2026-12-10", now: T0, moveOf: (id) => MOVES[id], id: "seq-s" });
const go = (state, ...events) => Q.run(state, events).state;

test("점 줄: 이름은 5개까지 · 지금 블록 · 끝난 수", () => {
  const s = go(fresh(), { type: "start", now: T0 });
  const row = S.dotRow(Q.view(s, T0).dots, s.at);
  assert.equal(row.labels, true);
  assert.deepEqual(row.items.map((item) => [item.short, item.state, item.color]), [["준비", "now", "yellow"], ["러닝", "todo", "easy"], ["근력", "todo", "purple"], ["마무리", "todo", "teal"]]);
  assert.equal(row.label, "4개 중 0개 끝");
  const many = Array.from({ length: 6 }, (_, index) => ({ id: `b${index}`, kind: "rest", title: "쉬기", state: index < 2 ? "done" : "todo" }));
  const six = S.dotRow(many, 2);
  assert.equal(six.labels, false, "6개부터는 점만");
  assert.equal(six.done, 2);
  assert.equal(six.items[2].state, "now");
});

test("넘어가기 창: 달리기 앞 · 뒤는 꼭 눌러야, 집 안끼리는 10초 저절로 + 토글", () => {
  let s = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(135) });
  assert.equal(s.status, "gap");
  let gap = S.gapModel(Q.view(s, at(135)).gap, s.blocks.length);
  assert.deepEqual([gap.doneTitle, gap.nextTitle, gap.nextNo, gap.mustPress, gap.autoToggle, gap.countdown, gap.locate, gap.primary], ["준비 운동 끝", "조깅", "2/4", true, false, null, true, "시작"]);
  assert.deepEqual(gap.actions, ["go", "moreRest", "skipNext", "stop"]);
  s = go(s, { type: "go", now: at(140) }, { type: "tick", now: at(140 + 1200) });
  gap = S.gapModel(Q.view(s, at(1340)).gap, 4);
  assert.deepEqual([gap.doneTitle, gap.mustPress, gap.countdown], ["조깅 끝", true, null], "달리기 바로 뒤도 눌러야");
  s = go(s, { type: "go", now: at(1350) }, { type: "tick", now: at(1350 + 80) });
  const view = Q.view(s, at(1433));
  gap = S.gapModel(view.gap, 4);
  assert.deepEqual([gap.doneTitle, gap.mustPress, gap.autoToggle, gap.countdown, gap.primary], ["근력 끝", false, true, 7, "바로 시작"]);
  s = go(s, { type: "moreRest", now: at(1433) });
  gap = S.gapModel(Q.view(s, at(1433)).gap, 4);
  assert.deepEqual([gap.restLeft, gap.countdown], [30, 30], "30초 더 쉬면 저절로 시작도 그만큼 밀림");
});

test("큰 카운트다운: 끝 10초만 · 짧은 차례 · 움직임 줄이기면 없음", () => {
  const phase = { type: "work", name: "이지런", sec: 1200, group: 0, rep: 1, reps: 1 };
  assert.equal(S.countdownShow({ status: "block", phase, left: 11 }, false), null);
  assert.equal(S.countdownShow({ status: "block", phase, left: 10 }, false), 10);
  assert.equal(S.countdownShow({ status: "block", phase, left: 1 }, false), 1);
  assert.equal(S.countdownShow({ status: "block", phase, left: 3 }, true), null, "움직임 줄이기 = 색만");
  assert.equal(S.countdownShow({ status: "paused", phase, left: 3 }, false), null);
  assert.equal(S.countdownShow({ status: "block", phase: { ...phase, sec: 10 }, left: 5 }, false), null, "10초 이하 차례는 늘 카운트다운이 되니 안 띄움");
});

test("이어 하기 카드 글: 어제 멈춤 · 남은 블록 · 남은 분 · 어디부터", () => {
  let s = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(135) }, { type: "go", now: at(140) }, { type: "tick", now: at(140 + 600) }, { type: "pause", now: at(740) });
  const card = Q.resumeCard(s);
  const model = S.resumeModel(card, "2026-12-11", null, 1);
  assert.deepEqual([model.when, model.dayChanged, model.title, model.from, model.blocks, model.min], ["어제 멈춤", true, "조깅", "이지런부터", 3, Math.ceil((600 + 80 + 300) / 60)]);
  assert.deepEqual(model.chips.map((chip) => chip.short), ["러닝", "근력", "마무리"]);
  const today = S.resumeModel(card, "2026-12-10", null, 0);
  assert.equal(today.when, "오늘 멈춤");
  assert.equal(today.dayChanged, false);
  s = go(s, { type: "resume", now: at(800) }, { type: "tick", now: at(800 + 600) }, { type: "pause", now: at(1400) });
  const gapCard = S.resumeModel(Q.resumeCard(s), "2026-12-10", null, 0);
  assert.deepEqual([gapCard.title, gapCard.from, gapCard.blocks], ["근력", "근력부터", 2], "넘어가기 창에서 멈추면 다음 블록부터");
});

test("음성 글 · 효과음: 블록 끝 · 동작 · 반대쪽 · 절반 · 끝", () => {
  const r = Q.run(fresh(), [{ type: "start", now: T0 }, { type: "tick", now: at(135) }]);
  const speech = r.cues.map(S.cueSpeech).filter(Boolean);
  assert.deepEqual(speech.slice(0, 6), ["워킹 런지, 10번, 왼쪽부터", "절반", "3", "2", "1", "반대쪽"]);
  assert.ok(speech.includes("다음은 워킹 런지") === false, "같은 동작이면 다음은 말하지 않음");
  assert.equal(speech.at(-1), "준비 운동 끝. 다음은 조깅 20분.");
  assert.equal(S.cueSpeech({ type: "half" }), "절반");
  assert.equal(S.cueSpeech({ type: "count", n: 3 }), "3");
  assert.equal(S.cueSpeech({ type: "finish" }), "오늘 운동 끝. 수고했어요.");
  assert.equal(S.cueSpeech({ type: "metronome", on: true }), null);
  assert.equal(S.cueSpeech({ type: "phase", index: 0, phase: { type: "work", name: "빠르게", sec: 90, group: 0, rep: 1, reps: 8, kind: "interval", m: 400, goal: "400m" } }), "빠르게, 400미터");
  assert.equal(S.cueSpeech({ type: "phase", index: 0, phase: { type: "work", name: "빠르게", sec: 90, group: 0, rep: 1, reps: 8, kind: "interval", m: 311 } }), "빠르게, 1분 30초", "시간으로 정한 구간은 거리로 말하지 않음");
  const ends = (title, min) => S.cueSpeech({ type: "blockEnd", done: { title: "준비 운동", min: 5 }, next: { title, min } });
  assert.equal(ends("30분 이지런", 30), "준비 운동 끝. 다음은 30분 이지런.", "같은 분은 한 번만");
  assert.equal(ends("10분 지속주", 30), "준비 운동 끝. 다음은 10분 지속주, 전체 30분.");
  assert.equal(S.cueSpeech({ type: "phase", index: 0, phase: { type: "rest", name: "조깅", sec: 120, group: 0, rep: 1, reps: 8, kind: "jog" } }), "조깅, 2분");
  assert.deepEqual([S.cueBeep({ type: "count", n: 1 }), S.cueBeep({ type: "side" }), S.cueBeep({ type: "finish" }), S.cueBeep({ type: "half" })], ["tick", "start", "end", null]);
});

test("화면 색 · 숫자: 달리기는 구간 종류 · 동작은 블록 색 · 쉬기 회색(훈련 화면과 같은 색)", () => {
  assert.equal(S.phaseTone({ kind: "run" }, { type: "work", kind: "interval" }), "fast");
  assert.equal(S.phaseTone({ kind: "run" }, { type: "work", kind: "warmup" }), "easy");
  assert.equal(S.phaseTone({ kind: "run" }, { type: "work", kind: "tempo" }), "tempo");
  assert.equal(S.phaseTone({ kind: "run" }, { type: "rest", kind: "jog" }), "rest");
  assert.deepEqual(["long", "race", "marathon", "recovery", "stride"].map((kind) => S.phaseTone({ kind: "run" }, { type: "work", kind })), ["lsd", "race", "race", "rest", "fast"]);
  const trains = ["easy", "tempo", "interval", "lsd", "recovery", "race", "walkrun"];
  assert.deepEqual(trains.map((train) => S.phaseTone({ kind: "run", train }, null)), ["easy", "tempo", "fast", "lsd", "rest", "race", "easy"], "넘어가기 창 바탕 = 다음 훈련 색");
  assert.deepEqual(trains.map((train) => S.blockColor({ kind: "run", train })), ["easy", "tempo", "fast", "lsd", "rest", "race", "easy"]);
  assert.deepEqual([S.blockColor({ kind: "run" }), S.blockColor({ kind: "strength" })], ["coral", "purple"]);
  assert.equal(S.phaseTone({ kind: "strength" }, { type: "work" }), "strength");
  assert.equal(S.phaseTone({ kind: "strength" }, { type: "rest" }), "rest");
  assert.equal(S.phaseTone({ kind: "walk" }, { type: "work", kind: "walk" }), "walk");
  let s = go(fresh(), { type: "start", now: T0 });
  const mv = S.moveNumbers(Q.view(s, at(4)), s.blocks[0], s.phase);
  assert.deepEqual([mv.big, mv.unit, mv.timer, mv.sets, mv.side, mv.next], ["10", "회", "0:26", ["now", "todo"], "왼쪽", null], "같은 동작뿐이면 다음 동작 칩 없음");
  s = go(s, { type: "tick", now: at(135) }, { type: "go", now: at(140) });
  const block = s.blocks[1];
  const run = S.runNumbers(Q.view(s, at(140 + 30)), block, s.phase);
  assert.deepEqual([run.big, run.name, run.cells], ["19:30", "이지런", [{ label: "지난 시간", value: "0:30" }, { label: "끝나는 시각", value: "9:19" }]], "구간이 하나면 같은 시간을 두 번 적지 않음");
  assert.deepEqual(S.runNumbers(Q.view(s, at(140 + 30)), block, s.phase, { next: "strength" }).cells[1], { label: "다음", value: "근력", skip: true }, "뒤에 할 것이 있으면 그 이름");
  assert.deepEqual(S.runNumbers({ phase: { ...block.phases[0], pace: "5:50~6:40/km" }, left: 60, nextPhase: null }, block, 0).cells[0], { label: "목표 페이스 /km", value: "5:50~6:40" }, "기록이 있으면 맞출 페이스");
  const two = { phases: [block.phases[0], { ...block.phases[0], name: "쿨다운", sec: 300 }] };
  assert.deepEqual(S.runNumbers({ ...Q.view(s, at(140 + 30)), nextPhase: two.phases[1] }, two, 0).cells.map((item) => [item.label, item.value]), [["전체 남은 시간", "24:30"], ["다음", "쿨다운 5:00"]]);
  // 쉬는 동안에는 이어서 할 동작을 먼저 보여 줌
  const gym = { phases: [{ type: "work", name: "스쿼트", sec: 40, count: 15, rep: 1, reps: 2 }, { type: "rest", name: "쉬기", sec: 30, rep: 1, reps: 2 }, { type: "work", name: "스쿼트", sec: 40, count: 15, rep: 2, reps: 2 }, { type: "work", name: "런지", sec: 40, count: 10, rep: 1, reps: 2, moveId: "lunge" }] };
  const rest = S.moveNumbers({ phase: gym.phases[1], left: 18 }, gym, 1);
  assert.deepEqual([rest.big, rest.name, rest.up, rest.set, rest.next], ["0:18", "스쿼트", "15회", "2/2세트", { name: "런지", dose: "10회 × 2", moveId: "lunge" }]);
  // 구간 색(테마) = 트랙의 구간 글자와 같은 색, 동작에는 없음
  const zone = (kind, effort = 1) => S.zoneOf({ kind: "run", train: "easy" }, { kind, effort });
  assert.deepEqual(["warmup", "easy", "long", "jog", "tempo", "interval", "stride", "walk", "race"].map((kind) => zone(kind)), ["green", "green", "blue", "blue", "orange", "red", "red", "teal", "gold"]);
  assert.deepEqual([S.zoneOf({ kind: "strength" }, { kind: undefined }), S.zoneOf({ kind: "run", train: "tempo" }, null), S.zoneOf(null, null)], [null, "orange", null]);
  assert.ok(S.emOf("1:02:33") > S.emOf("12:34") && S.emOf("12:34") > S.emOf("4:36"), "글이 길수록 글자를 작게");
  assert.equal(S.blockProgress(block, 0, 600), 0.5);
  assert.deepEqual(S.stepsOf(block), [{ kind: "easy", min: 20, effort: 1 }]);
  assert.deepEqual([S.clock(65), S.clock(3796), S.spokenTime(90), S.spokenTime(1200)], ["1:05", "1:03:16", "1분 30초", "20분"]);
});

test("끝 → 기록 1개 · 느낌 한 번 · 블록 줄 값", () => {
  const store = memory();
  const s = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(135) }, { type: "go", now: at(140) }, { type: "tick", now: at(140 + 1200) }, { type: "stop", now: at(1350) });
  assert.equal(s.status, "done");
  const sum = Q.summarize(s);
  const saved = Q.recordWorkout(sum, store, at(1350));
  assert.equal(saved.duplicate, false);
  assert.equal(L.readLog(store).length, 1);
  assert.equal(R.setRunFeel(saved.run.id, "hard", store), true);
  assert.equal(L.readLog(store)[0].feel, 2);
  assert.equal(R.setRunFeel(saved.run.id, "easy", store), true);
  assert.equal(L.readLog(store)[0].feel, 4);
  assert.equal(R.setRunFeel("nope", "easy", store), false);
  assert.equal(L.readLog(store).length, 1, "느낌을 바꿔도 기록은 하나");
  assert.deepEqual(sum.blocks.map(S.summaryValue), [{ value: "2", unit: "세트" }, { value: "3.08", unit: "km 쯤" }]);
  assert.deepEqual(R.cardRunOf(saved.run, "아침 운동"), { date: "2026-12-10", km: 3.08, sec: 1200, title: "아침 운동" });
});

test("시작 전 화면: 이름은 러닝 → 근력 → 줄 이름 · 전체 분은 줄에 적힌 분의 합 · 트랙은 러닝이 있을 때만", () => {
  const s = fresh();
  const plan = S.readyModel(s);
  assert.deepEqual([plan.title, plan.min, plan.run?.title], ["조깅", s.blocks.reduce((sum, block) => sum + block.min, 0), "조깅"]);
  const gyms = s.blocks.filter((block) => block.kind === "strength");
  const only = S.readyModel({ title: "오늘", blocks: gyms });
  assert.deepEqual([only.title, only.run], [gyms[0].title, null]);
  assert.equal(S.readyModel({ title: "오늘", blocks: [...gyms, ...gyms] }).title, `${gyms[0].title} 외 1`);
  assert.equal(S.readyModel({ title: "오늘", blocks: s.blocks.filter((block) => block.kind === "warmup") }).title, "오늘");
});

test("시작 전 순서 줄을 펼치면: 동작 하나에 한 줄(세트 · 좌우는 값에) · 쉬기 줄 없음", () => {
  const phase = (over) => ({ type: "work", name: "플랭크", sec: 40, group: 0, rep: 1, reps: 2, moveId: "plank", ...over });
  const phases = [
    phase({}), phase({ type: "rest", name: "쉬기", sec: 20 }), phase({ rep: 2 }),
    phase({ name: "버드독", group: 1, reps: 1, count: 8, side: "left", moveId: "bird-dog" }), phase({ name: "버드독", group: 1, reps: 1, count: 8, side: "right", moveId: "bird-dog" }),
  ];
  assert.deepEqual(S.planRows({ phases }).map((row) => [row.name, row.amount, row.moveId]), [["플랭크", "40초 × 2", "plank"], ["버드독", "좌우 8회", "bird-dog"]]);
});

test("진행 화면 글자 · 화면 읽기 이름에 \"블록\"이 없음", () => {
  for (const file of ["SeqRunner.tsx", "SequenceHost.tsx", "screen.ts", "KitActions.tsx"]) {
    const code = readFileSync(new URL(`../components/sequence/${file}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
    assert.ok(!code.includes("블록"), file);
  }
});
