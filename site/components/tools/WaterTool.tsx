"use client";
// 물 얼마나(⑱-9 공통): 달릴 시간 + 기온 → 물병 그림(전후 한 컵 · 들고 뛰기 · 들고 뛰며 마시기).
import { waterPlan } from "@/lib/tools-engine/more";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { min: "40", c: "20" };
const SHARE = ["min", "c"] as const;
const NAME = { around: "전후 한 컵", carry: "들고 뛰기", drink: "들고 뛰며 마시기" } as const;

export function WaterTool() {
  const { values, set, shareUrl } = useEngineState("water", DEFAULTS, SHARE);
  const made = waterPlan(Number(values.min), Number(values.c));
  const fill = made.ok ? (made.level === "around" ? 1 : made.level === "carry" ? 2 : 3) : 0;
  return (
    <ToolCard
      title="물 얼마나"
      share={shareUrl}
      inputs={<>
        <NumberField label="달릴 시간" unit="분" value={values.min} onChange={(min) => set({ min })} />
        <NumberField label="기온" unit="℃" signed value={values.c} onChange={(c) => set({ c })} />
      </>}
      result={made.ok ? <>
        <Big label={`${values.min}분 · ${values.c}℃`} value={NAME[made.level]} sub={<span className="te-row">{made.perHourL && <span className="te-tag">시간당 {made.perHourL[0]}~{made.perHourL[1]}L</span>}{made.hot && <span className="te-tag" data-tone="bad">더운 날</span>}</span>} />
        <svg className="te-pic" viewBox="0 0 180 80" role="img" aria-label={`물병 ${fill}칸`} width="180" height="80">
          {[0, 1, 2].map((i) => <g key={i} transform={`translate(${12 + i * 58} 4)`}><rect x="10" y="0" width="16" height="8" rx="2" fill="var(--c-line)" /><rect x="2" y="8" width="32" height="64" rx="8" fill={i < fill ? "var(--c-accent-strong)" : "var(--c-line)"} /></g>)}
        </svg>
      </> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
