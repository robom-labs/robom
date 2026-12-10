// 훈련 v2 › 달리기 훈련 한 벌(수준 6 × 종류 6, 칸마다 2개 이상). 구간 배열(steps[])만 담고 설명 글은 두지 않는다(v2 규칙).
// 구성: 워밍업 · 본훈련 · 쿨다운. 반복은 reps + rest(사이), 점점 빠르게는 build.
// 강도: 1 가볍게 · 2 보통(템포 · 마라톤 · 목표 페이스 · 스트라이드) · 3 세게(인터벌 · 반복 · 언덕 · 기록 측정). 입문은 2까지.
// 근거: 널리 알려진 공개 훈련법만(대니얼스 E·M·T·I·R, 갤러웨이 걷뛰기, 야소 800 등). 페이스는 lib/plan-engine/paces.ts 가 정한다.
import type { LevelIndex } from "../../lib/plan-engine/levels";
import type { RestStep, Step, WorkoutKind } from "../../lib/plan-engine/steps";

export type RunWorkout = {
  id: string;
  name: string;
  kind: WorkoutKind;
  level: LevelIndex;
  place: "track" | "road" | "hill" | "any";
  steps: Step[];
};

const WU = (min: number): Step => ({ kind: "warmup", min, effort: 1 });
const CD = (min: number): Step => ({ kind: "cooldown", min, effort: 1 });
const WALK = (min: number): Step => ({ kind: "walk", min, effort: 1 });
const jog = (min: number): RestStep => ({ kind: "jog", min, effort: 1 });
const walk = (min: number): RestStep => ({ kind: "walk", min, effort: 1 });
const STRIDES = (reps: number): Step => ({ kind: "stride", min: 1 / 3, effort: 2, reps, rest: walk(1) });

