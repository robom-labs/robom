// 차례대로 진행 화면(components/sequence/screen.ts · record.ts) 시험 — 점 줄 · 넘어가기 창 단추 · 카운트다운 · 이어 하기 카드 글 · 음성 글 · 느낌 기록.
//   node --experimental-strip-types --test tests/sequence-screen.test.mjs
import assert from "node:assert/strict";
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
  assert.deepEqual(row.items.map((item) => [item.short, item.state, item.color]), [["준비", "now", "yellow"], ["달리기", "todo", "coral"], ["근력", "todo", "purple"], ["마무리", "todo", "teal"]]);
  assert.equal(row.label, "블록 4개 중 0개 끝");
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
  const phase = { type: "work", name: "이지", sec: 1200, group: 0, rep: 1, reps: 1 };
  assert.equal(S.countdownShow({ status: "block", phase, left: 11 }, false), null);
  assert.equal(S.countdownShow({ status: "block", phase, left: 10 }, false), 10);
  assert.equal(S.countdownShow({ status: "block", phase, left: 1 }, false), 1);
  assert.equal(S.countdownShow({ status: "block", phase, left: 3 }, true), null, "움직임 줄이기 = 색만");
  assert.equal(S.countdownShow({ status: "paused", phase, left: 3 }, false), null);
  assert.equal(S.countdownShow({ status: "block", phase: { ...phase, sec: 10 }, left: 5 }, false), null, "10초 이하 차례는 늘 카운트다운이 되니 안 띄움");
});

test("시작 카운트다운 박자: 3 · 2 · 1 은 1초씩, START! 0.7초 뒤 끝 · 달리기 · 걷기만", () => {
  assert.deepEqual([0, 999, 1000, 1999, 2000, 2999, 3000, 3699, 3700].map(S.goBeat), [3, 3, 2, 2, 1, 1, 0, 0, null]);
  assert.equal(S.goBeat(-50), 3, "누르기 전 시각이면 3");
  assert.deepEqual(["run", "walk", "warmup", "strength", "cooldown", "drill", "rest", null, undefined].map(S.needsGo), [true, true, false, false, false, false, false, false, false]);
});

test("카운트다운 고리 규칙: 360×780 은 고리 331 · 가운데 328 · 숫자 잉크 76%, 968×680 은 높이 48%", () => {
  const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);
  const phone = S.countdownSizes(360, 780);
  near(phone.ring, 331, 0.5, "고리 지름 = 폭 92%");
  near(phone.cy, 328, 0.5, "고리 가운데 = 높이 42%");
  near(phone.cx, 180, 0, "고리 가운데 = 폭 절반");
  near(phone.ink / phone.ring, 0.76, 1e-9, "숫자 잉크 = 고리 76%");
  near(phone.digit * S.GO_INK.H, phone.ink, 1e-9, "글자 크기 × 잉크 비율 = 잉크");
  near(phone.digit, 354, 1.5, "시안 글자 크기(Go-meas fs 354)");
  near(phone.start, 132, 0.5, "START! 글자 크기(Go-meas fs 132)");
  near(phone.start * S.GO_INK.ST_W, 360 * 0.9, 1e-9, "START! 폭 = 화면 90%");
  near(phone.dx, -9.03, 0.1, "숫자 3 옆 치우침(시안 9.03px)");
  near(phone.dy, -18.6, 0.3, "숫자 위아래 치우침");
  const pc = S.countdownSizes(968, 680);
  near(pc.ring, 680 * 0.48, 1e-9, "넓은 화면은 높이 48% 가 고리를 정함");
  near(pc.cy, 680 * 0.42, 1e-9);
  near(pc.ink / pc.ring, 0.76, 1e-9);
  near(pc.start * S.GO_INK.ST_W, 968 * 0.9, 1e-9);
  // 박자가 바뀌어도 고리는 같은 함수 · 같은 값(3 · 2 · 1 내내 그대로)
  assert.deepEqual(S.countdownSizes(360, 780), phone);
});

