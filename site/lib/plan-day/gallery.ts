// "플랜 고르기" 추천(내 플랜 판 아래): 이 기기의 내 답(만들기에서 저장한 플랜 입력 · 내 값 기록)으로만 골라요.
// 답이 없으면 추천 딱지 없이 수준 순서. 예시 러너의 답은 쓰지 않아요.
import type { GoalKey } from "../../data/plan-maker";
import type { GalleryGroup, GalleryPlan } from "../../data/plan";
import { levelFromRecord } from "../plan-engine/levels";
import type { PlanInput } from "../plan-engine/make";
import type { MeValues } from "../me-values";

/** 내 답. level = 0(입문)~5(선수급), 모르면 null. */
export type MyAnswers = { goals: GoalKey[]; level: number | null; weekdays: number[]; group: GalleryGroup | null };

const GROUP_OF = (km: number): GalleryGroup | null => (km <= 5.5 ? "5K" : km <= 11 ? "10K" : km <= 22 ? "하프" : km <= 43 ? "풀" : null);

/** 기기 플랜 입력 · 내 값 → 내 답. 둘 다 없으면 null(추천 딱지 0). */
export function myAnswers(input: PlanInput | null | undefined, me: MeValues | null | undefined): MyAnswers | null {
  const fromRace = me?.race ? levelFromRecord(me.race.km, me.race.sec) : null;
  if (!input) return fromRace === null ? null : { goals: [], level: fromRace, weekdays: [], group: null };
  const goal: GoalKey | null = input.goal === "record" ? "record" : input.goal === "finish" ? "finish" : input.goal === "steady" || input.goal === "restart" ? "health" : input.goal === "weight" ? "diet" : null;
  const goals: GoalKey[] = [...(input.mode === "race" ? (["race"] as const) : []), ...(goal ? [goal] : [])];
  const level = input.level ?? (input.recent ? levelFromRecord(input.recent.km, input.recent.sec) : fromRace);
  return { goals, level: level ?? null, weekdays: [...input.weekdays], group: GROUP_OF(input.km) };
}

const hasTime = (name: string) => /\d+:\d+|\d+분 깨기|\d+시간 깨기|서브 \d/.test(name);
const fits = (plan: GalleryPlan, level: number | null) => level === null || (level >= plan.min && level <= plan.max);

/** 수준 순서(낮은 것부터, 같은 수준이면 원래 순서). */
export const byLevel = (list: readonly GalleryPlan[]) => list.map((plan, at) => ({ plan, at })).sort((a, b) => a.plan.min - b.plan.min || a.plan.max - b.plan.max || a.at - b.at).map((item) => item.plan);

/** 추천: 내 목표 순서대로 맞는 플랜(같은 거리 · 같은 주 횟수 먼저), 목표가 없으면 내 수준에 맞는 것. 답이 없으면 빈 목록. */
export function recommendMine(gallery: readonly GalleryPlan[], answers: MyAnswers | null): { plan: GalleryPlan; goal: GoalKey | null }[] {
  if (!answers) return [];
  const { level, group } = answers;
  const perWeek = answers.weekdays.length || 3;
  const near = (list: GalleryPlan[]) => [...list].sort((a, b) => Number(b.group === group) - Number(a.group === group) || Math.abs(a.perWeek - perWeek) - Math.abs(b.perWeek - perWeek));
  const match: Record<GoalKey, (plan: GalleryPlan) => boolean> = {
    race: (plan) => plan.group === group && fits(plan, level),
    record: (plan) => plan.group !== "평소" && hasTime(plan.name) && fits(plan, level),
    finish: (plan) => /완주/.test(plan.name) && (level === null || plan.min <= level),
    health: (plan) => plan.group === "평소" && !/체중|트레일|회복/.test(plan.name),
    diet: (plan) => /체중/.test(plan.name),
  };
  const picked: { plan: GalleryPlan; goal: GoalKey | null }[] = [];
  const add = (plan: GalleryPlan, goal: GoalKey | null) => { if (picked.length < 7 && !picked.some((item) => item.plan === plan)) picked.push({ plan, goal }); };
  for (const goal of answers.goals) near(gallery.filter(match[goal])).slice(0, answers.goals.length === 1 ? 7 : 4).forEach((plan) => add(plan, goal));
  if (level !== null) near(gallery.filter((plan) => plan.group !== "평소" && fits(plan, level))).forEach((plan) => add(plan, null));
  return picked;
}
