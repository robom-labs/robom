"use client";
// VO2max 추정(⑱-9 고수): 12분 달린 거리(쿠퍼) 또는 대회 기록(VDOT).
import { vo2maxCooper, vo2maxRace } from "@/lib/tools-engine/intensity";
import { ErrorLine } from "./engine-parts";
import { Choice, NumberField, TimeField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { m: "cooper", d: "2400", km: "10", t: "3000" };
const SHARE = ["m", "d", "km", "t"] as const;

export function Vo2maxTool() {
  const { values, set, shareUrl } = useEngineState("vo2max", DEFAULTS, SHARE);
  const race = values.m === "race";
  const made = race ? vo2maxRace(Number(values.km), values.t === "" ? Number.NaN : Number(values.t)) : vo2maxCooper(Number(values.d));
  return (
    <ToolCard
      title="VO2max 추정"
      share={shareUrl}
      inputs={<>
        <Choice label="무엇으로" options={[{ value: "cooper", label: "12분 달리기" }, { value: "race", label: "대회 기록" }]} value={race ? "race" : "cooper"} onChange={(m) => set({ m })} />
        {race ? <>
          <NumberField label="거리" unit="km" decimal value={values.km} onChange={(km) => set({ km })} />
          <TimeField label="기록" sec={values.t === "" ? null : Number(values.t)} onChange={(sec) => set({ t: sec == null ? "" : String(sec) })} />
        </> : <NumberField label="12분 동안" unit="m" value={values.d} onChange={(d) => set({ d })} />}
      </>}
      result={made.ok ? <Big label="VO2max 어림" value={made.vo2max.toFixed(1)} unit="ml/kg/분" /> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
