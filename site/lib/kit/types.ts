// 근력 · 준비 · 마무리 계산 한 벌(REVISION §64 · 21-P1)의 자료형. 사이트와 앱이 같은 파일을 써요.
// 꼬리표 이름 · 값은 자료 방 moves.json 판 2(21-D1 · data/moves/index.ts 의 MoveEntry)와 같아요: stance · gear · need · aid · space · jump · part · pattern · stars.
// 이 폴더는 data/ 를 불러오지 않아요 — 동작 목록은 부르는 쪽이 넘겨요(앱이 이 폴더를 그대로 복사).

/** 자리: 서서(발만 땅에 닿음) · 바닥(손 · 무릎 · 엉덩이 · 등이 닿음). */
export type KitStance = "stand" | "floor";
/** 도구: 묻는 것은 맨몸 · 밴드뿐. 덤벨 · 폼롤러(공 포함)는 사전 거르기에만. */
export type KitGear = "none" | "band" | "dumbbell" | "foam";
/** 꼭 필요한 것: 값이 있으면 자동 루틴에 안 들어가요. */
export type KitNeed = "step" | "chair" | "frame" | "anchor";
/** 곳: 제자리 · 길(20m~) · 둘 다. */
export type KitSpace = "spot" | "lane" | "both";
/** 부위 5곳(moves.json 판 2 값): 다리 · 엉덩이(hip) · 코어 · 상체 · 종아리 · 발(foot). 준비 · 마무리의 걷기 · 조깅 · 숨 고르기는 온몸(whole). */
export type KitPart = "leg" | "hip" | "core" | "upper" | "foot";
export const KIT_PARTS: readonly KitPart[] = ["leg", "hip", "core", "upper", "foot"];
/** 움직임 꼴(돌려 뽑기에 씀): §64-A 의 15가지 + 모으기(adduct · 12/12 탑 결정 — 누워 안쪽 다리 들기처럼 안쪽으로 모으는 다리 동작). */
export type KitPattern =
  | "squat" // 앉기
  | "hinge" // 접기
  | "lunge" // 런지
  | "abduct" // 옆 벌리기
  | "adduct" // 모으기(안쪽으로)
  | "extend" // 뒤로 밀기
  | "knee-drive" // 무릎 올리기
  | "front-hold" // 앞 버티기
  | "side-hold" // 옆 버티기
  | "rotate" // 돌리기
  | "push" // 밀기
  | "pull" // 당기기
  | "heel-raise" // 뒤꿈치 들기
  | "toe-raise" // 발끝 들기
  | "foot" // 발
  | "balance"; // 균형
export type KitGroup = "warmup" | "drill" | "strength" | "stretch" | "foam";
export type KitStars = 1 | 2 | 3 | 4 | 5;
/** 수준 9단계(lib/blocks/types 의 FitLevel 과 같은 값): 0~2 첫걸음 · 3 입문 · 4 초급 · 5 중급 · 6 고급 · 7 마스터즈 · 8 선수급. */
export type KitLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const KIT_LEVELS: readonly KitLevel[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** 기준: 횟수(reps) · 초(sec) · 거리(m) × 세트(data/moves 의 MoveDose 와 같은 꼴). */
export type KitDose = { unit: "reps" | "sec" | "m"; value: number; sets: number; perSide: boolean; tempoSec?: number };
/** 쉬운 버전: 사전에 있는 동작이면 move, 없으면 짧은 글. */
export type KitAlt = { move: string; text?: never } | { text: string; move?: never };

/** 계산이 읽는 동작 한 개. 사전의 다른 칸(글 · 근육 · 그림)은 보지 않아요. */
export type KitMove = {
  id: string;
  name?: string;
  group: KitGroup;
  stance: KitStance;
  gear: KitGear;
  need: KitNeed | null;
  /** 짚어도 됨(벽 · 나무 · 난간) — 화면에는 손 아이콘 하나. */
  aid: boolean;
  space: KitSpace;
  jump: boolean;
  part: KitPart | "whole";
  pattern: KitPattern | null;
  stars: KitStars;
  dose: KitDose;
  easier?: KitAlt | null;
};

/** 자리 · 도구 한 쌍: floor = 바닥 OK(아니면 서서만) · band = 밴드(아니면 맨몸). */
export type KitSetup = { floor: boolean; band: boolean };

/** 루틴 한 줄(data/moves/routines.ts 의 RoutineItem 꼴 + 칸 이름). */
export type KitItem = {
  /** 칸 이름(준비 P · A · H … / 근력 leg · hip-side …). 돌려 뽑기 기록에 써요. */
  slot: string;
  move: string;
  reps?: number;
  sec?: number;
  m?: number;
  sets: number;
  restSec?: number;
  /** 짚어도 됨 아이콘을 보여 줄 동작 */
  aid?: true;
};

/** 돌려 뽑기용 최근 기록 한 번(칸 · 동작). 기기 안에만 둬요(§64-8). */
export type KitPick = { slot: string; move: string };
export type KitRecent = readonly (readonly KitPick[])[];

/** 블록 종류(어떤 블록 앞뒤인지). */
export type KitNext = "run" | "walk" | "strength" | "drill";
