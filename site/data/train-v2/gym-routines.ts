// 훈련 v2 › 헬스 루틴 한 벌(수준마다 3개 이상 + 누구나 하는 "러너 기본 루틴" 10 · 20 · 30분). 설명 글은 두지 않는다(v2 규칙).
// 동작 이름은 data/train-gym.ts 의 MOVES 이름, 부위(part)는 그 Muscle 키(gmax · gmed · quads · hams · add · calf · shin · foot · core · lowb · lats · sho)를 그대로 쓴다.
// 양쪽 동작의 reps · sec 는 두 쪽을 합친 값. 동작 시간 ≈ 세트 × (횟수 × 3초 또는 초 + 쉬는 초) — 합이 minutes 와 ±30% 안.
import type { LevelIndex } from "../../lib/plan-engine/levels";
import { DEFAULT_TEMPO_SEC } from "../moves/tempo";

export type GymMove = { name: string; part: string; sets: number; reps?: number; sec?: number; restSec: number };

export type GymRoutine = {
  id: string;
  name: string;
  level: LevelIndex;
  minutes: 10 | 20 | 30 | number;
  place: "home" | "gym" | "band";
  moves: GymMove[];
};

/** 1회 = 3초로 셈(동작 사전 기본 1회 시간과 같은 값 · data/moves/tempo). */
export const SEC_PER_REP = DEFAULT_TEMPO_SEC;

const r = (name: string, part: string, sets: number, reps: number, restSec: number): GymMove => ({ name, part, sets, reps, restSec });
const s = (name: string, part: string, sets: number, sec: number, restSec: number): GymMove => ({ name, part, sets, sec, restSec });

/** 동작 시간 합(초). */
export const routineSeconds = (routine: GymRoutine) =>
  routine.moves.reduce((sum, move) => sum + move.sets * ((move.sec ?? (move.reps ?? 0) * SEC_PER_REP) + move.restSec), 0);

