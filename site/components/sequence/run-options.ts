// 달리기 구간의 이름 · 거리 · 페이스를 훈련 화면과 같은 곳에서 읽어요(순수 함수 — 시험이 바로 부름).
import { paceOf } from "@/lib/plan-engine/paces";
import type { StepKind } from "@/lib/plan-engine/steps";
import { metersText, paceText, stepRows } from "@/lib/train-week/item";
import type { Ability } from "@/lib/train-week/settings";

/** 이름은 훈련 순서 줄(stepRows)의 "이지런 1분"에서 분만 떼요. 거리 글은 km · 마일 설정대로. */
export const runOptions = (ability: Pick<Ability, "rec" | "paces" | "show">) => ({
  paceOf: paceOf(ability.paces),
  nameOf: (kind: StepKind) => stepRows([{ kind, min: 1, effort: 1 }], ability)[0].label.replace(/ 1분$/, ""),
  goalOf: (m: number) => metersText(m, ability.show),
  paceTextOf: (kind: StepKind) => paceText(kind, ability),
});
