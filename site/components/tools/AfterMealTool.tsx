"use client";
// 밥 먹고 언제 뛰지(⑱-9 입문): 먹은 시각 + 양 → 달리기 좋은 시각(하루 띠). 운동 전 식사 1~4시간(ACSM 2016) 안에서.
import { MEAL_NAME, afterMeal, type MealSize } from "@/lib/tools-engine/intro";
import { ClockField, ErrorLine, clock, minOf } from "./engine-parts";
import { Choice } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { at: "12:30", s: "meal" };
const SHARE = ["at", "s"] as const;

export function AfterMealTool() {
  const { values, set, shareUrl } = useEngineState("after-meal", DEFAULTS, SHARE);
  const size = (values.s in MEAL_NAME ? values.s : "meal") as MealSize;
  const at = minOf(values.at);
  const made = afterMeal(at ?? Number.NaN, size);
  const x = (min: number) => 8 + (min / 1440) * 304;
  return (
    <ToolCard
      title="밥 먹고 언제 뛰지"
      share={shareUrl}
      inputs={<>
        <ClockField label="먹은 시각" value={values.at} onChange={(text) => set({ at: text })} error={at === null ? "먹은 시각을 넣어 주세요" : undefined} />
        <Choice label="얼마나" options={(Object.keys(MEAL_NAME) as MealSize[]).map((key) => ({ value: key, label: MEAL_NAME[key] }))} value={size} onChange={(s) => set({ s })} />
      </>}
      result={made.ok ? <>
        <Big label="달리기 좋은 때" value={`${clock(made.from)}~${clock(made.to)}`} sub={<span className="te-tag">{made.wait[0] < 60 ? `${made.wait[0]}분` : `${made.wait[0] / 60}시간`} ~ {made.wait[1] / 60}시간 뒤</span>} />
        <svg className="te-pic" viewBox="0 0 320 40" role="img" aria-label={`${clock(at!)} 먹음 · ${clock(made.from)}부터`} width="320" height="40">
          <rect x="8" y="10" width="304" height="20" rx="10" fill="var(--c-line)" />
          {made.to >= made.from
            ? <rect x={x(made.from)} y="10" width={x(made.to) - x(made.from)} height="20" fill="var(--c-accent-strong)" />
            : <><rect x={x(made.from)} y="10" width={312 - x(made.from)} height="20" fill="var(--c-accent-strong)" /><rect x="8" y="10" width={x(made.to) - 8} height="20" fill="var(--c-accent-strong)" /></>}
          <circle cx={x(at!)} cy="20" r="7" fill="var(--c-text)" />
        </svg>
      </> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
