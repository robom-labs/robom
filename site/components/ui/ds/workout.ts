// 훈련 종류 7개: 이름 · 아이콘 · 색 토큰 · 띠 높이. 색을 못 봐도 아이콘과 띠 두께로 구분된다(OVERHAUL_PLAN ④-1).
// 이 파일은 다른 모듈을 부르지 않는다(시험에서 node 로 바로 읽는다).

export type WorkoutKind = "easy" | "tempo" | "interval" | "lsd" | "rest" | "strength" | "race";

export type WorkoutMeta = {
  kind: WorkoutKind;
  /** 화면에 보이는 이름 */
  label: string;
  /** 띠 높이(px) — 힘든 훈련일수록 두껍다 */
  band: number;
};

export const WORKOUTS: Record<WorkoutKind, WorkoutMeta> = {
  rest: { kind: "rest", label: "회복·휴식", band: 2 },
  easy: { kind: "easy", label: "이지런", band: 4 },
  lsd: { kind: "lsd", label: "LSD", band: 6 },
  strength: { kind: "strength", label: "근력", band: 6 },
  tempo: { kind: "tempo", label: "템포런", band: 8 },
  interval: { kind: "interval", label: "인터벌", band: 10 },
  race: { kind: "race", label: "대회", band: 12 },
};

/** 쉬운 것 → 힘든 것 순서(견본·범례). */
export const WORKOUT_ORDER: readonly WorkoutKind[] = ["rest", "easy", "lsd", "strength", "tempo", "interval", "race"];

export const isWorkoutKind = (value: unknown): value is WorkoutKind => typeof value === "string" && value in WORKOUTS;
