"use client";
// 몇 바퀴(⑱-9 입문): 레인 + 목표(거리 또는 분, 분이면 1km 시간) → 바퀴 수 + 트랙 그림(바퀴마다 점).
import { lapsFor } from "@/lib/tools-engine/intro";
import { ChipRadio, ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { lane: "1", g: "2km", p: "8" };
const SHARE = ["lane", "g", "p"] as const;
const GOALS = ["1km", "2km", "3km", "5km", "20분", "30분"];

export function LapsTool() {
  const { values, set, shareUrl } = useEngineState("laps", DEFAULTS, SHARE);
  const goal = GOALS.includes(values.g) ? values.g : "2km";
  const byTime = goal.endsWith("분");
  const n = Number(goal.replace(/km|분/, ""));
  const made = lapsFor(Number(values.lane), byTime ? { min: n, pace: Number(values.p) * 60 } : { km: n });
  const dots = made.ok ? Math.min(20, Math.ceil(made.laps - 1e-9)) : 0;
  return (
    <ToolCard
      title="몇 바퀴"
      share={shareUrl}
      inputs={<>
        <ChipRadio label="레인" options={Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} value={values.lane} onChange={(lane) => set({ lane })} />
        <ChipRadio label="목표" options={GOALS.map((g) => ({ value: g, label: g }))} value={goal} onChange={(g) => set({ g })} />
        {byTime && <NumberField label="1km 시간" hint="걷기·달리기 8 · 걷기 12" unit="분" decimal value={values.p} onChange={(p) => set({ p })} error={made.ok ? undefined : made.error} />}
      </>}
      result={made.ok ? <>
        <Big label={`${values.lane}레인 · 한 바퀴 ${Math.round(made.lapM)}m`} value={made.whole} unit="바퀴" sub={<span className="tl-num">{(made.meters / 1000).toFixed(1)}km</span>} />
        <svg className="te-pic" viewBox="0 0 240 120" role="img" aria-label={`트랙 ${made.whole}바퀴`} width="240" height="120">
          <rect x="8" y="8" width="224" height="104" rx="52" fill="none" stroke="var(--c-accent-strong)" strokeWidth="10" />
          {Array.from({ length: dots }, (_, i) => <circle key={i} cx={60 + (i % 10) * 13.5} cy={i < 10 ? 48 : 72} r="5" fill="var(--c-text)" />)}
        </svg>
      </> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
