// 따라 하기 타이머(MASTER_PLAN_V2 3-6 "따라 하기 타이머" · ⑥-4 "인터벌 타이머는 훈련 자세히 · 근력 따라 하기 안에").
// 근력 루틴 · 러닝 훈련(steps[])을 "차례(phase)" 한 줄로 펴고, 지난 시간으로 지금 차례 · 남은 초 · 소리 낼 때를 계산해요.
// 시계는 벽시계 기준이에요(화면이 꺼졌다 켜져도 지난 시간이 맞아요). 여기에는 소리 · 화면 코드가 없어요.
import { SEC_PER_REP, type GymRoutine } from "../../data/train-v2/gym-routines";
import { flatten, STEP_NAME, type Effort, type PaceOf, type Step, type StepKind } from "../plan-engine/steps";

export type Phase = {
  /** work = 하는 차례 · rest = 쉬는 차례(반복 사이 조깅 · 걷기 포함) */
  type: "work" | "rest";
  /** 이름(동작 이름 · 구간 이름) */
  name: string;
  /** 초(정수, 1 이상) */
  sec: number;
  /** 몇 번째 묶음(동작 · 구간, 0부터) */
  group: number;
  /** 세트 · 반복: 몇 번째 / 모두 몇 번 */
  rep: number;
  reps: number;
  /** 근력: 부위 키 · 횟수(횟수 동작일 때) */
  part?: string;
  count?: number;
  /** 러닝: 구간 종류 · 강도 · 거리(m) */
  kind?: StepKind;
  effort?: Effort;
  m?: number;
};

const whole = (sec: number) => Math.max(1, Math.round(sec));

/** 근력 루틴 → 차례. 세트마다 "하기 → 쉬기", 맨 마지막 쉬기는 없어요. */
export function gymPhases(routine: GymRoutine): Phase[] {
  const out: Phase[] = [];
  routine.moves.forEach((move, group) => {
    for (let set = 1; set <= move.sets; set += 1) {
      out.push({ type: "work", name: move.name, sec: whole(move.sec ?? (move.reps ?? 0) * SEC_PER_REP), group, rep: set, reps: move.sets, part: move.part, ...(move.reps ? { count: move.reps } : {}) });
      if (move.restSec > 0) out.push({ type: "rest", name: "쉬기", sec: whole(move.restSec), group, rep: set, reps: move.sets, part: move.part });
    }
  });
  if (out.length && out[out.length - 1].type === "rest") out.pop();
  return out;
}

/** 러닝 훈련(steps[]) → 차례. 트랙 그림과 같은 펼친 구간을 읽어요. */
export function runPhases(steps: readonly Step[], paceOf: PaceOf): Phase[] {
  return flatten(steps, paceOf).map((item) => ({ type: item.rest ? "rest" as const : "work" as const, name: STEP_NAME[item.kind], sec: whole(item.sec), group: item.group, rep: item.rep, reps: item.reps, kind: item.kind, effort: item.effort, m: Math.round(item.m) }));
}

export const totalSec = (phases: readonly Phase[]) => phases.reduce((sum, phase) => sum + phase.sec, 0);

export type TimerView = {
  /** 지금 차례 번호(끝났으면 마지막 번호) */
  index: number;
  phase: Phase | null;
  /** 지금 차례의 남은 초(올림: 0.2초 남아도 1) */
  left: number;
  /** 지금 차례에서 지난 비율(0~1) */
  ratio: number;
  next: Phase | null;
  /** 전체: 지난 초 · 모두 몇 초 */
  elapsed: number;
  total: number;
  finished: boolean;
};

/** 지난 초 → 지금 화면. */
export function timerAt(phases: readonly Phase[], elapsedSec: number): TimerView {
  const total = totalSec(phases);
  const elapsed = Math.min(total, Math.max(0, elapsedSec));
  if (phases.length === 0 || elapsed >= total) return { index: Math.max(0, phases.length - 1), phase: phases[phases.length - 1] ?? null, left: 0, ratio: 1, next: null, elapsed, total, finished: true };
  let start = 0;
  let index = 0;
  while (elapsed >= start + phases[index].sec) {
    start += phases[index].sec;
    index += 1;
  }
  const phase = phases[index];
  const inside = elapsed - start;
  return { index, phase, left: Math.ceil(phase.sec - inside - 1e-9), ratio: inside / phase.sec, next: phases[index + 1] ?? null, elapsed, total, finished: false };
}

/** 차례 번호 → 그 차례가 시작하는 초(건너뛰기 · 앞으로 가기). */
export function startOf(phases: readonly Phase[], index: number) {
  const to = Math.min(phases.length, Math.max(0, index));
  return phases.slice(0, to).reduce((sum, phase) => sum + phase.sec, 0);
}

export type Cue =
  /** 차례가 바뀜(이름을 말해요) */
  | { at: number; type: "start"; index: number; phase: Phase }
  /** 끝나기 3 · 2 · 1초 전 삑 */
  | { at: number; type: "count"; index: number; n: 3 | 2 | 1 }
  | { at: number; type: "finish" };

/** (from, to] 사이에 내야 할 소리. 화면이 멈췄다 한꺼번에 흘러도 빠뜨리지 않게 사이를 통째로 받아요. 5초 아래 차례는 세지 않아요. */
export function cuesBetween(phases: readonly Phase[], from: number, to: number): Cue[] {
  const out: Cue[] = [];
  const hit = (at: number) => (from < 0 ? at >= 0 && at <= to : at > from && at <= to);
  let start = 0;
  phases.forEach((phase, index) => {
    if (hit(start)) out.push({ at: start, type: "start", index, phase });
    if (phase.sec >= 5) for (const n of [3, 2, 1] as const) if (hit(start + phase.sec - n)) out.push({ at: start + phase.sec - n, type: "count", index, n });
    start += phase.sec;
  });
  if (phases.length && hit(start)) out.push({ at: start, type: "finish" });
  return out.sort((a, b) => a.at - b.at);
}

// ── 시계: 벽시계(ms)로 지난 시간을 세요 ──

export type Clock = {
  /** 시작한 때(ms). 아직이면 null */
  startedAt: number | null;
  /** 멈춘 때(ms). 가는 중이면 null */
  pausedAt: number | null;
  /** 지금까지 멈춰 있던 시간(ms) + 건너뛴 만큼(음수 가능) */
  offMs: number;
};
export const newClock = (): Clock => ({ startedAt: null, pausedAt: null, offMs: 0 });
export const startClock = (clock: Clock, now: number): Clock => (clock.startedAt === null ? { startedAt: now, pausedAt: null, offMs: 0 } : clock);
export const pauseClock = (clock: Clock, now: number): Clock => (clock.startedAt === null || clock.pausedAt !== null ? clock : { ...clock, pausedAt: now });
export const resumeClock = (clock: Clock, now: number): Clock => (clock.pausedAt === null ? clock : { ...clock, pausedAt: null, offMs: clock.offMs + (now - clock.pausedAt) });
/** 지난 초(소수). */
export const clockSec = (clock: Clock, now: number) => (clock.startedAt === null ? 0 : Math.max(0, ((clock.pausedAt ?? now) - clock.startedAt - clock.offMs) / 1000));
/** 지난 시간을 sec 로 맞춰요(다음 차례로 · 앞 차례로). */
export const seekClock = (clock: Clock, now: number, sec: number): Clock => (clock.startedAt === null ? clock : { ...clock, offMs: (clock.pausedAt ?? now) - clock.startedAt - Math.max(0, sec) * 1000 });
export const running = (clock: Clock) => clock.startedAt !== null && clock.pausedAt === null;
