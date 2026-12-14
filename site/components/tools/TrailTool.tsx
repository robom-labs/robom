"use client";
// 트레일 환산 거리(⑱-9 고수): 거리 + 오르막 합 (+ 평지 페이스) → 평지 환산 km(ITRA 노력 점수) · 걸릴 시간.
import { trailEffort } from "@/lib/tools-engine/more";
import { ErrorLine, dur } from "./engine-parts";
import { NumberField, PaceField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { km: "20", up: "1200", p: "" };
const SHARE = ["km", "up", "p"] as const;

export function TrailTool() {
  const { values, set, shareUrl } = useEngineState("trail", DEFAULTS, SHARE);
  const made = trailEffort(Number(values.km), Number(values.up), values.p === "" ? null : Number(values.p));
  return (
    <ToolCard
      title="트레일 환산 거리"
      share={shareUrl}
      inputs={<>
        <NumberField label="거리" unit="km" decimal value={values.km} onChange={(km) => set({ km })} />
        <NumberField label="오르막 합" unit="m" value={values.up} onChange={(up) => set({ up })} />
        <PaceField label="평지 페이스" hint="선택" secPerKm={values.p === "" ? null : Number(values.p)} onChange={(sec) => set({ p: sec == null ? "" : String(Math.round(sec)) })} />
      </>}
      result={made.ok ? <Big label="평지로 치면" value={made.effortKm} unit="km" sub={made.sec != null ? <span className="te-tag">{dur(made.sec)}쯤</span> : undefined} /> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
