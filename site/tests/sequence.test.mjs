// 차례대로 진행(lib/sequence) 시험 — ⑱-16 넘어가기 창 · 멈춤 · 이어 하기 · ⑱-10 건너뛰기 · 한 번 더 · ⑱-17 음성 cue.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const Q = await import("../lib/sequence/index.ts");
const L = await import("../lib/records/quick.ts");

const memory = () => {
  const map = new Map();
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: (key) => map.delete(key), map };
};
const MOVES = { "leg-swing": { name: "다리 흔들기" }, lunge: { name: "런지", sides: true }, squat: { name: "스쿼트" } };
const moveOf = (id) => MOVES[id];
// 준비 165초(다리 흔들기 30 · 런지 왼 30 오 30 · 쉬기 15 · 왼 30 오 30) → 달리기 600초 → 근력 80초(30 · 쉬기 20 · 30) → 마무리 300초
const LINE = {
  id: "line-1",
  date: "2026-12-09",
  blocks: [
    { id: "warm", kind: "warmup", title: "준비 운동", min: 3, moves: [{ moveId: "leg-swing", sec: 30, sets: 1, restSec: 0 }, { moveId: "lunge", reps: 10, sets: 2, restSec: 15 }] },
    { id: "run", kind: "run", title: "조깅", min: 10, workout: { mode: "run", kind: "easy", min: 10, steps: [{ kind: "easy", min: 10, effort: 1 }], source: "fit" } },
    { id: "gym", kind: "strength", title: "근력", min: 2, moves: [{ moveId: "squat", reps: 10, sets: 2, restSec: 20 }] },
    { id: "hint", kind: "drill", title: "흐린 제안", min: 5, suggested: true },
    { id: "cool", kind: "cooldown", title: "마무리 운동", min: 5 },
  ],
};
const T0 = 1_000_000;
const at = (sec) => T0 + sec * 1000;
const fresh = (extra = {}) => Q.newSequence(LINE, { day: "2026-12-09", now: T0, moveOf, id: "seq-1", ...extra });
const go = (state, ...events) => Q.run(state, events);
const kinds = (cues) => cues.map((cue) => cue.type);

test("블록 → 차례: 흐린 제안은 빠짐 · 양쪽 동작은 왼 · 오른 · 마지막 쉬기 없음", () => {
  const state = fresh();
  assert.deepEqual(state.blocks.map((block) => block.id), ["warm", "run", "gym", "cool"]);
  assert.deepEqual(state.blocks[0].phases.map((phase) => [phase.type, phase.name, phase.sec, phase.side ?? "-"]), [["work", "다리 흔들기", 30, "-"], ["work", "런지", 30, "left"], ["work", "런지", 30, "right"], ["rest", "쉬기", 15, "-"], ["work", "런지", 30, "left"], ["work", "런지", 30, "right"]]);
  assert.deepEqual(state.blocks[1].phases.map((phase) => [phase.name, phase.sec, phase.m]), [["이지런", 600, 1538]]);
  assert.deepEqual(state.blocks[3].phases.map((phase) => [phase.type, phase.sec]), [["work", 300]]);
  assert.equal(state.status, "ready");
  assert.equal(Q.view(state, T0).minLeft, 3 + 10 + 2 + 5, "시작 전 남은 분 = 줄에 적힌 분의 합(폰 카드와 같은 수)");
});