test("화면에 큰 숫자는 하나: 시작 카운트다운 동안 끝 10초 숫자 · 본문 숫자 없음", () => {
  const phase = { type: "work", name: "이지", sec: 1200, group: 0, rep: 1, reps: 1 };
  const big = (layers) => (layers.go !== null ? 1 : 0) + (layers.count !== null ? 1 : 0) + (layers.body ? 1 : 0);
  for (const view of [{ status: "block", phase, left: 5 }, { status: "gap", phase: null, left: 0 }, { status: "ready", phase: null, left: 0 }, { status: "paused", phase, left: 5 }]) {
    for (const beat of [3, 2, 1, 0]) {
      const layers = S.bigLayers(view, false, beat);
      assert.deepEqual(layers, { go: beat, count: null, body: false }, `${view.status} · ${beat}`);
      assert.equal(big(layers), 1, "숫자 둘 0");
    }
  }
  assert.deepEqual(S.bigLayers({ status: "block", phase, left: 5 }, false, null), { go: null, count: 5, body: true }, "카운트다운이 없으면 그대로");
  assert.deepEqual(S.bigLayers({ status: "block", phase, left: 5 }, true, null), { go: null, count: null, body: true });
});

test("이어 하기 카드 글: 어제 멈춤 · 남은 블록 · 남은 분 · 어디부터", () => {
  let s = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(135) }, { type: "go", now: at(140) }, { type: "tick", now: at(140 + 600) }, { type: "pause", now: at(740) });
  const card = Q.resumeCard(s);
  const model = S.resumeModel(card, "2026-12-11", null, 1);
  assert.deepEqual([model.when, model.dayChanged, model.title, model.from, model.blocks, model.min], ["어제 멈춤", true, "조깅", "이지부터", 3, Math.ceil((600 + 80 + 300) / 60)]);
  assert.deepEqual(model.chips.map((chip) => chip.short), ["달리기", "근력", "마무리"]);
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
  assert.equal(S.cueSpeech({ type: "phase", index: 0, phase: { type: "work", name: "빠르게", sec: 90, group: 0, rep: 1, reps: 8, kind: "interval", m: 400 } }), "빠르게, 400미터");
  assert.equal(S.cueSpeech({ type: "phase", index: 0, phase: { type: "rest", name: "조깅", sec: 120, group: 0, rep: 1, reps: 8, kind: "jog" } }), "조깅, 2분");
  assert.deepEqual([S.cueBeep({ type: "count", n: 1 }), S.cueBeep({ type: "side" }), S.cueBeep({ type: "finish" }), S.cueBeep({ type: "half" })], ["tick", "start", "end", null]);
});

test("화면 색 · 숫자: 달리기는 구간 종류 · 동작은 블록 색 · 쉬기 파랑", () => {
  assert.equal(S.phaseTone({ kind: "run" }, { type: "work", kind: "interval" }), "fast");
  assert.equal(S.phaseTone({ kind: "run" }, { type: "work", kind: "warmup" }), "easy");
  assert.equal(S.phaseTone({ kind: "run" }, { type: "work", kind: "tempo" }), "tempo");
  assert.equal(S.phaseTone({ kind: "run" }, { type: "rest", kind: "jog" }), "rest");
  assert.equal(S.phaseTone({ kind: "strength" }, { type: "work" }), "strength");
  assert.equal(S.phaseTone({ kind: "strength" }, { type: "rest" }), "rest");
  assert.equal(S.phaseTone({ kind: "walk" }, { type: "work", kind: "walk" }), "walk");
  let s = go(fresh(), { type: "start", now: T0 });
  const mv = S.moveNumbers(Q.view(s, at(4)), s.blocks[0], s.phase);
  assert.deepEqual([mv.big, mv.unit, mv.timer, mv.sets, mv.side, mv.next], ["10", "회", "0:26", ["now", "todo"], "왼쪽", null], "같은 동작뿐이면 다음 동작 칩 없음");
  s = go(s, { type: "tick", now: at(135) }, { type: "go", now: at(140) });
  const block = s.blocks[1];
  const run = S.runNumbers(Q.view(s, at(140 + 30)), block, s.phase);
  assert.deepEqual([run.big, run.sub, run.small[1].value], ["19:30", "이지", "19:30"]);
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
