// 훈련 구간 배열(steps[]) — 훈련 자료 · 플랜 엔진 · 트랙 그림(TrackArt) · 앱 타이머가 같은 배열을 읽는다(MASTER_PLAN_V2 ⑯-4).
// 한 구간 = 종류 · 분 또는 m · 강도 1~3 · 반복. 반복(reps)은 사이 구간(rest)과 함께 "본 구간 + 사이"를 reps 번 되풀이한다.
// 마지막 반복 뒤에는 사이 구간을 두지 않는다(400m × 8 = 빠르게 8칸 + 사이 7칸).

/** 구간 종류. 페이스는 paces.ts 의 stepPace 가 이 종류로 정한다. */
export type StepKind =
  | "warmup" // 워밍업(편하게)
  | "cooldown" // 쿨다운(편하게)
  | "easy" // 이지(편하게)
  | "long" // 길게 편하게(LSD · 롱런)
  | "recovery" // 회복(아주 편하게)
  | "jog" // 반복 사이 천천히
  | "walk" // 걷기
  | "marathon" // 마라톤 페이스
  | "tempo" // 템포(역치)
  | "interval" // 인터벌(VO2max)
  | "repeat" // 반복(빠르게 짧게)
  | "stride" // 스트라이드(20초 안팎 빠르게)
  | "hill" // 오르막
  | "race"; // 목표(대회) 페이스

export const STEP_KINDS: readonly StepKind[] = ["warmup", "cooldown", "easy", "long", "recovery", "jog", "walk", "marathon", "tempo", "interval", "repeat", "stride", "hill", "race"];

/** 이름표(전문 용어 그대로, ⑮ "워밍업 · 본훈련 · 쿨다운"). */
export const STEP_NAME: Record<StepKind, string> = {
  warmup: "워밍업",
  cooldown: "쿨다운",
  easy: "이지런",
  long: "LSD",
  recovery: "회복",
  jog: "조깅",
  walk: "걷기",
  marathon: "마라톤 페이스",
  tempo: "지속주",
  interval: "인터벌",
  repeat: "반복",
  stride: "스트라이드",
  hill: "언덕",
  race: "목표 페이스",
};

/** 강도: 1 가볍게 · 2 보통 · 3 세게. 트랙 그림의 굵기(1줄 · 2줄 · 3줄)와 같다. */
export type Effort = 1 | 2 | 3;

/** 사이 구간(반복 사이). 반복 안에 또 반복을 두지 않는다. */
export type RestStep = { kind: StepKind; min?: number; m?: number; effort: Effort };

/** 구간 하나. min(분, 소수 가능: 20초 = 1/3) 과 m(미터) 중 하나만 적는다. */
export type Step = {
  kind: StepKind;
  min?: number;
  m?: number;
  effort: Effort;
  /** 되풀이 횟수(없으면 1). */
  reps?: number;
  /** 반복 사이 구간. */
  rest?: RestStep;
  /** 빌드업: 한 구간 안에서 점점 세게(트랙 그림이 점점 굵고 짙게). */
  build?: boolean;
};

/** 훈련 종류 6가지(⑯-2). 훈련 색 한 벌(--t-*)과 짝. */
export type WorkoutKind = "easy" | "tempo" | "interval" | "lsd" | "recovery" | "race";
export const WORKOUT_KINDS: readonly WorkoutKind[] = ["easy", "tempo", "interval", "lsd", "recovery", "race"];
export const WORKOUT_KIND_NAME: Record<WorkoutKind, string> = { easy: "이지런", tempo: "지속주", interval: "인터벌", lsd: "LSD", recovery: "회복", race: "대회 연습" };

/** 펼친 구간(반복을 풀어 한 줄로). 트랙 그림 · 타이머가 이것을 읽는다. */
export type FlatStep = {
  kind: StepKind;
  effort: Effort;
  /** 초. m 로 적힌 구간은 페이스로 바꾼 값. */
  sec: number;
  /** 미터(m 로 적힌 구간만, 또는 페이스로 바꾼 값). */
  m: number;
  /** 원래 steps[] 의 몇 번째(0부터). 구간 번호 = group + 1. */
  group: number;
  /** 반복 안에서 몇 번째(1부터) · 모두 몇 번. 사이 구간은 rest = true. */
  rep: number;
  reps: number;
  rest: boolean;
  build: boolean;
};

/** 구간 종류 → 초/km. paces.ts 의 stepPace 를 넘겨받는다(여기서 페이스를 계산하지 않는다). */
export type PaceOf = (kind: StepKind) => number;

const one = (step: { kind: StepKind; min?: number; m?: number; effort: Effort }, paceOf: PaceOf) => {
  const pace = paceOf(step.kind);
  if (step.m != null) return { sec: (step.m / 1000) * pace, m: step.m };
  const sec = (step.min ?? 0) * 60;
  return { sec, m: (sec / pace) * 1000 };
};

/** steps[] → 펼친 구간 배열. */
export function flatten(steps: readonly Step[], paceOf: PaceOf): FlatStep[] {
  const out: FlatStep[] = [];
  steps.forEach((step, group) => {
    const reps = Math.max(1, Math.round(step.reps ?? 1));
    for (let rep = 1; rep <= reps; rep += 1) {
      const main = one(step, paceOf);
      out.push({ kind: step.kind, effort: step.effort, sec: main.sec, m: main.m, group, rep, reps, rest: false, build: !!step.build });
      if (step.rest && rep < reps) {
        const rest = one(step.rest, paceOf);
        out.push({ kind: step.rest.kind, effort: step.rest.effort, sec: rest.sec, m: rest.m, group, rep, reps, rest: true, build: false });
      }
    }
  });
  return out;
}

/** 모두 몇 초 · 몇 m. */
export function totals(steps: readonly Step[], paceOf: PaceOf) {
  const flat = flatten(steps, paceOf);
  return { sec: flat.reduce((sum, item) => sum + item.sec, 0), m: flat.reduce((sum, item) => sum + item.m, 0) };
}

/** 구간 하나가 올바른지(분 또는 m 중 하나, 양수, 강도 1~3, 반복 1~40). 틀리면 이유. */
export function stepProblem(step: Step): string | null {
  const check = (item: { min?: number; m?: number; effort: number }, where: string) => {
    if ((item.min == null) === (item.m == null)) return `${where}: 분 또는 m 하나만`;
    const value = item.min ?? item.m ?? 0;
    if (!(value > 0) || !Number.isFinite(value)) return `${where}: 양수`;
    if (![1, 2, 3].includes(item.effort)) return `${where}: 강도 1~3`;
    return null;
  };
  const main = check(step, step.kind);
  if (main) return main;
  if (step.reps != null && (!Number.isInteger(step.reps) || step.reps < 1 || step.reps > 40)) return `${step.kind}: 반복 1~40`;
  if (step.rest) {
    if ((step.reps ?? 1) < 2) return `${step.kind}: 사이 구간은 반복 2번 이상일 때만`;
    return check(step.rest, `${step.kind} 사이`);
  }
  return null;
}