test("끝까지: 준비 → (눌러야) 달리기 → (눌러야) 근력 → (10초 뒤 저절로) 마무리 → 끝", () => {
  let r = go(fresh(), { type: "start", now: T0 });
  assert.equal(r.state.status, "block");
  assert.deepEqual(kinds(r.cues), ["block", "phase"]);
  r = go(r.state, { type: "tick", now: at(165) });
  assert.equal(r.state.status, "gap");
  const gap = r.state.gap;
  assert.deepEqual([gap.next, gap.auto, gap.until, gap.locate], [1, false, null, true], "달리기로 갈 땐 눌러야 · 위치 미리 잡기");
  assert.deepEqual(r.cues.find((cue) => cue.type === "blockEnd"), { type: "blockEnd", done: { kind: "warmup", title: "준비 운동" }, next: { kind: "run", title: "조깅", min: 10 } });
  r = go(r.state, { type: "tick", now: at(400) });
  assert.equal(r.state.status, "gap", "눌러야 하는 창은 오래 있어도 그대로");
  r = go(r.state, { type: "go", now: at(400) });
  assert.equal(r.state.status, "block");
  assert.deepEqual(r.cues.filter((cue) => cue.type === "metronome"), [{ type: "metronome", on: true }], "달리기 구간에서 케이던스 소리 켬");
  r = go(r.state, { type: "tick", now: at(1000) });
  assert.equal(r.state.status, "gap");
  assert.deepEqual([r.state.gap.auto, r.state.gap.locate], [false, false], "달리기 바로 뒤도 눌러야");
  assert.ok(r.cues.some((cue) => cue.type === "metronome" && cue.on === false));
  r = go(r.state, { type: "go", now: at(1010) }, { type: "tick", now: at(1090) });
  assert.equal(r.state.status, "gap");
  assert.deepEqual([r.state.gap.auto, r.state.gap.until, r.state.gap.locate], [true, at(1100), false], "집 안끼리는 10초 뒤 저절로");
  assert.equal(Q.view(r.state, at(1093)).gap.countdown, 7);
  r = go(r.state, { type: "tick", now: at(1099) });
  assert.equal(r.state.status, "gap");
  r = go(r.state, { type: "tick", now: at(1100) });
  assert.equal(r.state.status, "block");
  assert.equal(r.state.blocks[r.state.at].id, "cool");
  r = go(r.state, { type: "tick", now: at(1400) });
  assert.equal(r.state.status, "done");
  assert.equal(r.cues.at(-1).type, "finish");
  assert.deepEqual(r.state.runs.map((run) => [run.state, Math.round(run.sec)]), [["done", 165], ["done", 600], ["done", 80], ["done", 300]]);
  const sum = Q.summarize(r.state);
  assert.deepEqual(sum.blocks.map((block) => [block.kind, block.sec, block.m ?? null, block.sets ?? null]), [["warmup", 165, null, 3], ["run", 600, 1538, null], ["strength", 80, null, 2], ["cooldown", 300, null, null]]);
  assert.equal(sum.blocks[1].estimated, true, "잰 거리가 없으면 짐작 표시");
  assert.equal(sum.sec, 1145);
  assert.equal(sum.date, "2026-12-09");
  assert.equal(Q.step(r.state, { type: "tick", now: at(2000) }).state, r.state, "끝난 뒤에는 그대로");
});

test("저절로 넘어가기 끔 · 걷기도 눌러야 · 화면이 오래 멈췄다 와도 한 번에 맞춤", () => {
  let r = go(fresh({ auto: false }), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "go", now: at(165) }, { type: "tick", now: at(765) }, { type: "go", now: at(765) }, { type: "tick", now: at(845) });
  assert.deepEqual([r.state.status, r.state.gap.auto, r.state.gap.until], ["gap", false, null], "끄면 집 안끼리도 눌러야");
  r = go(r.state, { type: "setAuto", on: true, now: at(850) });
  assert.deepEqual([r.state.gap.auto, r.state.gap.until], [true, at(860)]);
  assert.deepEqual(r.cues, [], "설정만 바꾸면 소리 없음");
  // 걷기 블록
  const walkLine = { id: "w", date: "2026-12-09", blocks: [{ id: "a", kind: "warmup", title: "준비", min: 1 }, { id: "b", kind: "walk", title: "걷기", min: 1, workout: { mode: "walk", kind: "easy", min: 1, steps: [{ kind: "walk", min: 1, effort: 1 }], source: "fit" } }, { id: "c", kind: "cooldown", title: "마무리", min: 1 }] };
  let w = go(Q.newSequence(walkLine, { day: "2026-12-09", now: T0 }), { type: "start", now: T0 }, { type: "tick", now: at(60) });
  assert.deepEqual([w.state.gap.auto, w.state.gap.locate], [false, true]);
  w = go(w.state, { type: "go", now: at(60) });
  assert.ok(!w.cues.some((cue) => cue.type === "metronome"), "걷기에는 케이던스 소리 안 켬");
  // 걷기가 끝나고 마무리 → 눌러야
  w = go(w.state, { type: "tick", now: at(120) });
  assert.equal(w.state.gap.auto, false);
  // 집 안 블록 셋: 한 번에 크게 흘러도 차례로 끝까지
  const indoor = { id: "i", date: "2026-12-09", blocks: [{ id: "a", kind: "warmup", title: "준비", min: 1 }, { id: "b", kind: "strength", title: "근력", min: 1 }, { id: "c", kind: "cooldown", title: "마무리", min: 1 }] };
  const all = go(Q.newSequence(indoor, { day: "2026-12-09", now: T0 }), { type: "start", now: T0 }, { type: "tick", now: at(1000) });
  assert.equal(all.state.status, "done");
  assert.deepEqual(all.state.runs.map((run) => Math.round(run.sec)), [60, 60, 60]);
  assert.equal(kinds(all.cues).filter((type) => type === "blockEnd").length, 2);
});

