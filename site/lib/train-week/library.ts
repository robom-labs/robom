// 훈련 90 한 벌(이름 · 묶음 · 분)과 이름 짓기. 구간은 data/train-v2/run-workouts.ts 것을 그대로 읽어요(id 도 그대로 — 옛 링크 유지).
import { RUN_WORKOUTS } from "../../data/train-v2/run-workouts";
import type { LevelIndex } from "../plan-engine/levels";
import type { Step, StepKind } from "../plan-engine/steps";
import type { TagKey } from "./types";

export type LibraryRun = { id: string; level: LevelIndex; tag: TagKey; name: string; steps: readonly Step[]; min: number };

/** [id, 묶음, 이름, 분(거리로 적힌 훈련은 그 수준 기록으로 어림한 분)] */
const ROWS: readonly (readonly [string, TagKey, string, number])[] = [
  // 수준 0
  ["intro-run-walk-1-2", "wr", "1분 달리기 + 2분 걷기 × 8", 32],
  ["intro-run-walk-2-2", "wr", "2분 달리기 + 2분 걷기 × 6", 32],
  ["intro-run-walk-3-1", "wr", "3분 달리기 + 1분 걷기 × 6", 33],
  ["intro-steady-2min", "tp", "2분 지속주 × 5", 31],
  ["intro-steady-3min", "tp", "3분 지속주 × 4", 31],
  ["intro-quick-30s", "iv", "30초 인터벌 × 8", 28],
  ["intro-quick-1min", "iv", "1분 인터벌 × 6", 29],
  ["intro-long-run-walk-2-1", "ls", "2분 달리기 + 1분 걷기 × 10", 39],
  ["intro-long-run-walk-3-1", "ls", "3분 달리기 + 1분 걷기 × 8", 37],
  ["intro-recovery-walk", "rc", "25분 회복 걷기", 25],
  ["intro-recovery-run-walk", "rc", "1분 달리기 + 3분 걷기 × 6", 27],
  ["intro-race-3k", "rp", "3km 완주", 33],
  ["intro-race-run-walk-4-1", "rp", "4분 달리기 + 1분 걷기 × 6", 35],
  // 수준 1
  ["novice-easy-30", "jog", "30분 이지런", 30],
  ["novice-easy-strides-4", "jog", "25분 이지런 + 질주 4회", 29],
  ["novice-tempo-10", "tp", "10분 지속주", 30],
  ["novice-tempo-5x3", "tp", "5분 지속주 × 3", 39],
  ["novice-build-30", "bu", "30분 빌드업", 30],
  ["novice-400x6", "iv", "400m 인터벌 × 6", 44],
  ["novice-1min-x8", "iv", "1분 인터벌 × 8", 39],
  ["novice-hill-30s-x6", "hl", "언덕 인터벌 30초 × 6", 31],
  ["novice-lsd-60", "ls", "60분 LSD", 60],
  ["novice-long-75", "ls", "75분 LSD", 75],
  ["novice-recovery-25", "rc", "25분 회복런", 25],
  ["novice-recovery-run-walk", "rc", "5분 달리기 + 1분 걷기 × 5", 29],
  ["novice-5k-time-trial", "rp", "5K TT", 54],
  ["novice-goal-pace-1k-x3", "rp", "대회 페이스 1km × 3", 44],
  // 수준 2
  ["mid-easy-45", "jog", "45분 이지런", 45],
  ["mid-easy-strides-6", "jog", "40분 이지런 + 질주 6회", 47],
  ["mid-tempo-20", "tp", "20분 지속주", 45],
  ["mid-cruise-1k-x4", "tp", "크루즈 인터벌 1km × 4", 50],
  ["mid-progression-45", "bu", "45분 빌드업", 45],
  ["mid-800x5", "iv", "800m 인터벌 × 5", 53],
  ["mid-1k-x5", "iv", "1km 인터벌 × 5", 61],
  ["mid-hill-1min-x8", "hl", "언덕 인터벌 1분 × 8", 47],
  ["mid-lsd-90", "ls", "90분 LSD", 90],
  ["mid-long-75-m15", "ls", "75분 롱런 + 대회 페이스 15분", 90],
  ["mid-recovery-30", "rc", "30분 회복런", 30],
  ["mid-recovery-35", "rc", "35분 회복런", 35],
  ["mid-goal-pace-2k-x3", "rp", "대회 페이스 2km × 3", 65],
  ["mid-3k-time-trial", "rp", "3K TT", 42],
  ["mid-m-pace-6k", "rp", "6km 대회 페이스주", 61],
  // 수준 3
  ["adv-easy-55", "jog", "55분 이지런", 55],
  ["adv-easy-strides-8", "jog", "45분 이지런 + 질주 8회", 55],
  ["adv-tempo-25", "tp", "25분 지속주", 50],
  ["adv-cruise-1600-x4", "tp", "크루즈 인터벌 1.6km × 4", 57],
  ["adv-threshold-3k-x3", "tp", "3km 지속주 × 3", 70],
  ["adv-1k-x6", "iv", "1km 인터벌 × 6", 63],
  ["adv-1200-x5", "iv", "1200m 인터벌 × 5", 62],
  ["adv-yasso-800-x8", "iv", "야소 800 × 8", 73],
  ["adv-hill-90s-x8", "hl", "언덕 인터벌 90초 × 8", 55],
  ["adv-lsd-120", "ls", "120분 LSD", 120],
  ["adv-long-90-m20", "ls", "90분 롱런 + 대회 페이스 20분", 110],
  ["adv-recovery-40", "rc", "40분 회복런", 40],
  ["adv-recovery-6k", "rc", "6km 회복런", 40],
  ["adv-10k-time-trial", "rp", "10K TT", 72],
  ["adv-m-pace-10k", "rp", "10km 대회 페이스주", 74],
  // 수준 4
  ["masters-easy-60", "jog", "60분 이지런", 60],
  ["masters-easy-strides-8", "jog", "50분 이지런 + 질주 8회", 60],
  ["masters-easy-12k", "jog", "12km 이지런", 63],
  ["masters-tempo-2x15", "tp", "15분 지속주 × 2", 58],
  ["masters-cruise-2k-x4", "tp", "크루즈 인터벌 2km × 4", 62],
  ["masters-threshold-4k-x3", "tp", "4km 지속주 × 3", 78],
  ["masters-1k-x8", "iv", "1km 인터벌 × 8", 78],
  ["masters-1600-x5", "iv", "1600m 인터벌 × 5", 72],
  ["masters-hill-2min-x8", "hl", "언덕 인터벌 2분 × 8", 67],
  ["masters-lsd-140", "ls", "140분 LSD", 140],
  ["masters-long-100-m30", "ls", "100분 롱런 + 대회 페이스 30분", 130],
  ["masters-recovery-45", "rc", "45분 회복런", 45],
  ["masters-recovery-7k", "rc", "7km 회복런", 42],
  ["masters-m-pace-12k", "rp", "12km 대회 페이스주", 78],
  ["masters-half-pace-3k-x3", "rp", "하프 페이스 3km × 3", 67],
  ["masters-5k-race", "rp", "5K 레이스", 56],
  // 수준 5
  ["elite-easy-70", "jog", "70분 이지런", 70],
  ["elite-easy-strides-10", "jog", "60분 이지런 + 질주 10회", 72],
  ["elite-easy-16k", "jog", "16km 이지런", 74],
  ["elite-tempo-2x5k", "tp", "5km 지속주 × 2", 74],
  ["elite-cruise-1600-x6", "tp", "크루즈 인터벌 1.6km × 6", 75],
  ["elite-build-60", "bu", "60분 빌드업", 70],
  ["elite-400x12", "iv", "400m 인터벌 × 12", 66],
  ["elite-1k-x10", "iv", "1km 인터벌 × 10", 86],
  ["elite-1600-x6", "iv", "1600m 인터벌 × 6", 82],
  ["elite-hill-2min-x10", "hl", "언덕 인터벌 2분 × 10", 78],
  ["elite-lsd-35k", "ls", "35km LSD", 167],
  ["elite-long-30k-m-finish", "ls", "22km 롱런 + 대회 페이스 10km", 143],
  ["elite-recovery-8k", "rc", "8km 회복런", 42],
  ["elite-shakeout-20", "rc", "20분 쉐이크아웃런", 20],
  ["elite-race-pace-16k", "rp", "16km 대회 페이스주", 95],
  ["elite-m-pace-2x8k", "rp", "8km 대회 페이스주 × 2", 101],
  ["elite-goal-pace-2k-x5", "rp", "대회 페이스 2km × 5", 80],
];

