// 인증 카드(러닝 공유 카드) 자료형 — 판 1(REVISION_v24 §63-4 마).
// 사이트 · 앱이 같이 쓰는 한 벌: 이 폴더(lib/runcard)는 React · Next · DOM · 네트워크 · Node 전용 기능을 쓰지 않아요(앱이 그대로 복사).
// 몸 자료(심박 · 칼로리 · 몸무게 · 나이)와 좌표(위도 · 경도) 칸은 아예 없어요(§63-A ② · ③).

/** 기록 한 줄의 종류: 러닝 · 걷기 · 걷뛰 · 근력 */
export type ItemKind = "run" | "walk" | "walkrun" | "strength";
export const ITEM_KINDS: readonly ItemKind[] = ["run", "walk", "walkrun", "strength"];

/** 카드의 기록 한 줄(묶음이면 여러 줄). km 가 없으면 실내 · 근력. pace = 초/km. */
export type CardItem = { kind: ItemKind; label: string; km?: number; sec: number; pace?: number };

/** 합계(묶음이면 합친 시간) */
export type CardTotal = { km?: number; sec: number };

/** 느낌: 쉬웠어요 · 딱 좋아요 · 힘들었어요 */
export type Feel = "easy" | "good" | "hard";
export const FEELS: readonly Feel[] = ["easy", "good", "hard"];

/** 카드에 저장되는 고른 칸(판 1). 심박 · 칼로리 · 몸무게 칸은 없어요. */
export type CardFields = {
  /** 평균 케이던스(spm) */
  cadence?: number;
  /** 1km마다 페이스(초/km · 5개까지) */
  laps?: number[];
  /** 가장 빠른 1km(초) */
  bestKm?: number;
  feel?: Feel;
  /** 이번 달 누적 km */
  monthKm?: number;
  /** 연속 주 */
  streak?: number;
  /** 동네(시 · 군 · 구까지) */
  region?: string;
  /** 도장 이름(첫 5K …) */
  stamp?: string;
  nick?: string;
};

/** 가림 고르기: 200m · 500m · 1km · 끔(0 — 내 폰 저장 · 다른 앱 공유에만) */
export type TrimOption = 0 | 200 | 500 | 1000;
export const TRIM_OPTIONS: readonly TrimOption[] = [200, 500, 1000, 0];
/** 게시판에 올릴 때 가장 작은 가림 */
export const BOARD_MIN_TRIM = 200;

/** 길 모양: 0~1000 칸의 정수 점(긴 변이 0~1000 · 북쪽이 위 · y 는 아래로 커짐) · 가로 ÷ 세로(ar) · 쓴 가림 */
export type CardRoute = { pts: [number, number][]; ar: number; trim: TrimOption };

/** 카드 면: 길 그림(route) · 숫자(stats). 사용자가 길 면을 ✕ 로 빼면 길 자료가 아예 안 가요(§63). */
export type CardFace = "route" | "stats";
/** 면 이름(이 순서로 다듬어 돌려줘요 · 받는 쪽 순서에는 뜻이 없음) */
export const CARD_FACES: readonly CardFace[] = ["route", "stats"];

/** 숫자 자리: 길 그림의 왼쪽 / 오른쪽 */
export type Side = "left" | "right";

export type RunCard = {
  v: 1;
  /** 카드 테마 id(달리기 테마와 같은 이름 · 소문자 영문) */
  theme: string;
  items: CardItem[];
  total: CardTotal;
  /** 달린 날(YYYY-MM-DD · 시각 없음) */
  date: string;
  fields: CardFields;
  route?: CardRoute;
  side: Side;
  /** 고른 면(검사가 늘 채워요 · faces 가 없는 옛 카드는 길이 있으면 ["route","stats"], 없으면 ["stats"]) */
  faces: CardFace[];
};

/** 카드에 저장되는 고른 칸 이름(판 1) */
export const CARD_FIELD_KEYS = ["cadence", "laps", "bestKm", "feel", "monthKm", "streak", "region", "stamp", "nick"] as const satisfies readonly (keyof CardFields)[];

/**
 * 꾸미기 시트의 칸 칩(§63-3 나 · 6칸까지). date · workout · level 은 화면이 이미 가진 값으로 그려요(카드 자료에는 date · items[].label 로 있고 level 은 서버가 붙여요).
 * 심박 · 칼로리 · 몸무게 · 시작 시각 · 주소 칩은 없어요.
 */
export const FIELD_KEYS = ["date", "workout", "cadence", "bestKm", "laps", "feel", "monthKm", "streak", "region", "nick", "level", "stamp"] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];
export const MAX_FIELDS = 6;

/** 칩 하나 누르기: 켜져 있으면 끄고, 꺼져 있으면 6칸이 안 찼을 때만 켜요. 모르는 이름은 무시. */
export function toggleField(selected: readonly string[], key: string): FieldKey[] {
  const known = selected.filter((k): k is FieldKey => (FIELD_KEYS as readonly string[]).includes(k));
  if (!(FIELD_KEYS as readonly string[]).includes(key)) return known;
  if (known.includes(key as FieldKey)) return known.filter((k) => k !== key);
  return known.length >= MAX_FIELDS ? known : [...known, key as FieldKey];
}