test("넘어가기 창: [30초 더 쉬기] · [건너뛰기] · [여기까지]", () => {
  // 저절로 창: 30초 더 → 저절로 시작도 30초 뒤로
  let r = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "go", now: at(165) }, { type: "tick", now: at(765) }, { type: "go", now: at(765) }, { type: "tick", now: at(845) });
  assert.equal(r.state.gap.until, at(855));
  r = go(r.state, { type: "moreRest", now: at(850) });
  assert.deepEqual([r.state.gap.until, r.state.gap.restUntil], [at(880), at(880)]);
  r = go(r.state, { type: "tick", now: at(879) });
  assert.equal(r.state.status, "gap");
  r = go(r.state, { type: "tick", now: at(880) });
  assert.equal(r.state.status, "block");
  // 눌러야 하는 창: 30초 쉬기 끝에 소리만, 시작은 안 함
  let m = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "moreRest", now: at(170) }, { type: "moreRest", now: at(175) });
  assert.equal(m.state.gap.restUntil, at(230), "두 번 누르면 60초");
  m = go(m.state, { type: "tick", now: at(230) });
  assert.deepEqual([m.state.status, kinds(m.cues)], ["gap", ["restEnd"]]);
  // 건너뛰기: 달리기를 건너뛰면 다음은 근력, 준비 → 근력은 집 안끼리라 저절로
  let s = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "skipNext", now: at(170) });
  assert.deepEqual([s.state.gap.next, s.state.gap.auto, s.state.gap.until, s.state.runs[1].state], [2, true, at(180), "skipped"]);
  // 여기까지: 근력 중간에 멈춤 → 끝, 안 한 블록은 요약에서 빠짐
  s = go(s.state, { type: "go", now: at(171) }, { type: "tick", now: at(201) }, { type: "stop", now: at(201) });
  assert.equal(s.state.status, "done");
  const sum = Q.summarize(s.state);
  assert.deepEqual(sum.blocks.map((block) => [block.id, block.sec, block.partial ?? false]), [["warm", 165, false], ["gym", 30, true]]);
});

test("일시정지 → 저장 → 새로고침(읽기) → 이어 하기: 자리(블록 · 차례 · 초) 그대로 · 멈춘 시간은 안 셈", () => {
  const store = memory();
  let r = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(70) }, { type: "pause", now: at(70) });
  assert.equal(r.state.status, "paused");
  assert.deepEqual([r.state.at, r.state.phase, Math.round(r.state.phaseSec)], [0, 2, 10], "런지 오른쪽 10초째");
  assert.equal(Q.saveSeq(r.state, at(70), store), true);
  assert.ok(store.map.has("robom:seq:v1"));
  const back = Q.readSeq(store);
  assert.deepEqual([back.status, back.at, back.phase, Math.round(back.phaseSec), back.paused.by], ["paused", 0, 2, 10, "user"]);
  assert.equal(Q.shouldAutoResume(back), false, "내가 누른 멈춤은 저절로 안 이어짐");
  const card = Q.resumeCard(back);
  assert.deepEqual(card.blocksLeft.map((block) => block.id), ["warm", "run", "gym", "cool"]);
  assert.deepEqual(card.at, { title: "준비 운동", kind: "warmup", phase: "런지", phaseIndex: 2, sec: 10 });
  assert.equal(card.minLeft, Math.ceil((3 * (165 - 70)) / 165 + 10 + 2 + 5), "지금 블록은 남은 비율만큼");
  r = go(back, { type: "resume", now: at(5000) }, { type: "tick", now: at(5095) });
  assert.equal(r.state.status, "gap", "남은 95초 뒤 준비 끝");
  assert.equal(Math.round(r.state.runs[0].sec), 165, "멈춘 동안은 안 셈");
});