const byId = new Map(RUN_WORKOUTS.map((workout) => [workout.id, workout]));

export const LIBRARY: readonly LibraryRun[] = ROWS.flatMap(([id, tag, name, min]) => {
  const workout = byId.get(id);
  return workout ? [{ id, level: workout.level, tag, name, steps: workout.steps, min }] : [];
});

// ── 이름 짓기 ──
const round1 = (value: number) => Math.round(value * 10) / 10;
/** 1분 반 · 1분 15초처럼 분으로 안 떨어지면 초로. */
const timeText = (min: number) => {
  const sec = Math.round(min * 60);
  return sec % 60 === 0 ? `${sec / 60}분` : sec < 120 ? `${sec}초` : `${Math.floor(sec / 60)}분 ${sec % 60}초`;
};
const kmText = (m: number) => `${round1(m / 1000)}km`;
/** 인터벌 거리: 1km 단위로 떨어지면 km, 아니면 m. */
const trackText = (m: number) => (m % 1000 === 0 ? `${m / 1000}km` : `${m}m`);
const amount = (step: Step, dist: (m: number) => string = kmText) => (step.m != null ? dist(step.m) : timeText(step.min ?? 0));
const times = (step: Step) => ((step.reps ?? 1) > 1 ? ` × ${step.reps}` : "");

