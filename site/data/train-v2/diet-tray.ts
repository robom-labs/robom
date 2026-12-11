// 훈련 v2 › 식판(MASTER_PLAN_V2 3-6 · ⑥-3 · 결정 표 "식판 밥 칸"): 오늘 훈련에 맞춰 밥 칸이 커졌다 작아져요.
// 선수 식판 방식: 쉬는 날 = 채소 절반 · 힘든 날 = 밥 절반. 칸은 3개(밥 · 단백질 · 채소), 한 판 = 12칸으로 적어요.
// 밥 칸(결정 표 그대로): 쉼 · 근력 1/4 · 이지 · 템포 · 인터벌 1/3 · 긴 달리기 · 대회 전날 1/2.
// 몸무게 숫자: 기존 식단 자료(data/train-diet.ts)와 같은 기준 — 체중 1kg에 탄수 쉬는 날 4g · 달리는 날 5g · 긴 달리기 7g · 대회 전 7~8g, 단백질 1.4g(회복 1.6g).
// 음식은 글로만(남의 사진을 쓰지 않아요). 설명 글은 두지 않고 이름 · 숫자 · 음식 낱말만 둬요.
import type { SessionKind } from "../../lib/plan-engine/sessions";

export type TrayKind = "rest" | "normal" | "long" | "carbload" | "race" | "recovery";
export const TRAY_KINDS: readonly TrayKind[] = ["rest", "normal", "long", "carbload", "race", "recovery"];

/** 식판의 칸. */
export type TrayPart = "rice" | "protein" | "veg";
export const TRAY_PART_NAME: Record<TrayPart, string> = { rice: "밥", protein: "단백질", veg: "채소" };

export type Tray = {
  kind: TrayKind;
  name: string;
  /** 12칸 가운데 몇 칸(합 = 12) */
  parts: Record<TrayPart, number>;
  /** 칸마다 음식 낱말 3개 */
  foods: Record<TrayPart, readonly [string, string, string]>;
  /** 체중 1kg에 하루 탄수(g): [아래, 위] */
  carbPerKg: readonly [number, number];
  /** 체중 1kg에 하루 단백질(g) */
  proteinPerKg: number;
};

export const TRAYS: readonly Tray[] = [
  { kind: "rest", name: "쉬는 날", parts: { rice: 3, protein: 3, veg: 6 }, foods: { rice: ["잡곡밥", "고구마", "통밀빵"], protein: ["두부", "달걀", "생선구이"], veg: ["나물", "쌈 채소", "과일"] }, carbPerKg: [4, 4], proteinPerKg: 1.4 },
  { kind: "normal", name: "보통 날", parts: { rice: 4, protein: 3, veg: 5 }, foods: { rice: ["밥", "국수", "감자"], protein: ["닭가슴살", "달걀", "두부"], veg: ["나물", "김치", "과일"] }, carbPerKg: [5, 5], proteinPerKg: 1.4 },
  { kind: "long", name: "긴 달리기 날", parts: { rice: 6, protein: 3, veg: 3 }, foods: { rice: ["흰밥", "떡", "바나나"], protein: ["달걀", "닭고기", "생선"], veg: ["익힌 채소", "국", "과일"] }, carbPerKg: [7, 7], proteinPerKg: 1.4 },
  { kind: "carbload", name: "대회 전 3일", parts: { rice: 6, protein: 3, veg: 3 }, foods: { rice: ["흰밥", "우동", "식빵"], protein: ["달걀", "흰살생선", "두부"], veg: ["익힌 채소", "맑은 국", "바나나"] }, carbPerKg: [7, 8], proteinPerKg: 1.4 },
  { kind: "race", name: "대회 날", parts: { rice: 6, protein: 3, veg: 3 }, foods: { rice: ["흰밥", "찹쌀떡", "식빵"], protein: ["달걀", "두부", "요거트"], veg: ["바나나", "맑은 국", "꿀물"] }, carbPerKg: [7, 8], proteinPerKg: 1.4 },
  { kind: "recovery", name: "회복", parts: { rice: 4, protein: 4, veg: 4 }, foods: { rice: ["밥", "고구마", "초코우유"], protein: ["살코기", "달걀", "두부"], veg: ["나물", "미역국", "과일"] }, carbPerKg: [5, 5], proteinPerKg: 1.6 },
];
export const trayOf = (kind: TrayKind) => TRAYS.find((tray) => tray.kind === kind)!;

/** ⓘ 한 줄(의학 문구는 이것 하나). */
export const TRAY_NOTE = "지병이 있으면 의사와 상의해요.";

/** 오늘 무엇을 하나 → 식판. */
export type TrayDay = {
  /** 오늘 달리기 훈련(없으면 null) */
  run: SessionKind | null;
  /** 오늘 근력만 하는 날인지 */
  gym?: boolean;
  /** 대회까지 남은 날(오늘이 대회면 0, 대회가 없으면 null) */
  raceIn: number | null;
  /** 어제 긴 달리기 · 대회를 했는지 */
  afterBig?: boolean;
};

/**
 * 고르는 순서: 대회 날 → 대회 전 3일 → 긴 달리기 날 → 달리는 날(보통) → 어제 크게 달렸으면 회복 → 쉬는 날(근력만 하는 날 포함).
 */
export function trayFor(day: TrayDay): TrayKind {
  if (day.run === "race" || day.raceIn === 0) return "race";
  if (day.raceIn !== null && day.raceIn >= 1 && day.raceIn <= 3) return "carbload";
  if (day.run === "long") return "long";
  if (day.run) return "normal";
  if (day.afterBig) return "recovery";
  return "rest";
}

/** 몸무게(kg) → 하루 탄수 · 단백질(g, 5g 단위). 몸무게가 30~200kg 밖이면 null. */
export function trayGrams(kind: TrayKind, weightKg: number) {
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 200) return null;
  const tray = trayOf(kind);
  const r5 = (value: number) => Math.round(value / 5) * 5;
  return { carb: [r5(tray.carbPerKg[0] * weightKg), r5(tray.carbPerKg[1] * weightKg)] as const, protein: r5(tray.proteinPerKg * weightKg) };
}

// ── 언제 먹나 띠 ──
// 기존 식단 규칙(data/train-diet.ts 머리말)과 같아요: 달리기 3시간 전 밥 · 1시간 전 간식 · 75분 넘으면 달리는 중(45분에, 그 뒤 30분마다) · 끝나고 30분 안 회복 간식.

export type StripItem = {
  /** 달리기 시작을 0으로 본 분(끝난 뒤는 달린 시간을 더한 값) */
  at: number;
  /** 띠 위 자리표: 전 · 중 · 후 */
  when: "before" | "during" | "after";
  label: string;
  food: string;
};

/** 달리기 minutes 분짜리 날의 띠. 쉬는 날(0분)은 빈 배열. */
export function mealStrip(minutes: number): StripItem[] {
  if (!Number.isFinite(minutes) || minutes <= 0) return [];
  const items: StripItem[] = [
    { at: -180, when: "before", label: "3시간 전", food: "밥" },
    { at: -60, when: "before", label: "1시간 전", food: "바나나" },
  ];
  if (minutes > 75) for (let at = 45; at < minutes; at += 30) items.push({ at, when: "during", label: `${at}분`, food: "에너지젤" });
  items.push({ at: minutes + 30, when: "after", label: "끝나고 30분 안", food: "초코우유" });
  return items;
}