test("끊김(전화 · 앱 꺼짐): 가는 중 저장 → 읽으면 저절로 멈춤(저장한 때까지만 셈) · 돌아오면 이어짐", () => {
  const store = memory();
  const r = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(20) });
  assert.equal(Q.saveSeq(r.state, at(25), store), true, "저장할 때 그때까지 셈");
  const back = Q.readSeq(store);
  assert.deepEqual([back.status, back.paused.by, Math.round(back.phaseSec)], ["paused", "interrupt", 25]);
  assert.equal(Q.shouldAutoResume(back), true);
  // 창이 떠 있을 때 끊김: 저절로 세던 남은 초를 지킴
  const gap = go(fresh(), { type: "start", now: T0 }, { type: "skipPhase", now: T0 }, { type: "tick", now: at(1) });
  let g = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "skipNext", now: at(165) });
  assert.equal(g.state.gap.until, at(175));
  g = go(g.state, { type: "pause", now: at(170), by: "interrupt" });
  assert.deepEqual([g.state.status, g.state.paused.from, g.state.paused.gapLeftMs], ["paused", "gap", 5000]);
  assert.equal(Q.view(g.state, at(999)).gap.countdown, 5, "멈춘 동안 숫자는 그대로");
  g = go(g.state, { type: "resume", now: at(900) });
  assert.deepEqual([g.state.status, g.state.gap.until], ["gap", at(905)]);
  assert.ok(gap.state.status === "block");
  // 저장된 글자가 틀리면 null · 끝난 것은 저장 안 함
  assert.equal(Q.parseSeq("{깨짐"), null);
  assert.equal(Q.parseSeq(JSON.stringify({ v: 1, id: "x", blocks: [], runs: [], status: "done" })), null);
  const done = go(fresh(), { type: "start", now: T0 }, { type: "stop", now: at(1) });
  assert.equal(Q.saveSeq(done.state, at(1), memory()), false);
  assert.equal(Q.clearSeq(store), true);
  assert.equal(Q.readSeq(store), null);
});

test("날이 바뀌면 [이어 하기] / [여기까지 저장] 둘 중", () => {
  const r = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "go", now: at(170) }, { type: "tick", now: at(470) }, { type: "pause", now: at(470) });
  assert.equal(Q.needsDayChoice(r.state, "2026-12-09"), false);
  assert.equal(Q.needsDayChoice(r.state, "2026-12-10"), true);
  const cont = Q.continueToday(r.state, "2026-12-10", at(90_000));
  assert.deepEqual([cont.state.status, cont.state.day, cont.state.startDay], ["block", "2026-12-10", "2026-12-09"]);
  assert.equal(Q.needsDayChoice(Q.step(cont.state, { type: "pause", now: at(90_001) }).state, "2026-12-10"), false);
  const saved = Q.stopHere(r.state, at(90_000));
  assert.equal(saved.state.status, "done");
  const sum = Q.summarize(saved.state);
  assert.deepEqual(sum.blocks.map((block) => [block.id, block.sec, block.partial ?? false]), [["warm", 165, false], ["run", 300, true]], "한 것만, 안 한 블록은 빠짐");
  assert.equal(sum.date, "2026-12-09", "기록 날짜 = 처음 시작한 날");
});

