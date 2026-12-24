// 블록 줄 자료형 — ⑱-16 · 17 · 18 의 한 벌. 플랜(주간 판 · 폰 미리보기) · 훈련 · 오늘 · 앱 타이머 · 서버가 같은 모양을 읽고 쓴다.
// 이 파일은 "약속"이에요: 다른 방(화면 · 서버 · 앱 · 자료)이 이 위에 쌓아요. 칸을 바꿀 때는 더하기만(옛 칸을 지우지 않음).
// 몸 자료(몸무게 · 키 · 나이 · 심박)는 여기에 두지 않아요(⑱-9 "몸 자료는 기기에만").
import type { Step, WorkoutKind } from "../plan-engine/steps";

// ── 수준 9단계(⑱-2) ──
// 0 첫걸음 1 · 걷기 / 1 첫걸음 2 · 걷뛰 / 2 첫걸음 3 · 30분 달리기 / 3 입문 … 8 선수급.
// 3~8 은 plan-engine 의 LevelIndex 0~5 와 같은 수준(fitLevel = levelIndex + 3).
export type FitLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const FIT_LEVELS: readonly FitLevel[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const FIT_LEVEL_NAME: Record<FitLevel, string> = {
  0: "첫걸음 1 · 걷기",
  1: "첫걸음 2 · 걷뛰",
  2: "첫걸음 3 · 30분 달리기",
  3: "입문",
  4: "초급",
  5: "중급",
  6: "고급",
  7: "마스터즈",
  8: "선수급",
};
/** 첫걸음 단계(0~2)인가 — 페이스 숫자 대신 숨 기준으로 안내(⑱-2). */
export const isFirstStep = (level: FitLevel) => level <= 2;
/** 쉬운 화면이 기본인 수준(첫걸음 ~ 입문, ⑱-2). */
export const easyScreenDefault = (level: FitLevel) => level <= 3;
export const isFitLevel = (value: unknown): value is FitLevel => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 8;

// ── 훈련 종류 ──
/** 걷기 6종류(⑱-8). */
export type WalkKind = "easy" | "brisk" | "interval" | "hill" | "long" | "loosen";
export const WALK_KINDS: readonly WalkKind[] = ["easy", "brisk", "interval", "hill", "long", "loosen"];
export const WALK_KIND_NAME: Record<WalkKind, string> = { easy: "편하게 걷기", brisk: "빠르게 걷기", interval: "인터벌 걷기", hill: "오르막 · 계단 걷기", long: "길게 걷기", loosen: "풀어 주며 걷기" };
/** 걷기 빠르기 3단계(걷기는 수준 대신 이것만, ⑱-8). */
export type WalkSpeed = "easy" | "brisk" | "fast";
export const WALK_SPEED_NAME: Record<WalkSpeed, string> = { easy: "편하게", brisk: "빠르게", fast: "아주 빠르게" };

/** 달리기 쪽 종류: 6종류(⑯-2) + 첫걸음의 걷뛰 · 길게 걷뛰(⑱-2). */
export type RunKind = WorkoutKind | "walkrun" | "walkrunLong";
export const RUN_KINDS: readonly RunKind[] = ["easy", "tempo", "interval", "lsd", "recovery", "race", "walkrun", "walkrunLong"];
export const RUN_KIND_NAME: Record<RunKind, string> = { easy: "이지런", tempo: "템포런", interval: "인터벌", lsd: "롱런", recovery: "회복", race: "대회 연습", walkrun: "걷기·달리기", walkrunLong: "길게 걷기·달리기" };

/** 고르는 표의 시간 칸(분, ⑱-1). "90" 은 90분+ 칸. [직접]은 5분 단위로 15~240. */
export const TIME_CELLS = [20, 30, 40, 50, 60, 90] as const;
export const TIME_MIN = 15;
export const TIME_MAX = 240;

// ── 동작 · 루틴(⑱-17) — 자료 방이 60동작 · 24루틴을 이 모양으로 채워요 ──
export type MoveGroup = "warmup" | "drill" | "strength" | "stretch" | "foam";
export const MOVE_GROUP_NAME: Record<MoveGroup, string> = { warmup: "준비 운동", drill: "드릴", strength: "근력", stretch: "스트레칭", foam: "폼롤러" };
export type MoveGear = "none" | "band" | "dumbbell" | "foam";
export type MovePurpose = "knee" | "calf" | "form" | "hip" | "core" | "ankle" | "warm" | "speed";

/** 동작 하나(사전 "동작" 칸의 카드 한 장). */
export type Move = {
  id: string;
  name: string;
  group: MoveGroup;
  /** 쓰는 근육: data/train-v2/muscle-map.ts 의 부위 키. 첫 칸이 주 근육. */
  muscles: string[];
  purposes: MovePurpose[];
  gear: MoveGear;
  /** 기준: 횟수 또는 초(둘 중 하나) × 세트. 양쪽 동작은 한쪽 기준. */
  reps?: number;
  sec?: number;
  sets: number;
  /** 왼쪽 · 오른쪽을 바꿔 하는 동작(타이머가 "반대쪽"). */
  sides?: boolean;
  /** 흔한 실수 한 줄(× 그림과 짝). */
  mistake: string;
  /** 쉬운 버전 · 센 버전(다른 동작 id). */
  easier?: string;
  harder?: string;
  /** 그림 이름(시작 · 끝 2~3컷). 없으면 그림 자리만. */
  art?: string[];
};

/** 루틴 안의 동작 한 줄(블록 안에서 고친 값). */
export type MoveRef = {
  moveId: string;
  reps?: number;
  sec?: number;
  sets: number;
  /** 세트 사이 쉬는 초. */
  restSec: number;
};

/** 루틴 = 동작 줄(준비 6 · 마무리 6 · 드릴 4 · 근력 8, ⑱-17). */
export type Routine = {
  id: string;
  name: string;
  group: "warmup" | "cooldown" | "drill" | "strength";
  min: number;
  moves: MoveRef[];
  /** 내가 고쳐 저장한 루틴이면 true(서랍 "내 루틴"). */
  mine?: boolean;
};

// ── 블록 · 블록 줄(⑱-16) ──
export type BlockKind = "warmup" | "run" | "walk" | "drill" | "strength" | "cooldown" | "rest";
export const BLOCK_KINDS: readonly BlockKind[] = ["warmup", "run", "walk", "drill", "strength", "cooldown", "rest"];
export const BLOCK_NAME: Record<BlockKind, string> = { warmup: "준비 운동", run: "달리기", walk: "걷기", drill: "드릴", strength: "근력", cooldown: "마무리 운동", rest: "쉬기" };
/** 블록 색(⑱-16 표). 화면은 이 이름의 CSS 변수(--blk-*)를 써요. */
export const BLOCK_COLOR: Record<BlockKind, string> = { warmup: "yellow", run: "coral", walk: "green", drill: "orange", strength: "purple", cooldown: "teal", rest: "gray" };
/** 집 안 블록(넘어가기 창에서 저절로 넘어가도 되는 것, ⑱-16). */
export const INDOOR_BLOCKS: readonly BlockKind[] = ["warmup", "drill", "strength", "cooldown", "rest"];

/** 달리기 · 걷기 블록 안의 훈련. steps[] 는 plan-engine 의 구간 배열 그대로(트랙 그림 · 타이머가 읽음). */
export type BlockWorkout = {
  mode: "run" | "walk";
  kind: RunKind | WalkKind;
  /** 표에서 고른 시간(분). fitToTime 이 이 시간에 맞춰 steps 를 만들었음. */
  min: number;
  /** 만든 수준(달리기) 또는 빠르기(걷기). */
  level?: FitLevel;
  speed?: WalkSpeed;
  steps: Step[];
  /** 어디서 왔나: 표(fit) · 유명 훈련(named, run-workouts id) · 직접 짜기(custom) · 프로그램(program). */
  source: "fit" | "named" | "custom" | "program";
  ref?: string;
  /** 거리로 정하는 회차(완주 날, ⑱-2): 있으면 본운동은 이 거리(km)를 채우면 끝이고 min 은 어림 분. */
  goalKm?: number;
};

export type Block = {
  id: string;
  kind: BlockKind;
  title: string;
  /** 계획한 분(블록 전체). */
  min: number;
  workout?: BlockWorkout;
  /** 준비 · 드릴 · 근력 · 마무리 블록의 동작 줄. */
  moves?: MoveRef[];
  routineId?: string;
  /** 흐리게 제안된 블록(한 번 누르면 들어감, ⑱-16 저절로 넣어 주기). */
  suggested?: boolean;
  /** 프로그램(⑱-2)에서 온 블록: 프로그램 id · 몇 주 · 몇 번째. 옮겨도 프로그램은 안 깨짐. */
  program?: { id: string; week: number; index: number };
  /** 새 화면만 아는 값(ui-src/b-plan.ts)과 두 기기 맞추기 칸(stamp.ts). 옛 화면은 모르고 지나가요. */
  ui?: Record<string, unknown>;
};

/** 블록 줄 = 한 번의 운동. 하루에 2개까지(아침 · 저녁, ⑱-18). */
export type BlockLine = {
  id: string;
  date: string;
  slot: "am" | "pm" | null;
  blocks: Block[];
  /** "내 하루 저장"으로 붙인 이름. */
  name?: string;
  /** 바뀐 시각(ms) — 두 기기에서 같이 고치면 나중 것이 남음(⑱-18). */
  updatedAt: number;
};

/** 끝난 느낌 한 번(⑱-2) → 다음 훈련이 조금 쉬워지거나 세짐. */
export type Feel = "easy" | "right" | "hard";
export const FEEL_NAME: Record<Feel, string> = { easy: "쉬웠어요", right: "딱 좋아요", hard: "힘들었어요" };

/** 블록 줄 전체 분. */
export const lineMinutes = (line: Pick<BlockLine, "blocks">) => line.blocks.filter((block) => !block.suggested).reduce((sum, block) => sum + block.min, 0);
