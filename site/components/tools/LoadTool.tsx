"use client";
// 주간 거리 · 부하(⑱-9 고수): 지난주들(쉼표로 1~4주) + 이번 주 → 견줌 · 다음 주 상한.
import { weeklyLoad } from "@/lib/tools-engine/intensity";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { past: "30", now: "33" };
const SHARE = ["past", "now"] as const;

export function LoadTool() {
  const { values, set, shareUrl } = useEngineState("load", DEFAULTS, SHARE);
  const made = weeklyLoad([Number(values.past)], Number(values.now));
  return (
    <ToolCard
      title="주간 거리 · 부하"
      share={shareUrl}
      inputs={<>
        <NumberField label="지난주" hint="또는 지난 4주 평균" unit="km" decimal value={values.past} onChange={(past) => set({ past })} />
        <NumberField label="이번 주" unit="km" decimal value={values.now} onChange={(now) => set({ now })} />
      </>}
      result={made.ok
        ? <Big label={`지난주의 ${Math.round(made.ratio * 100)}%`} value={made.verdict} sub={<span className="te-tag">다음 주 {Math.round(made.nextMax)}km까지</span>} />
        : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