test("[이 구간 건너뛰기] · [이전] · [한 번 더]", () => {
  // 건너뛴 차례는 시간 · 세트에 안 셈
  let r = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(10) });
  r = go(r.state, { type: "skipPhase", now: at(10) });
  assert.deepEqual([r.state.phase, r.state.phaseSec], [1, 0]);
  assert.deepEqual(kinds(r.cues), ["phase"]);
  r = go(r.state, { type: "tick", now: at(145) });
  assert.equal(r.state.status, "gap");
  assert.deepEqual([Math.round(r.state.runs[0].sec), r.state.runs[0].sets], [145, 2], "다리 흔들기는 10초만 셈(세트 아님) · 런지 2세트");
  // 이전: 3초 넘게 했으면 지금 차례 처음, 아니면 앞 차례
  let p = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(35) }, { type: "prevPhase", now: at(35) });
  assert.deepEqual([p.state.phase, p.state.phaseSec], [1, 0]);
  p = go(p.state, { type: "prevPhase", now: at(36) });
  assert.equal(p.state.phase, 0);
  // 한 번 더: 인터벌 3번에서 지금 빠르게 → 사이 + 빠르게 하나 더
  const line = { id: "i", date: "2026-12-09", blocks: [{ id: "iv", kind: "run", title: "인터벌", min: 10, workout: { mode: "run", kind: "interval", min: 10, steps: [{ kind: "interval", min: 2, effort: 3, reps: 3, rest: { kind: "jog", min: 1, effort: 1 } }], source: "fit" } }] };
  let a = go(Q.newSequence(line, { day: "2026-12-09", now: T0 }), { type: "start", now: T0 }, { type: "tick", now: at(190) });
  assert.equal(a.state.phase, 2, "두 번째 빠르게");
  a = go(a.state, { type: "again", now: at(190) });
  assert.deepEqual(a.state.blocks[0].phases.map((phase) => [phase.kind, phase.extra ?? false]), [["interval", false], ["jog", false], ["interval", false], ["jog", true], ["interval", true], ["jog", false], ["interval", false]]);
  // 쉬는 중에 한 번 더: 빠르게 + 사이
  let b = go(Q.newSequence(line, { day: "2026-12-09", now: T0 }), { type: "start", now: T0 }, { type: "tick", now: at(130) }, { type: "again", now: at(130) });
  assert.deepEqual(b.state.blocks[0].phases.slice(1, 4).map((phase) => [phase.kind, phase.extra ?? false]), [["jog", false], ["interval", true], ["jog", true]]);
  b = go(b.state, { type: "tick", now: at(10_000) });
  assert.equal(b.state.status, "done");
  assert.equal(Math.round(b.state.runs[0].sec), 3 * 120 + 2 * 60 + 180, "더한 만큼 길어짐");
  // 양쪽 동작 왼쪽에서 한 번 더 → 오른쪽 뒤에 (쉬기 · 왼 · 오)
  const c = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(35) }, { type: "again", now: at(35) });
  assert.deepEqual(c.state.blocks[0].phases.slice(1, 6).map((phase) => [phase.type, phase.side ?? "-", phase.extra ?? false]), [["work", "left", false], ["work", "right", false], ["rest", "-", true], ["work", "left", true], ["work", "right", true]]);
});

test("진행 중 남은 블록 순서 바꾸기(지금 · 끝난 블록은 못 움직임)", () => {
  let r = go(fresh(), { type: "start", now: T0 });
  r = go(r.state, { type: "reorder", from: 3, to: 1, now: at(5) });
  assert.deepEqual(r.state.blocks.map((block) => block.id), ["warm", "cool", "run", "gym"]);
  assert.deepEqual(r.state.runs.map((run) => run.id), ["warm", "cool", "run", "gym"]);
  assert.equal(go(r.state, { type: "reorder", from: 0, to: 2, now: at(6) }).state, r.state, "지금 블록은 그대로");
  r = go(r.state, { type: "tick", now: at(165) });
  assert.deepEqual([r.state.gap.next, r.state.gap.auto], [1, true], "준비 → 마무리는 저절로");
  // 창이 떠 있을 때 바꾸면 다음 블록 · 규칙을 다시 셈(소리는 다시 안 냄)
  const moved = go(r.state, { type: "reorder", from: 2, to: 1, now: at(166) });
  assert.deepEqual([moved.state.gap.next, moved.state.blocks[1].id, moved.state.gap.auto, moved.state.gap.locate], [1, "run", false, true]);
  assert.deepEqual(moved.cues, []);
});