export const RUN_WORKOUTS: readonly RunWorkout[] = [
  // ── 0 입문 (강도 2까지 · 20~40분) ──
  { id: "intro-run-walk-1-2", name: "1분 뛰고 2분 걷기", kind: "easy", level: 0, place: "any", steps: [WALK(5), { kind: "easy", min: 1, effort: 1, reps: 8, rest: walk(2) }, WALK(5)] },
  { id: "intro-run-walk-2-2", name: "걷뛰기 2:2 × 6", kind: "easy", level: 0, place: "any", steps: [WALK(5), { kind: "easy", min: 2, effort: 1, reps: 6, rest: walk(2) }, WALK(5)] },
  { id: "intro-run-walk-3-1", name: "걷뛰기 3:1 × 6", kind: "easy", level: 0, place: "any", steps: [WALK(5), { kind: "easy", min: 3, effort: 1, reps: 6, rest: walk(1) }, WALK(5)] },
  { id: "intro-steady-2min", name: "2분 꾸준히 × 5", kind: "tempo", level: 0, place: "road", steps: [WALK(5), { kind: "easy", min: 3, effort: 1 }, { kind: "tempo", min: 2, effort: 2, reps: 5, rest: walk(2) }, WALK(5)] },
  { id: "intro-steady-3min", name: "3분 꾸준히 × 4", kind: "tempo", level: 0, place: "road", steps: [WALK(5), { kind: "easy", min: 3, effort: 1 }, { kind: "tempo", min: 3, effort: 2, reps: 4, rest: walk(2) }, WALK(5)] },
  { id: "intro-quick-30s", name: "30초 빠르게 × 8", kind: "interval", level: 0, place: "any", steps: [WALK(5), { kind: "easy", min: 3, effort: 1 }, { kind: "interval", min: 0.5, effort: 2, reps: 8, rest: walk(1.5) }, WALK(5)] },
  { id: "intro-quick-1min", name: "1분 빠르게 × 6", kind: "interval", level: 0, place: "any", steps: [WALK(5), { kind: "easy", min: 3, effort: 1 }, { kind: "interval", min: 1, effort: 2, reps: 6, rest: walk(2) }, WALK(5)] },
  { id: "intro-long-run-walk-2-1", name: "걷뛰기 롱 2:1 × 10", kind: "lsd", level: 0, place: "road", steps: [WALK(5), { kind: "long", min: 2, effort: 1, reps: 10, rest: walk(1) }, WALK(5)] },
  { id: "intro-long-run-walk-3-1", name: "걷뛰기 롱 3:1 × 8", kind: "lsd", level: 0, place: "road", steps: [WALK(3), { kind: "long", min: 3, effort: 1, reps: 8, rest: walk(1) }, WALK(3)] },
  { id: "intro-recovery-walk", name: "회복 걷기 25분", kind: "recovery", level: 0, place: "any", steps: [WALK(25)] },
  { id: "intro-recovery-run-walk", name: "회복 걷뛰기 1:3 × 6", kind: "recovery", level: 0, place: "any", steps: [WALK(3), { kind: "recovery", min: 1, effort: 1, reps: 6, rest: walk(3) }, WALK(3)] },
  { id: "intro-race-3k", name: "3K 끝까지", kind: "race", level: 0, place: "road", steps: [WALK(5), { kind: "race", m: 3000, effort: 2 }, WALK(5)] },
  { id: "intro-race-run-walk-4-1", name: "대회 걷뛰기 4:1 × 6", kind: "race", level: 0, place: "road", steps: [WALK(3), { kind: "race", min: 4, effort: 2, reps: 6, rest: walk(1) }, WALK(3)] },

  // ── 1 초급 ──
  { id: "novice-easy-30", name: "이지 30분", kind: "easy", level: 1, place: "any", steps: [{ kind: "easy", min: 30, effort: 1 }] },
  { id: "novice-easy-strides-4", name: "이지 25분 + 스트라이드 4", kind: "easy", level: 1, place: "any", steps: [{ kind: "easy", min: 25, effort: 1 }, STRIDES(4)] },
  { id: "novice-tempo-10", name: "템포 10분", kind: "tempo", level: 1, place: "road", steps: [WU(10), { kind: "tempo", min: 10, effort: 2 }, CD(10)] },
  { id: "novice-tempo-5x3", name: "템포 5분 × 3", kind: "tempo", level: 1, place: "road", steps: [WU(10), { kind: "tempo", min: 5, effort: 2, reps: 3, rest: jog(2) }, CD(10)] },
  { id: "novice-build-30", name: "빌드업 30분", kind: "tempo", level: 1, place: "road", steps: [WU(5), { kind: "easy", min: 10, effort: 1 }, { kind: "marathon", min: 10, effort: 2, build: true }, CD(5)] },
  { id: "novice-400x6", name: "400m × 6", kind: "interval", level: 1, place: "track", steps: [WU(10), { kind: "interval", m: 400, effort: 3, reps: 6, rest: jog(2) }, CD(10)] },
  { id: "novice-1min-x8", name: "1분 × 8", kind: "interval", level: 1, place: "any", steps: [WU(10), { kind: "interval", min: 1, effort: 3, reps: 8, rest: jog(1.5) }, CD(10)] },
  { id: "novice-hill-30s-x6", name: "언덕 30초 × 6", kind: "interval", level: 1, place: "hill", steps: [WU(10), { kind: "hill", min: 0.5, effort: 3, reps: 6, rest: jog(1.5) }, CD(10)] },
  { id: "novice-lsd-60", name: "LSD 60분", kind: "lsd", level: 1, place: "road", steps: [{ kind: "long", min: 60, effort: 1 }] },
  { id: "novice-long-75", name: "롱런 75분", kind: "lsd", level: 1, place: "road", steps: [{ kind: "long", min: 75, effort: 1 }] },
  { id: "novice-recovery-25", name: "회복 25분", kind: "recovery", level: 1, place: "any", steps: [{ kind: "recovery", min: 25, effort: 1 }] },
  { id: "novice-recovery-run-walk", name: "회복 걷뛰기 5:1 × 5", kind: "recovery", level: 1, place: "any", steps: [{ kind: "recovery", min: 5, effort: 1, reps: 5, rest: walk(1) }] },
  { id: "novice-5k-time-trial", name: "5K 기록 측정", kind: "race", level: 1, place: "track", steps: [WU(10), { kind: "race", m: 5000, effort: 3 }, CD(10)] },
  { id: "novice-goal-pace-1k-x3", name: "목표 페이스 1km × 3", kind: "race", level: 1, place: "track", steps: [WU(10), { kind: "race", m: 1000, effort: 2, reps: 3, rest: jog(2) }, CD(10)] },

  // ── 2 중급 ──
  { id: "mid-easy-45", name: "이지 45분", kind: "easy", level: 2, place: "any", steps: [{ kind: "easy", min: 45, effort: 1 }] },
  { id: "mid-easy-strides-6", name: "이지 40분 + 스트라이드 6", kind: "easy", level: 2, place: "any", steps: [{ kind: "easy", min: 40, effort: 1 }, STRIDES(6)] },
  { id: "mid-tempo-20", name: "템포 20분", kind: "tempo", level: 2, place: "road", steps: [WU(15), { kind: "tempo", min: 20, effort: 2 }, CD(10)] },
  { id: "mid-cruise-1k-x4", name: "크루즈 1km × 4", kind: "tempo", level: 2, place: "track", steps: [WU(15), { kind: "tempo", m: 1000, effort: 2, reps: 4, rest: jog(1) }, CD(10)] },
  { id: "mid-progression-45", name: "프로그레션 45분", kind: "tempo", level: 2, place: "road", steps: [{ kind: "easy", min: 30, effort: 1 }, { kind: "marathon", min: 10, effort: 2, build: true }, { kind: "tempo", min: 5, effort: 2 }] },
  { id: "mid-800x5", name: "800m × 5", kind: "interval", level: 2, place: "track", steps: [WU(15), { kind: "interval", m: 800, effort: 3, reps: 5, rest: jog(2) }, CD(10)] },
  { id: "mid-1k-x5", name: "1km × 5", kind: "interval", level: 2, place: "track", steps: [WU(15), { kind: "interval", m: 1000, effort: 3, reps: 5, rest: jog(2.5) }, CD(10)] },
  { id: "mid-hill-1min-x8", name: "언덕 1분 × 8", kind: "interval", level: 2, place: "hill", steps: [WU(15), { kind: "hill", min: 1, effort: 3, reps: 8, rest: jog(2) }, CD(10)] },
  { id: "mid-lsd-90", name: "LSD 90분", kind: "lsd", level: 2, place: "road", steps: [{ kind: "long", min: 90, effort: 1 }] },
  { id: "mid-long-75-m15", name: "롱런 75분 + M 15분", kind: "lsd", level: 2, place: "road", steps: [{ kind: "long", min: 75, effort: 1 }, { kind: "marathon", min: 15, effort: 2 }] },
  { id: "mid-recovery-30", name: "회복 30분", kind: "recovery", level: 2, place: "any", steps: [{ kind: "recovery", min: 30, effort: 1 }] },
  { id: "mid-recovery-35", name: "회복 35분", kind: "recovery", level: 2, place: "any", steps: [{ kind: "recovery", min: 35, effort: 1 }] },
  { id: "mid-goal-pace-2k-x3", name: "목표 페이스 2km × 3", kind: "race", level: 2, place: "road", steps: [WU(15), { kind: "race", m: 2000, effort: 2, reps: 3, rest: jog(3) }, CD(10)] },
  { id: "mid-3k-time-trial", name: "3K 기록 측정", kind: "race", level: 2, place: "track", steps: [WU(15), { kind: "race", m: 3000, effort: 3 }, CD(10)] },
  { id: "mid-m-pace-6k", name: "M 페이스 6km", kind: "race", level: 2, place: "road", steps: [WU(15), { kind: "marathon", m: 6000, effort: 2 }, CD(10)] },

  // ── 3 고급 ──
  { id: "adv-easy-55", name: "이지 55분", kind: "easy", level: 3, place: "any", steps: [{ kind: "easy", min: 55, effort: 1 }] },
  { id: "adv-easy-strides-8", name: "이지 45분 + 스트라이드 8", kind: "easy", level: 3, place: "any", steps: [{ kind: "easy", min: 45, effort: 1 }, STRIDES(8)] },
  { id: "adv-tempo-25", name: "템포 25분", kind: "tempo", level: 3, place: "road", steps: [WU(15), { kind: "tempo", min: 25, effort: 2 }, CD(10)] },
  { id: "adv-cruise-1600-x4", name: "크루즈 1.6km × 4", kind: "tempo", level: 3, place: "track", steps: [WU(15), { kind: "tempo", m: 1600, effort: 2, reps: 4, rest: jog(1) }, CD(10)] },
  { id: "adv-threshold-3k-x3", name: "역치 3km × 3", kind: "tempo", level: 3, place: "road", steps: [WU(15), { kind: "tempo", m: 3000, effort: 2, reps: 3, rest: jog(2) }, CD(10)] },
  { id: "adv-1k-x6", name: "1km × 6", kind: "interval", level: 3, place: "track", steps: [WU(15), { kind: "interval", m: 1000, effort: 3, reps: 6, rest: jog(2.5) }, CD(10)] },
  { id: "adv-1200-x5", name: "1200m × 5", kind: "interval", level: 3, place: "track", steps: [WU(15), { kind: "interval", m: 1200, effort: 3, reps: 5, rest: jog(3) }, CD(10)] },
  { id: "adv-yasso-800-x8", name: "야소 800 × 8", kind: "interval", level: 3, place: "track", steps: [WU(15), { kind: "interval", m: 800, effort: 3, reps: 8, rest: jog(3) }, CD(10)] },
  { id: "adv-hill-90s-x8", name: "언덕 90초 × 8", kind: "interval", level: 3, place: "hill", steps: [WU(15), { kind: "hill", min: 1.5, effort: 3, reps: 8, rest: jog(2.5) }, CD(10)] },
  { id: "adv-lsd-120", name: "LSD 120분", kind: "lsd", level: 3, place: "road", steps: [{ kind: "long", min: 120, effort: 1 }] },
  { id: "adv-long-90-m20", name: "롱런 90분 + M 20분", kind: "lsd", level: 3, place: "road", steps: [{ kind: "long", min: 90, effort: 1 }, { kind: "marathon", min: 20, effort: 2 }] },
  { id: "adv-recovery-40", name: "회복 40분", kind: "recovery", level: 3, place: "any", steps: [{ kind: "recovery", min: 40, effort: 1 }] },
  { id: "adv-recovery-6k", name: "회복 6km", kind: "recovery", level: 3, place: "any", steps: [{ kind: "recovery", m: 6000, effort: 1 }] },
  { id: "adv-10k-time-trial", name: "10K 기록 측정", kind: "race", level: 3, place: "road", steps: [WU(15), { kind: "race", m: 10000, effort: 3 }, CD(10)] },
  { id: "adv-m-pace-10k", name: "M 페이스 10km", kind: "race", level: 3, place: "road", steps: [WU(15), { kind: "marathon", m: 10000, effort: 2 }, CD(10)] },

  // ── 4 마스터즈 ──
  { id: "masters-easy-60", name: "이지 60분", kind: "easy", level: 4, place: "any", steps: [{ kind: "easy", min: 60, effort: 1 }] },
  { id: "masters-easy-strides-8", name: "이지 50분 + 스트라이드 8", kind: "easy", level: 4, place: "any", steps: [{ kind: "easy", min: 50, effort: 1 }, STRIDES(8)] },
  { id: "masters-easy-12k", name: "이지 12km", kind: "easy", level: 4, place: "any", steps: [{ kind: "easy", m: 12000, effort: 1 }] },
  { id: "masters-tempo-2x15", name: "템포 15분 × 2", kind: "tempo", level: 4, place: "road", steps: [WU(15), { kind: "tempo", min: 15, effort: 2, reps: 2, rest: jog(3) }, CD(10)] },
  { id: "masters-cruise-2k-x4", name: "크루즈 2km × 4", kind: "tempo", level: 4, place: "track", steps: [WU(15), { kind: "tempo", m: 2000, effort: 2, reps: 4, rest: jog(1.5) }, CD(10)] },
  { id: "masters-threshold-4k-x3", name: "역치 4km × 3", kind: "tempo", level: 4, place: "road", steps: [WU(15), { kind: "tempo", m: 4000, effort: 2, reps: 3, rest: jog(2) }, CD(10)] },
  { id: "masters-1k-x8", name: "1km × 8", kind: "interval", level: 4, place: "track", steps: [WU(20), { kind: "interval", m: 1000, effort: 3, reps: 8, rest: jog(2.5) }, CD(10)] },
  { id: "masters-1600-x5", name: "1600m × 5", kind: "interval", level: 4, place: "track", steps: [WU(20), { kind: "interval", m: 1600, effort: 3, reps: 5, rest: jog(3) }, CD(10)] },
  { id: "masters-hill-2min-x8", name: "언덕 2분 × 8", kind: "interval", level: 4, place: "hill", steps: [WU(20), { kind: "hill", min: 2, effort: 3, reps: 8, rest: jog(3) }, CD(10)] },
  { id: "masters-lsd-140", name: "LSD 140분", kind: "lsd", level: 4, place: "road", steps: [{ kind: "long", min: 140, effort: 1 }] },
  { id: "masters-long-100-m30", name: "롱런 100분 + M 30분", kind: "lsd", level: 4, place: "road", steps: [{ kind: "long", min: 100, effort: 1 }, { kind: "marathon", min: 30, effort: 2 }] },
  { id: "masters-recovery-45", name: "회복 45분", kind: "recovery", level: 4, place: "any", steps: [{ kind: "recovery", min: 45, effort: 1 }] },
  { id: "masters-recovery-7k", name: "회복 7km", kind: "recovery", level: 4, place: "any", steps: [{ kind: "recovery", m: 7000, effort: 1 }] },
  { id: "masters-m-pace-12k", name: "M 페이스 12km", kind: "race", level: 4, place: "road", steps: [WU(15), { kind: "marathon", m: 12000, effort: 2 }, CD(10)] },
  { id: "masters-half-pace-3k-x3", name: "하프 페이스 3km × 3", kind: "race", level: 4, place: "road", steps: [WU(15), { kind: "race", m: 3000, effort: 2, reps: 3, rest: jog(2) }, CD(10)] },
  { id: "masters-5k-race", name: "5K 레이스", kind: "race", level: 4, place: "road", steps: [WU(20), { kind: "race", m: 5000, effort: 3 }, CD(15)] },

  // ── 5 선수급 ──
  { id: "elite-easy-70", name: "이지 70분", kind: "easy", level: 5, place: "any", steps: [{ kind: "easy", min: 70, effort: 1 }] },
  { id: "elite-easy-strides-10", name: "이지 60분 + 스트라이드 10", kind: "easy", level: 5, place: "any", steps: [{ kind: "easy", min: 60, effort: 1 }, STRIDES(10)] },
  { id: "elite-easy-16k", name: "이지 16km", kind: "easy", level: 5, place: "any", steps: [{ kind: "easy", m: 16000, effort: 1 }] },
  { id: "elite-tempo-2x5k", name: "템포 5km × 2", kind: "tempo", level: 5, place: "road", steps: [WU(20), { kind: "tempo", m: 5000, effort: 2, reps: 2, rest: jog(3) }, CD(15)] },
  { id: "elite-cruise-1600-x6", name: "크루즈 1.6km × 6", kind: "tempo", level: 5, place: "track", steps: [WU(20), { kind: "tempo", m: 1600, effort: 2, reps: 6, rest: jog(1) }, CD(15)] },
  { id: "elite-build-60", name: "빌드업 60분", kind: "tempo", level: 5, place: "road", steps: [{ kind: "easy", min: 30, effort: 1 }, { kind: "marathon", min: 20, effort: 2, build: true }, { kind: "tempo", min: 10, effort: 2 }, CD(10)] },
  { id: "elite-400x12", name: "400m × 12", kind: "interval", level: 5, place: "track", steps: [WU(20), { kind: "repeat", m: 400, effort: 3, reps: 12, rest: jog(1.5) }, CD(15)] },
  { id: "elite-1k-x10", name: "1km × 10", kind: "interval", level: 5, place: "track", steps: [WU(20), { kind: "interval", m: 1000, effort: 3, reps: 10, rest: jog(2) }, CD(15)] },
  { id: "elite-1600-x6", name: "1600m × 6", kind: "interval", level: 5, place: "track", steps: [WU(20), { kind: "interval", m: 1600, effort: 3, reps: 6, rest: jog(3) }, CD(15)] },
  { id: "elite-hill-2min-x10", name: "언덕 2분 × 10", kind: "interval", level: 5, place: "hill", steps: [WU(20), { kind: "hill", min: 2, effort: 3, reps: 10, rest: jog(2.5) }, CD(15)] },
  { id: "elite-lsd-35k", name: "LSD 35km", kind: "lsd", level: 5, place: "road", steps: [{ kind: "long", m: 35000, effort: 1 }] },
  { id: "elite-long-30k-m-finish", name: "롱런 22km + M 10km", kind: "lsd", level: 5, place: "road", steps: [{ kind: "long", m: 22000, effort: 1 }, { kind: "marathon", m: 10000, effort: 2 }] },
  { id: "elite-recovery-8k", name: "회복 8km", kind: "recovery", level: 5, place: "any", steps: [{ kind: "recovery", m: 8000, effort: 1 }] },
  { id: "elite-shakeout-20", name: "쉐이크아웃 20분", kind: "recovery", level: 5, place: "any", steps: [{ kind: "recovery", min: 20, effort: 1 }] },
  { id: "elite-race-pace-16k", name: "레이스 페이스 16km", kind: "race", level: 5, place: "road", steps: [WU(20), { kind: "race", m: 16000, effort: 2 }, CD(15)] },
  { id: "elite-m-pace-2x8k", name: "M 페이스 8km × 2", kind: "race", level: 5, place: "road", steps: [WU(20), { kind: "marathon", m: 8000, effort: 2, reps: 2, rest: jog(5) }, CD(15)] },
  { id: "elite-goal-pace-2k-x5", name: "목표 페이스 2km × 5", kind: "race", level: 5, place: "track", steps: [WU(20), { kind: "race", m: 2000, effort: 2, reps: 5, rest: jog(2) }, CD(15)] },
];

export const runWorkoutsOf = (level: LevelIndex, kind: WorkoutKind) => RUN_WORKOUTS.filter((workout) => workout.level === level && workout.kind === kind);
export const runWorkoutById = (id: string) => RUN_WORKOUTS.find((workout) => workout.id === id) ?? null;
