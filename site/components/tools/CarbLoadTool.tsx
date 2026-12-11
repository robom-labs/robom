"use client";
// 카보로딩(⑱-9 고수): 몸무게(기기에만) → 대회 3일 전부터 하루 탄수 g · 밥 공기 어림.
import { carbLoad } from "@/lib/tools-engine/race";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { kg: "60" };
const SHARE = [] as const;

export function CarbLoadTool() {
  const { values, set, shareUrl } = useEngineState("carb-load", DEFAULTS, SHARE);
  const made = carbLoad(Number(values.kg));
  return (
    <ToolCard
      title="카보로딩"
      share={shareUrl}
      inputs={<NumberField label="몸무게" hint="이 기기에만" unit="kg" decimal value={values.kg} onChange={(kg) => set({ kg })} />}
      result={made.ok
        ? <Big label={`대회 ${made.days}일 전부터 하루`} value={`${made.perDayG[0]}~${made.perDayG[1]}`} unit="g" sub={<span className="te-tag">밥 {made.riceBowls[0]}~{made.riceBowls[1]}공기만큼</span>} />
        : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