test("소리 cue: 블록 시작 · 동작 이름 · 반대쪽 · 절반 · 3 2 1 · 다음은 ○○ · 케이던스 소리는 달리기 구간만", () => {
  const r = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) });
  const types = kinds(r.cues);
  assert.deepEqual(types.slice(0, 2), ["block", "phase"]);
  assert.equal(r.cues[0].title, "준비 운동");
  assert.equal(types.filter((type) => type === "side").length, 2, "런지 2세트 × 반대쪽");
  assert.equal(types.filter((type) => type === "half").length, 5, "30초 동작 5번 절반");
  assert.deepEqual(r.cues.filter((cue) => cue.type === "count").map((cue) => cue.n), [3, 2, 1, 3, 2, 1, 3, 2, 1, 3, 2, 1, 3, 2, 1, 3, 2, 1]);
  assert.ok(!r.cues.some((cue) => cue.type === "nextUp"), "같은 동작 다음 세트 앞에서는 말 안 함");
  assert.ok(!types.includes("metronome"));
  const gym = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "skipNext", now: at(165) }, { type: "go", now: at(166) }, { type: "tick", now: at(200) });
  assert.ok(!gym.cues.some((cue) => cue.type === "nextUp"));
  // 동작이 바뀌는 쉬기에서 "다음은 ○○"
  const two = { id: "t", date: "2026-12-09", blocks: [{ id: "g", kind: "strength", title: "근력", min: 2, moves: [{ moveId: "squat", reps: 10, sets: 1, restSec: 20 }, { moveId: "lunge", reps: 10, sets: 1, restSec: 0 }] }] };
  const n = go(Q.newSequence(two, { day: "2026-12-09", now: T0, moveOf }), { type: "start", now: T0 }, { type: "tick", now: at(31) });
  assert.deepEqual(n.cues.filter((cue) => cue.type === "nextUp"), [{ type: "nextUp", name: "런지" }]);
  // 걷뛰: 걷는 구간엔 케이던스 소리 끔
  const wr = { id: "wr", date: "2026-12-09", blocks: [{ id: "x", kind: "run", title: "걷뛰", min: 4, workout: { mode: "run", kind: "walkrun", min: 4, steps: [{ kind: "jog", min: 1, effort: 1, reps: 2, rest: { kind: "walk", min: 1, effort: 1 } }], source: "fit" } }] };
  const w = go(Q.newSequence(wr, { day: "2026-12-09", now: T0 }), { type: "start", now: T0 }, { type: "tick", now: at(180) });
  assert.deepEqual(w.cues.filter((cue) => cue.type === "metronome").map((cue) => cue.on), [true, false, true, false]);
  // 멈추면 케이던스 소리 끔, 이으면 다시 켬
  const pz = go(Q.newSequence(wr, { day: "2026-12-09", now: T0 }), { type: "start", now: T0 }, { type: "pause", now: at(10) }, { type: "resume", now: at(20) });
  assert.deepEqual(pz.cues.filter((cue) => cue.type === "metronome").map((cue) => cue.on), [true, false, true]);
});

test("끝 요약 → 기기 기록(robom:log:v1) 한 줄: 잰 거리 우선 · 두 번 안 넣음 · 근력만은 안 넣음", () => {
  const store = memory();
  let r = go(fresh(), { type: "start", now: T0 }, { type: "tick", now: at(165) }, { type: "go", now: at(165) }, { type: "tick", now: at(400) }, { type: "distance", m: 2100, now: at(400) }, { type: "tick", now: at(765) }, { type: "stop", now: at(770) });
  const sum = Q.summarize(r.state);
  assert.deepEqual(sum.blocks.map((block) => [block.kind, block.sec, block.m ?? null, block.estimated ?? false]), [["warmup", 165, null, false], ["run", 600, 2100, false]]);
  const saved = Q.recordWorkout(sum, store, at(800));
  assert.equal(saved.duplicate, false);
  assert.deepEqual([saved.run.km, saved.run.sec, saved.run.from, saved.run.date], [2.1, 600, "timer", "2026-12-09"]);
  assert.deepEqual(saved.run.workout.blocks.map((block) => block.kind), ["warmup", "run"]);
  const log = L.readLog(store);
  assert.equal(log.length, 1, "기록 쪽 검사(isRun)가 timer 기록을 받음");
  assert.equal(log[0].workout.id, "seq-1");
  assert.equal(Q.recordWorkout(sum, store, at(900)).duplicate, true);
  assert.equal(L.readLog(store).length, 1);
  const gymOnly = { id: "g", date: "2026-12-09", blocks: [{ id: "s", kind: "strength", title: "근력", min: 1 }] };
  const done = go(Q.newSequence(gymOnly, { day: "2026-12-09", now: T0 }), { type: "start", now: T0 }, { type: "tick", now: at(60) });
  assert.equal(done.state.status, "done");
  assert.equal(Q.recordWorkout(Q.summarize(done.state), store, at(100)), null);
  assert.equal(Q.recordWorkout(sum, null, at(100)), null, "저장 못 하면 null(된 척 안 함)");
});
