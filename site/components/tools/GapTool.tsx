"use client";
// 언덕 보정(GAP, ⑱-9 고수): 그때 페이스 + 경사 → 같은 힘의 평지 페이스.
import { gradePace } from "@/lib/tools-engine/gear";
import { ErrorLine, dur } from "./engine-parts";
import { NumberField, PaceField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { p: "360", g: "5" };
const SHARE = ["p", "g"] as const;

export function GapTool() {
  const { values, set, shareUrl } = useEngineState("gap", DEFAULTS, SHARE);
  const made = gradePace(values.p === "" ? Number.NaN : Number(values.p), Number(values.g));
  return (
    <ToolCard
      title="언덕 보정"
      share={shareUrl}
      inputs={<>
        <PaceField label="그때 페이스" secPerKm={values.p === "" ? null : Number(values.p)} onChange={(sec) => set({ p: sec == null ? "" : String(Math.round(sec)) })} />
        <NumberField label="경사" hint="내리막은 −" unit="%" signed decimal value={values.g} onChange={(g) => set({ g })} />
      </>}
      result={made.ok ? <Big label="평지로는" value={dur(made.flatPace)} unit="/km" sub={<span className="te-tag">힘 {made.factor.toFixed(2)}배</span>} /> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