/** 대회 거리 이름: 5K · 10K · 하프 · 풀코스, 그 밖은 km. */
function raceName(m: number): string {
  if (Math.abs(m - 21097.5) < 60) return "하프";
  if (Math.abs(m - 42195) < 60) return "풀코스";
  return m === 3000 || m === 5000 || m === 10000 || m === 15000 || m === 20000 ? `${m / 1000}K` : kmText(m);
}

const FRAME = new Set<StepKind>(["warmup", "cooldown", "walk"]);
const RUNNING = new Set<StepKind>(["easy", "long", "recovery", "jog"]);
const PACED = new Set<StepKind>(["race", "marathon"]);
const FAST = new Set<StepKind>(["tempo", "interval", "repeat", "hill", "race", "marathon"]);

/** 구간 → 묶음과 이름. kind = 엔진의 훈련 종류(PlanSession.kind) 또는 블록의 종류. 대회 날은 kind "race" 에 구간 하나. */
export function nameOfSteps(steps: readonly Step[], kind: string): { tag: TagKey; name: string } {
  const body = steps.filter((step) => !FRAME.has(step.kind));
  const only = steps.length === 1 ? steps[0] : null;
  if (kind === "race" && only?.m != null) return { tag: "rp", name: `${raceName(only.m)} 대회` };

  // 걷기만
  if (!body.length) {
    const min = Math.round(steps.reduce((sum, step) => sum + (step.min ?? 0) * (step.reps ?? 1) + (step.rest?.min ?? 0) * Math.max(0, (step.reps ?? 1) - 1), 0));
    return kind === "recovery" ? { tag: "rc", name: `${min}분 회복 걷기` } : { tag: "wk", name: `${min}분 걷기` };
  }

  // 점점 빠르게
  if (body.some((step) => step.build)) {
    const min = Math.round(steps.reduce((sum, step) => sum + (step.min ?? 0) * (step.reps ?? 1), 0));
    return { tag: "bu", name: `${min}분 빌드업` };
  }

  // 달리기 + 걷기
  const walked = body.find((step) => step.rest?.kind === "walk" && (step.reps ?? 1) > 1 && (RUNNING.has(step.kind) || PACED.has(step.kind)));
  if (walked) {
    const tag: TagKey = PACED.has(walked.kind) ? "rp" : walked.kind === "recovery" || kind === "recovery" ? "rc" : walked.kind === "long" || kind === "long" || kind === "lsd" || kind === "walkrunLong" ? "ls" : "wr";
    return { tag, name: `${amount(walked)} 달리기 + ${amount({ ...walked.rest!, reps: 1 })} 걷기${times(walked)}` };
  }

  // 롱런(끝을 대회 페이스로 달리는 것까지)
  const long = body.find((step) => step.kind === "long");
  if (long) {
    const finish = body.find((step) => FAST.has(step.kind));
    const tail = finish ? ` + ${finish.kind === "tempo" ? "지속주" : "대회 페이스"} ${amount(finish)}` : "";
    return { tag: "ls", name: `${amount(long)} ${tail ? "롱런" : "LSD"}${tail}` };
  }

  const main = body.find((step) => FAST.has(step.kind));
  if (main) {
    const reps = main.reps ?? 1;
    switch (main.kind) {
      case "tempo":
        // 1~2km 를 짧게 쉬며 되풀이 = 크루즈 인터벌, 그보다 길면 지속주.
        if (main.m != null && main.m <= 2000 && reps > 1) return { tag: "tp", name: `크루즈 인터벌 ${kmText(main.m)}${times(main)}` };
        return { tag: "tp", name: `${amount(main)} 지속주${times(main)}` };
      case "hill":
        return { tag: "hl", name: `언덕 인터벌 ${amount(main)}${times(main)}` };
      case "race":
      case "marathon":
        if (main.effort === 3 && reps === 1 && main.m != null) return { tag: "rp", name: `${raceName(main.m)} TT` };
        if (reps === 1 && main.m != null) return { tag: "rp", name: `${kmText(main.m)} 대회 페이스주` };
        return { tag: "rp", name: `대회 페이스 ${amount(main)}${times(main)}` };
      default:
        return { tag: "iv", name: `${amount(main, trackText)} 인터벌${times(main)}` };
    }
  }

  const base = body.find((step) => RUNNING.has(step.kind));
  const stride = body.find((step) => step.kind === "stride");
  if (!base) return { tag: "iv", name: `질주 ${stride?.reps ?? 1}회` };
  if (kind === "recovery" || base.kind === "recovery") return { tag: "rc", name: `${amount(base)} 회복런` };
  return { tag: "jog", name: `${amount(base)} 이지런${stride ? ` + 질주 ${stride.reps ?? 1}회` : ""}` };
}
