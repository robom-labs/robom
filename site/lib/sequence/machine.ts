// 차례대로 진행(⑱-16): 시작 → 블록 안 차례 → 블록 끝 → 넘어가기 창 → 다음 블록 … → 끝.
// 웹 · 앱이 같이 써요. 시계는 넣어 주는 값(now, ms)만 읽고 Date.now 를 부르지 않아요. 소리는 cue 목록만 내요(소리는 화면 · 앱이 냄).
import { INDOOR_BLOCKS, type BlockKind, type BlockLine } from "../blocks/types";
import { buildBlocks, type BuildOptions, type SeqBlock, type SeqPhase } from "./build";

/** 저절로 넘어가기까지 초(⑱-16). */
export const AUTO_GAP_SEC = 10;
/** [30초 더 쉬기]. */
export const MORE_REST_SEC = 30;
/** [이전]: 지금 차례를 이만큼 넘게 했으면 지금 차례 처음으로, 아니면 앞 차례로. */
export const PREV_RESTART_SEC = 3;

export type SeqStatus = "ready" | "block" | "gap" | "paused" | "done";

/** 블록마다 한 것. */
export type BlockRun = {
  id: string;
  state: "todo" | "now" | "done" | "skipped";
  /** 끝까지 안 하고 [여기까지] · 블록 끝내기로 멈춤. */
  partial?: boolean;
  /** 실제로 움직인 초(건너뛴 차례는 안 셈). */
  sec: number;
  /** 끝낸 세트 수(동작 블록, 양쪽 동작은 한 번으로). */
  sets: number;
  /** 구간 계획 거리로 짐작한 m(달리기 · 걷기). */
  estM: number;
  /** 화면 · 앱이 잰 거리(m). 없으면 null. */
  m: number | null;
};

/** 넘어가기 창. */
export type Gap = {
  /** 바로 앞에 끝낸 블록 id(없으면 null). */
  doneId: string | null;
  /** 다음 블록 자리. */
  next: number;
  /** 저절로 넘어감(집 안 → 집 안, 켬일 때). */
  auto: boolean;
  /** 저절로 시작할 때(ms). 눌러야 하면 null. */
  until: number | null;
  /** [30초 더 쉬기] 끝나는 때(ms). */
  restUntil: number | null;
  /** 다음이 달리기 · 걷기 → 위치 미리 잡기. */
  locate: boolean;
};

export type SeqState = {
  v: 1;
  id: string;
  lineId: string;
  /** 오늘 줄(today-<날짜>)만: 시작할 때 줄에 든 훈련(today-line lineKey). 멈춘 뒤 훈련이 바뀌었는지 봐요. */
  source?: string;
  /** 블록 줄의 날짜. */
  date: string;
  /** 처음 시작한 날(기록 날짜) · 지금 이어 하는 날(날 바뀜 확인). */
  startDay: string;
  day: string;
  title: string;
  blocks: SeqBlock[];
  runs: BlockRun[];
  status: SeqStatus;
  /** 지금 블록 자리(ready 면 -1). */
  at: number;
  phase: number;
  /** 지금 차례에서 지난 초(mark 때까지). */
  phaseSec: number;
  /** 마지막으로 시간을 센 때(ms). 블록이 가는 중일 때만. */
  mark: number | null;
  gap: Gap | null;
  paused: { from: "block" | "gap"; by: "user" | "interrupt"; at: number; gapLeftMs: number | null; restLeftMs: number | null } | null;
  /** 저절로 넘어가기 켬(설정, 기본 켬). */
  auto: boolean;
  /** 케이던스 소리가 지금 켜져야 하는지(달리기 구간만). */
  metro: boolean;
  startedAt: number | null;
  endedAt: number | null;
  updatedAt: number;
};

export type SeqCue =
  | { type: "block"; index: number; kind: BlockKind; title: string; min: number }
  | { type: "phase"; index: number; phase: SeqPhase }
  /** 양쪽 동작의 반대쪽 */
  | { type: "side" }
  | { type: "half" }
  | { type: "count"; n: 3 | 2 | 1 }
  /** 쉬는 차례에 들어갈 때 다음 동작 이름("다음은 ○○") */
  | { type: "nextUp"; name: string }
  /** 블록 끝 · 넘어가기 창("준비 운동 끝. 다음은 조깅 20분.") */
  | { type: "blockEnd"; done: { kind: BlockKind; title: string } | null; next: { kind: BlockKind; title: string; min: number } | null }
  | { type: "metronome"; on: boolean }
  | { type: "restEnd" }
  | { type: "finish" };

