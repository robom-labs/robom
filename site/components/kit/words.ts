// 근력 칩 · 서랍 · 바꾸기 시트의 글(§64-A 규칙 4: 고르는 글은 낱말 8개 안에서만 · 묻는 문장 · 풀이 문장 없음).
import type { KitDose, KitMove, KitSetup } from "@/lib/kit";

/** 칩 낱말: 자리(서서만 · 바닥 OK) · 도구(맨몸 · 밴드). */
export const placeWord = (setup: Pick<KitSetup, "floor">) => (setup.floor ? "바닥 OK" : "서서만");
export const gearWord = (setup: Pick<KitSetup, "band">) => (setup.band ? "밴드" : "맨몸");

/** 부위 이름(사전 부위 칩과 같은 말). */
export const PART_WORD: Record<KitMove["part"], string> = { leg: "다리", hip: "엉덩이", core: "코어", upper: "상체", foot: "종아리 · 발", whole: "온몸" };

/** 한 줄 값: "3 × 10회" · "2 × 30초" · "20m". */
export function doseText(item: { reps?: number; sec?: number; m?: number; sets: number }) {
  const one = item.reps != null ? `${item.reps}회` : item.m != null ? `${item.m}m` : `${item.sec ?? 0}초`;
  return item.sets > 1 ? `${item.sets} × ${one}` : one;
}
/** 동작 기준 값 글(서랍 · 바꾸기 후보). */
export const baseDoseText = (dose: KitDose) => doseText({ [dose.unit]: dose.value, sets: dose.sets } as { reps?: number; sec?: number; m?: number; sets: number });