export const GYM_ROUTINES: readonly GymRoutine[] = [
  // ── 러너 기본 루틴(맨몸 · 집 · 누구나) ──
  {
    id: "runner-basic-10", name: "러너 기본 루틴 10분", level: 0, minutes: 10, place: "home",
    moves: [r("스쿼트", "quads", 2, 12, 30), r("브리지", "gmax", 2, 12, 30), r("카프레이즈", "calf", 2, 15, 30), s("플랭크", "core", 2, 40, 30), r("버드독", "lowb", 2, 16, 20)],
  },
  {
    id: "runner-basic-20", name: "러너 기본 루틴 20분", level: 0, minutes: 20, place: "home",
    moves: [r("스쿼트", "quads", 3, 12, 45), r("런지", "quads", 3, 20, 45), r("브리지", "gmax", 3, 12, 30), r("카프레이즈", "calf", 3, 15, 30), s("플랭크", "core", 3, 40, 30), s("사이드 플랭크", "core", 2, 60, 30)],
  },
  {
    id: "runner-basic-30", name: "러너 기본 루틴 30분", level: 0, minutes: 30, place: "home",
    moves: [
      r("스쿼트", "quads", 3, 15, 60), r("런지", "quads", 3, 20, 60), r("한 발 브리지", "gmax", 3, 20, 45), r("옆으로 누워 다리 들기", "gmed", 3, 30, 30),
      r("한 발 카프레이즈", "calf", 3, 24, 45), s("플랭크", "core", 3, 45, 30), s("사이드 플랭크", "core", 2, 60, 30),
    ],
  },

  // ── 0 입문 ──
  {
    id: "intro-band-hip-15", name: "밴드 엉덩이 15분", level: 0, minutes: 15, place: "band",
    moves: [r("클램쉘", "gmed", 2, 30, 30), r("밴드 옆걸음", "gmed", 2, 20, 30), r("브리지", "gmax", 2, 12, 30), r("밴드 로우", "lats", 2, 15, 30), r("데드버그", "core", 2, 16, 30)],
  },
  {
    id: "intro-feet-shin-10", name: "발 · 정강이 10분", level: 0, minutes: 10, place: "home",
    moves: [r("발끝 들기", "shin", 2, 20, 30), r("카프레이즈", "calf", 2, 15, 30), s("한 발 서기", "foot", 2, 60, 20), r("데드버그", "core", 2, 16, 30)],
  },

  // ── 1 초급 ──
  {
    id: "novice-legs-20", name: "하체 기초 20분", level: 1, minutes: 20, place: "home",
    moves: [r("스쿼트", "quads", 3, 15, 45), r("런지", "quads", 3, 20, 45), r("브리지", "gmax", 3, 15, 30), r("카프레이즈", "calf", 3, 20, 30), r("발끝 들기", "shin", 2, 20, 30)],
  },
  {
    id: "novice-band-glute-20", name: "밴드 엉덩이 20분", level: 1, minutes: 20, place: "band",
    moves: [r("클램쉘", "gmed", 3, 30, 30), r("밴드 옆걸음", "gmed", 3, 20, 30), r("브리지", "gmax", 3, 15, 30), r("팔로프 프레스", "core", 3, 20, 30), r("밴드 로우", "lats", 3, 15, 30)],
  },
  {
    id: "novice-core-10", name: "코어 10분", level: 1, minutes: 10, place: "home",
    moves: [s("플랭크", "core", 2, 40, 30), r("데드버그", "core", 2, 16, 30), s("사이드 플랭크", "core", 2, 60, 30), r("버드독", "lowb", 2, 16, 30)],
  },

  // ── 2 중급 ──
  {
    id: "mid-dumbbell-legs-30", name: "덤벨 하체 30분", level: 2, minutes: 30, place: "gym",
    moves: [
      r("스쿼트", "quads", 3, 12, 60), r("루마니안 데드리프트", "hams", 3, 10, 60), r("스텝업", "quads", 3, 20, 60), r("힙 스러스트", "gmax", 3, 10, 60),
      r("무릎 굽혀 카프레이즈", "calf", 3, 15, 45), s("플랭크", "core", 3, 45, 30),
    ],
  },
  {
    id: "mid-single-leg-20", name: "한 발 안정 20분", level: 2, minutes: 20, place: "home",
    moves: [r("한 발 브리지", "gmax", 3, 20, 30), r("한 발 카프레이즈", "calf", 3, 24, 30), s("한 발 서기", "foot", 3, 60, 20), r("런지", "quads", 3, 20, 45), s("사이드 플랭크", "core", 2, 60, 30)],
  },
  {
    id: "mid-band-30", name: "밴드 전신 30분", level: 2, minutes: 30, place: "band",
    moves: [
      r("밴드 옆걸음", "gmed", 3, 20, 30), r("클램쉘", "gmed", 3, 30, 30), r("스쿼트", "quads", 3, 15, 45), r("한 발 브리지", "gmax", 3, 20, 30),
      r("팔로프 프레스", "core", 3, 20, 30), r("밴드 로우", "lats", 3, 15, 30), r("푸시업", "sho", 3, 10, 45), r("데드버그", "core", 2, 16, 30),
    ],
  },

  // ── 3 고급 ──
  {
    id: "adv-strength-30", name: "근력 30분", level: 3, minutes: 30, place: "gym",
    moves: [
      r("불가리안 스플릿 스쿼트", "quads", 3, 16, 75), r("루마니안 데드리프트", "hams", 3, 10, 75), r("힙 스러스트", "gmax", 3, 10, 60),
      r("무릎 굽혀 카프레이즈", "calf", 3, 15, 45), r("푸시업", "sho", 3, 12, 45), s("사이드 플랭크 다리 들기", "gmed", 2, 40, 30),
    ],
  },
  {
    id: "adv-hip-calf-20", name: "엉덩이 · 종아리 20분", level: 3, minutes: 20, place: "home",
    moves: [r("한 발 브리지", "gmax", 3, 20, 30), r("사이드 플랭크 다리 들기", "gmed", 3, 20, 30), r("한 발 카프레이즈", "calf", 3, 30, 30), r("런지", "quads", 3, 20, 45), r("발끝 들기", "shin", 2, 20, 20)],
  },
  {
    id: "adv-core-15", name: "코어 15분", level: 3, minutes: 15, place: "home",
    moves: [s("플랭크", "core", 3, 60, 30), s("사이드 플랭크", "core", 3, 60, 30), r("데드버그", "core", 3, 20, 30), r("버드독", "lowb", 2, 20, 30)],
  },

  // ── 4 마스터즈 ──
  {
    id: "masters-strength-40", name: "근력 40분", level: 4, minutes: 40, place: "gym",
    moves: [
      r("스쿼트", "quads", 4, 10, 90), r("루마니안 데드리프트", "hams", 4, 10, 75), r("불가리안 스플릿 스쿼트", "quads", 3, 16, 75), r("힙 스러스트", "gmax", 3, 12, 60),
      r("무릎 굽혀 카프레이즈", "calf", 3, 15, 45), s("코펜하겐 플랭크", "add", 2, 40, 45), r("팔로프 프레스", "core", 3, 20, 30),
    ],
  },
  {
    id: "masters-prehab-20", name: "부상 예방 20분", level: 4, minutes: 20, place: "band",
    moves: [r("클램쉘", "gmed", 3, 30, 30), r("밴드 옆걸음", "gmed", 3, 20, 30), r("한 발 카프레이즈", "calf", 3, 24, 30), r("발끝 들기", "shin", 3, 20, 20), s("한 발 서기", "foot", 2, 60, 20), r("팔로프 프레스", "core", 2, 20, 30)],
  },
  {
    id: "masters-core-10", name: "코어 빠르게 10분", level: 4, minutes: 10, place: "home",
    moves: [s("플랭크", "core", 2, 60, 20), s("사이드 플랭크", "core", 2, 60, 20), r("데드버그", "core", 2, 20, 20), r("버드독", "lowb", 2, 20, 20)],
  },

  // ── 5 선수급 ──
  {
    id: "elite-strength-45", name: "근력 45분", level: 5, minutes: 45, place: "gym",
    moves: [
      r("스쿼트", "quads", 4, 8, 120), r("루마니안 데드리프트", "hams", 4, 8, 90), r("불가리안 스플릿 스쿼트", "quads", 3, 16, 90), r("힙 스러스트", "gmax", 4, 10, 75),
      r("노르딕 컬", "hams", 3, 5, 90), r("무릎 굽혀 카프레이즈", "calf", 3, 15, 45), s("코펜하겐 플랭크", "add", 3, 40, 45),
    ],
  },
  {
    id: "elite-power-30", name: "파워 30분", level: 5, minutes: 30, place: "gym",
    moves: [
      r("스텝업", "quads", 4, 16, 75), r("한 발 카프레이즈", "calf", 4, 24, 45), r("노르딕 컬", "hams", 3, 5, 90), r("한 발 브리지", "gmax", 3, 20, 45),
      s("덤벨 팔치기", "sho", 3, 30, 30), r("팔로프 프레스", "core", 3, 20, 30),
    ],
  },
  {
    id: "elite-support-20", name: "보강 20분", level: 5, minutes: 20, place: "home",
    moves: [r("한 발 브리지", "gmax", 3, 24, 30), r("사이드 플랭크 다리 들기", "gmed", 3, 24, 30), s("코펜하겐 플랭크", "add", 3, 40, 30), r("한 발 카프레이즈", "calf", 3, 30, 30), s("플랭크", "core", 2, 60, 20)],
  },
];

export const gymRoutinesOf = (level: LevelIndex) => GYM_ROUTINES.filter((routine) => routine.level === level);
export const gymRoutineById = (id: string) => GYM_ROUTINES.find((routine) => routine.id === id) ?? null;