export type SeqEvent =
  | { type: "start"; now: number }
  | { type: "tick"; now: number }
  | { type: "pause"; now: number; by?: "user" | "interrupt" }
  | { type: "resume"; now: number }
  /** 넘어가기 창 [시작] */
  | { type: "go"; now: number }
  /** [30초 더 쉬기] */
  | { type: "moreRest"; now: number }
  /** 넘어가기 창 [건너뛰기]: 다음 블록을 안 하고 그다음으로 */
  | { type: "skipNext"; now: number }
  /** [여기까지] */
  | { type: "stop"; now: number }
  /** [이 구간 건너뛰기] · 동작 [다음] */
  | { type: "skipPhase"; now: number }
  /** 동작 [이전] */
  | { type: "prevPhase"; now: number }
  /** [한 번 더] */
  | { type: "again"; now: number }
  /** 이 블록 그만하고 넘어가기 창으로 */
  | { type: "endBlock"; now: number }
  /** 남은 블록 순서 바꾸기(자리 from → to) */
  | { type: "reorder"; from: number; to: number; now: number }
  /** 이 블록에서 잰 거리(m, 블록 안 누적) */
  | { type: "distance"; m: number; now: number }
  | { type: "setAuto"; on: boolean; now: number };

export type StepResult = { state: SeqState; cues: SeqCue[] };

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Math.random().toString(36).slice(2, 12)}`);
const isIndoor = (kind: BlockKind) => INDOOR_BLOCKS.includes(kind);

/** 줄 → 시작 전 상태. day = 오늘(한국 날짜, 화면이 넣어 줌). */
export function newSequence(line: Pick<BlockLine, "id" | "date" | "blocks" | "name">, options: BuildOptions & { day: string; now: number; auto?: boolean; title?: string; id?: string }): SeqState {
  const blocks = buildBlocks(line, options);
  return {
    v: 1, id: options.id ?? newId(), lineId: line.id, date: line.date, startDay: options.day, day: options.day,
    title: options.title ?? line.name ?? blocks.map((block) => block.title).join(" → ").slice(0, 60),
    blocks, runs: blocks.map((block) => ({ id: block.id, state: "todo", sec: 0, sets: 0, estM: 0, m: null })),
    status: "ready", at: -1, phase: 0, phaseSec: 0, mark: null, gap: null, paused: null, auto: options.auto ?? true, metro: false,
    startedAt: null, endedAt: null, updatedAt: options.now,
  };
}

// ── 안쪽 도우미(새 값을 만들어 돌려줘요) ──

type Draft = { s: SeqState; cues: SeqCue[] };

const setRun = (s: SeqState, index: number, patch: Partial<BlockRun>): SeqState => ({ ...s, runs: s.runs.map((run, at) => (at === index ? { ...run, ...patch } : run)) });

function wantMetro(s: SeqState) {
  if (s.status !== "block") return false;
  const block = s.blocks[s.at];
  const phase = block?.phases[s.phase];
  return !!block && block.kind === "run" && !!phase && phase.kind !== "walk";
}
function syncMetro(d: Draft) {
  const on = wantMetro(d.s);
  if (on !== d.s.metro) {
    d.s = { ...d.s, metro: on };
    d.cues.push({ type: "metronome", on });
  }
}

/** 차례에 들어설 때 소리. */
function phaseCue(d: Draft) {
  const block = d.s.blocks[d.s.at];
  const phase = block.phases[d.s.phase];
  if (phase.side === "right") d.cues.push({ type: "side" });
  else d.cues.push({ type: "phase", index: d.s.phase, phase });
  if (phase.type === "rest") {
    const next = block.phases.slice(d.s.phase + 1).find((item) => item.type === "work");
    const before = block.phases.slice(0, d.s.phase).reverse().find((item) => item.type === "work");
    if (next && next.name !== before?.name) d.cues.push({ type: "nextUp", name: next.name });
  }
  syncMetro(d);
}

function enterBlock(d: Draft, index: number, at: number) {
  const block = d.s.blocks[index];
  d.s = setRun({ ...d.s, status: "block", at: index, phase: 0, phaseSec: 0, mark: at, gap: null, paused: null, startedAt: d.s.startedAt ?? at }, index, { state: "now" });
  d.cues.push({ type: "block", index, kind: block.kind, title: block.title, min: block.min });
  phaseCue(d);
}

const nextTodo = (s: SeqState) => s.runs.findIndex((run, index) => index > s.at && run.state === "todo");

function finish(d: Draft, at: number) {
  d.s = { ...d.s, status: "done", mark: null, gap: null, paused: null, endedAt: at };
  syncMetro(d);
  d.cues.push({ type: "finish" });
}

/** 넘어가기 창 만들기(또는 다시 셈). 남은 블록이 없으면 끝. */
function openGap(d: Draft, doneId: string | null, at: number, keepRest: number | null = null, quiet = false) {
  const next = nextTodo(d.s);
  if (next < 0) return finish(d, at);
  const nextBlock = d.s.blocks[next];
  const done = doneId ? d.s.blocks.find((block) => block.id === doneId) ?? null : null;
  const auto = d.s.auto && (!done || isIndoor(done.kind)) && isIndoor(nextBlock.kind);
  const restUntil = keepRest !== null && keepRest > at ? keepRest : null;
  const until = auto ? Math.max(at + AUTO_GAP_SEC * 1000, restUntil ?? 0) : null;
  d.s = { ...d.s, status: "gap", mark: null, phaseSec: 0, gap: { doneId, next, auto, until, restUntil, locate: !isIndoor(nextBlock.kind) } };
  syncMetro(d);
  if (!quiet) d.cues.push({ type: "blockEnd", done: done ? { kind: done.kind, title: done.title } : null, next: { kind: nextBlock.kind, title: nextBlock.title, min: nextBlock.min } });
}

/** 지금 블록을 끝냄(다 함 · 그만함) → 넘어가기 창. */
function endBlock(d: Draft, at: number, partial: boolean) {
  const run = d.s.runs[d.s.at];
  const did = run.sec > 0 || !partial;
  d.s = setRun(d.s, d.s.at, did ? { state: "done", ...(partial ? { partial: true } : {}) } : { state: "skipped" });
  openGap(d, did ? d.s.blocks[d.s.at].id : lastDoneId(d.s), at);
}
const lastDoneId = (s: SeqState) => {
  for (let index = s.at; index >= 0; index -= 1) if (s.runs[index]?.state === "done") return s.runs[index].id;
  return null;
};

/** 차례 하나 마침(시간으로 끝냄 = counted). */
function nextPhase(d: Draft, at: number, counted: boolean) {
  const block = d.s.blocks[d.s.at];
  const phase = block.phases[d.s.phase];
  if (counted && phase.type === "work" && phase.side !== "right" && phase.moveId) d.s = setRun(d.s, d.s.at, { sets: d.s.runs[d.s.at].sets + 1 });
  if (d.s.phase + 1 >= block.phases.length) return endBlock(d, at, !counted && d.s.phase + 1 < block.phases.length);
  d.s = { ...d.s, phase: d.s.phase + 1, phaseSec: 0 };
  phaseCue(d);
}

/** 블록 안 시간 흘리기(now 까지). 블록이 끝나면 넘어가기 창(남은 시간은 버림). */
function advance(d: Draft, now: number) {
  while (d.s.status === "block" && d.s.mark !== null && now > d.s.mark) {
    const block = d.s.blocks[d.s.at];
    const phase = block.phases[d.s.phase];
    const left = phase.sec - d.s.phaseSec;
    const use = Math.min(left, (now - d.s.mark) / 1000);
    const from = d.s.phaseSec;
    const to = from + use;
    const run = d.s.runs[d.s.at];
    d.s = setRun({ ...d.s, phaseSec: to, mark: d.s.mark + use * 1000 }, d.s.at, { sec: run.sec + use, estM: run.estM + (phase.m ? (phase.m * use) / phase.sec : 0) });
    const crossed = (point: number) => from < point && point <= to;
    if (phase.type === "work" && phase.sec >= 20 && crossed(phase.sec / 2)) d.cues.push({ type: "half" });
    if (phase.sec >= 5) for (const n of [3, 2, 1] as const) if (crossed(phase.sec - n)) d.cues.push({ type: "count", n });
    if (to >= phase.sec - 1e-6) nextPhase(d, d.s.mark ?? now, true);
  }
}

/** 넘어가기 창 시간 흘리기: 저절로 시작 · 30초 쉬기 끝. */
function gapTime(d: Draft, now: number) {
  const gap = d.s.gap;
  if (d.s.status !== "gap" || !gap) return;
  if (gap.restUntil !== null && now >= gap.restUntil) {
    d.s = { ...d.s, gap: { ...gap, restUntil: null } };
    d.cues.push({ type: "restEnd" });
  }
  const until = d.s.gap?.until ?? null;
  if (until !== null && now >= until) enterBlock(d, gap.next, until);
}

/** now 까지 흘리기: 블록 → 창 → (저절로) 다음 블록 … 화면이 오래 멈췄다 와도 한 번에 맞춰요. */
function flow(d: Draft, now: number) {
  for (let guard = 0; guard < 10_000; guard += 1) {
    if (d.s.status === "block") {
      advance(d, now);
      if (d.s.status === "block") return;
    } else if (d.s.status === "gap") {
      gapTime(d, now);
      if (d.s.status === "gap") return;
    } else return;
  }
}

/** 한 번 더: 지금(또는 바로 앞) 하기 차례를 한 번 더, 사이 쉬기와 함께. */
function again(d: Draft) {
  const block = d.s.blocks[d.s.at];
  const phases = block.phases;
  const current = phases[d.s.phase];
  const workIndex = current.type === "work" ? d.s.phase : phases.slice(0, d.s.phase).map((item) => item.type).lastIndexOf("work");
  if (workIndex < 0) return false;
  const work = phases[workIndex];
  const works = (work.side ? phases.filter((item) => item.type === "work" && item.group === work.group && item.rep === work.rep) : [work]).map((item) => ({ ...item, extra: true }));
  const rest = phases.find((item) => item.type === "rest" && item.group === work.group);
  const rests: SeqPhase[] = rest ? [{ ...rest, extra: true }] : [];
  const insert = current.type === "work" ? [...rests, ...works] : [...works, ...rests];
  // 양쪽 동작의 왼쪽을 하는 중이면 오른쪽 뒤에 넣어요.
  const at = current.side === "left" && phases[d.s.phase + 1]?.side === "right" ? d.s.phase + 2 : d.s.phase + 1;
  const nextPhases = [...phases.slice(0, at), ...insert, ...phases.slice(at)];
  d.s = { ...d.s, blocks: d.s.blocks.map((item, index) => (index === d.s.at ? { ...item, phases: nextPhases } : item)) };
  return true;
}

function reorder(d: Draft, from: number, to: number, now: number) {
  const locked = d.s.at;
  const count = d.s.blocks.length;
  if (from <= locked || to <= locked || from >= count || to >= count || from === to || d.s.runs[from].state !== "todo") return false;
  const move = <T,>(list: readonly T[]) => {
    const copy = [...list];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    return copy;
  };
  d.s = { ...d.s, blocks: move(d.s.blocks), runs: move(d.s.runs) };
  if (d.s.status === "gap" && d.s.gap) openGap(d, d.s.gap.doneId, now, d.s.gap.restUntil, true);
  else if (d.s.status === "paused" && d.s.paused?.from === "gap" && d.s.gap) {
    const next = nextTodo(d.s);
    d.s = { ...d.s, gap: { ...d.s.gap, next, locate: !isIndoor(d.s.blocks[next].kind) } };
  }
  return true;
}

/** 상태 기계 한 걸음. 바뀌지 않으면 같은 state 를 돌려줘요(cues 빈 배열). */
export function step(state: SeqState, event: SeqEvent): StepResult {
  const d: Draft = { s: state, cues: [] };
  const now = event.now;
  const s = state;
  if (s.status === "done") return { state, cues: [] };
  switch (event.type) {
    case "start":
      if (s.status !== "ready") return { state, cues: [] };
      if (s.blocks.length === 0) finish(d, now);
      else enterBlock(d, 0, now);
      break;
    case "tick":
      if (s.status !== "block" && s.status !== "gap") return { state, cues: [] };
      flow(d, now);
      break;
    case "pause": {
      if (s.status !== "block" && s.status !== "gap") return { state, cues: [] };
      flow(d, now);
      if (d.s.status === "block") d.s = { ...d.s, status: "paused", mark: null, paused: { from: "block", by: event.by ?? "user", at: now, gapLeftMs: null, restLeftMs: null } };
      else if (d.s.status === "gap") d.s = pauseGap(d.s, now, event.by ?? "user");
      if (d.s.metro) {
        d.s = { ...d.s, metro: false };
        d.cues.push({ type: "metronome", on: false });
      }
      break;
    }
    case "resume": {
      const paused = s.paused;
      if (s.status !== "paused" || !paused) return { state, cues: [] };
      if (paused.from === "block") {
        d.s = { ...s, status: "block", mark: now, paused: null };
        syncMetro(d);
      } else if (s.gap) {
        d.s = { ...s, status: "gap", paused: null, gap: { ...s.gap, until: paused.gapLeftMs === null ? null : now + paused.gapLeftMs, restUntil: paused.restLeftMs === null ? null : now + paused.restLeftMs } };
      }
      break;
    }
    case "go":
      if (!s.gap || !(s.status === "gap" || (s.status === "paused" && s.paused?.from === "gap"))) return { state, cues: [] };
      enterBlock(d, s.gap.next, now);
      break;
    case "moreRest": {
      const gap = s.gap;
      if (s.status !== "gap" || !gap) return { state, cues: [] };
      const restUntil = Math.max(gap.restUntil ?? now, now) + MORE_REST_SEC * 1000;
      d.s = { ...s, gap: { ...gap, restUntil, until: gap.until === null ? null : Math.max(gap.until, restUntil) } };
      break;
    }
    case "skipNext": {
      const gap = s.gap;
      if (s.status !== "gap" || !gap) return { state, cues: [] };
      d.s = setRun(s, gap.next, { state: "skipped" });
      openGap(d, gap.doneId, now);
      break;
    }
    case "stop":
      if (s.status === "ready") return { state, cues: [] };
      flow(d, now);
      if (d.s.status === "block" || (d.s.status === "paused" && d.s.paused?.from === "block")) {
        const run = d.s.runs[d.s.at];
        d.s = setRun(d.s, d.s.at, run.sec > 0 ? { state: "done", partial: true } : { state: "skipped" });
      }
      finish(d, now);
      break;
    case "skipPhase":
      if (s.status !== "block") return { state, cues: [] };
      advance(d, now);
      if (d.s.status !== "block") break;
      nextPhase(d, now, false);
      if (d.s.status === "block") d.s = { ...d.s, mark: now };
      break;
    case "prevPhase":
      if (s.status !== "block") return { state, cues: [] };
      advance(d, now);
      if (d.s.status !== "block") break;
      d.s = { ...d.s, phase: d.s.phaseSec >= PREV_RESTART_SEC || d.s.phase === 0 ? d.s.phase : d.s.phase - 1, phaseSec: 0, mark: now };
      phaseCue(d);
      break;
    case "again":
      if (s.status !== "block" && !(s.status === "paused" && s.paused?.from === "block")) return { state, cues: [] };
      if (s.status === "block") advance(d, now);
      if (!(d.s.status === "block" || d.s.status === "paused") || !again(d)) return { state, cues: [] };
      break;
    case "endBlock":
      if (s.status !== "block" && !(s.status === "paused" && s.paused?.from === "block")) return { state, cues: [] };
      if (s.status === "block") advance(d, now);
      if (d.s.status === "block" || d.s.status === "paused") endBlock(d, now, true);
      break;
    case "reorder":
      if (!reorder(d, event.from, event.to, now)) return { state, cues: [] };
      break;
    case "distance": {
      const inBlock = s.status === "block" || (s.status === "paused" && s.paused?.from === "block");
      if (!inBlock || !(event.m >= 0) || !Number.isFinite(event.m)) return { state, cues: [] };
      d.s = setRun(s, s.at, { m: event.m });
      break;
    }
    case "setAuto":
      d.s = { ...s, auto: event.on };
      if (s.status === "gap" && s.gap) openGapQuiet(d, now);
      break;
  }
  d.s = { ...d.s, updatedAt: now };
  return { state: d.s, cues: d.cues };
}

/** 설정만 바뀜: 창을 다시 세되 소리는 다시 내지 않아요. */
function openGapQuiet(d: Draft, now: number) {
  const gap = d.s.gap;
  if (!gap) return;
  const quiet: Draft = { s: d.s, cues: [] };
  openGap(quiet, gap.doneId, now, gap.restUntil);
  d.s = quiet.s;
}

function pauseGap(s: SeqState, now: number, by: "user" | "interrupt"): SeqState {
  const gap = s.gap;
  return { ...s, status: "paused", paused: { from: "gap", by, at: now, gapLeftMs: gap?.until == null ? null : Math.max(0, gap.until - now), restLeftMs: gap?.restUntil == null ? null : Math.max(0, gap.restUntil - now) } };
}

/** 여러 걸음을 차례로(시험 · 되살리기). */
export function run(state: SeqState, events: readonly SeqEvent[]): StepResult {
  let current = state;
  const cues: SeqCue[] = [];
  for (const event of events) {
    const result = step(current, event);
    current = result.state;
    cues.push(...result.cues);
  }
  return { state: current, cues };
}

// ── 화면이 읽는 모양 ──

export type SeqView = {
  status: SeqStatus;
  block: SeqBlock | null;
  phase: SeqPhase | null;
  nextPhase: SeqPhase | null;
  /** 지금 차례 남은 초(올림) · 지난 비율 */
  left: number;
  ratio: number;
  /** 화면 위 블록 점 줄 */
  dots: { id: string; kind: BlockKind; title: string; state: BlockRun["state"]; train?: SeqBlock["train"] }[];
  gap: (Gap & { countdown: number | null; restLeft: number | null; nextBlock: SeqBlock; doneBlock: SeqBlock | null }) | null;
  /** 남은 분(지금 블록 남은 것 + 남은 블록) */
  minLeft: number;
  metronome: boolean;
};

/** 지금 화면(now 까지 흐른 시간은 보여 주기만 하고 상태는 안 바꿔요 — 바꾸는 것은 tick). */
export function view(state: SeqState, now: number): SeqView {
  const block = state.at >= 0 ? state.blocks[state.at] ?? null : null;
  const inBlock = block && (state.status === "block" || (state.status === "paused" && state.paused?.from === "block"));
  const phase = inBlock ? block.phases[state.phase] ?? null : null;
  const live = state.status === "block" && state.mark !== null ? Math.max(0, (now - state.mark) / 1000) : 0;
  const done = phase ? Math.min(phase.sec, state.phaseSec + live) : 0;
  const gap = state.gap && (state.status === "gap" || state.paused?.from === "gap") ? state.gap : null;
  const paused = state.status === "paused" ? state.paused : null;
  const secs = (ms: number | null) => (ms === null ? null : Math.max(0, Math.ceil(ms / 1000 - 1e-9)));
  return {
    status: state.status,
    block: inBlock ? block : null,
    phase,
    nextPhase: inBlock ? block.phases[state.phase + 1] ?? null : null,
    left: phase ? Math.ceil(phase.sec - done - 1e-9) : 0,
    ratio: phase ? done / phase.sec : 0,
    dots: state.blocks.map((item, index) => ({ id: item.id, kind: item.kind, title: item.title, state: state.runs[index].state, ...(item.train ? { train: item.train } : {}) })),
    gap: gap
      ? {
          ...gap,
          countdown: paused ? secs(paused.gapLeftMs) : gap.until === null ? null : secs(gap.until - now),
          restLeft: paused ? secs(paused.restLeftMs) : gap.restUntil === null ? null : secs(gap.restUntil - now),
          nextBlock: state.blocks[gap.next],
          doneBlock: gap.doneId ? state.blocks.find((item) => item.id === gap.doneId) ?? null : null,
        }
      : null,
    minLeft: minLeft(state, done),
    metronome: state.metro,
  };
}

/**
 * 남은 분: 줄에 적힌 분(block.min)으로 세요 — 지금 블록은 남은 비율만큼 + 아직 안 한 블록.
 * 동작 시간을 더한 값은 적힌 분과 조금 달라서, 그것으로 세면 50분짜리가 시작하자마자 49분이 돼요(폰 카드 · 순서 줄과 어긋남).
 */
export function minLeft(state: SeqState, doneInPhase = state.phaseSec) {
  let min = 0;
  const inBlock = state.status === "block" || (state.status === "paused" && state.paused?.from === "block");
  if (inBlock && state.at >= 0) {
    const block = state.blocks[state.at];
    const secOf = (phases: readonly SeqPhase[]) => phases.reduce((sum, item) => sum + item.sec, 0);
    const all = secOf(block.phases);
    if (all > 0) min += block.min * Math.max(0, (secOf(block.phases.slice(state.phase)) - doneInPhase) / all);
  }
  state.runs.forEach((runItem, index) => {
    if (runItem.state === "todo") min += state.blocks[index].min;
  });
  return Math.ceil(min - 1e-9);
}
