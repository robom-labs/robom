"use client";
// 걷기와 달리기(⑱-9 입문): 시간(+ 몸무게, 기기에만) → 걷기 · 빠른 걷기 · 걷뛰 · 달리기 4칸(간 거리 · 쓴 열량). 살 빠지는 양은 말하지 않음.
import { walkVsRun } from "@/lib/tools-engine/intro";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { min: "30", kg: "" };
const SHARE = ["min"] as const;

export function WalkVsRunTool() {
  const { values, set, shareUrl } = useEngineState("walk-vs-run", DEFAULTS, SHARE);
  const made = walkVsRun(Number(values.min), values.kg === "" ? null : Number(values.kg));
  const max = made.ok ? Math.max(...made.rows.map((row) => row.km)) : 1;
  return (
    <ToolCard
      title="걷기와 달리기"
      share={shareUrl}
      inputs={<>
        <NumberField label="시간" unit="분" value={values.min} onChange={(min) => set({ min })} />
        <NumberField label="몸무게" hint="선택 · 이 기기에만" unit="kg" decimal value={values.kg} onChange={(kg) => set({ kg })} />
      </>}
      result={made.ok ? (
        <ul className="te-cards" aria-label={`${values.min}분 · 몸무게 ${made.weightKg}kg`}>
          {made.rows.map((row) => (
            <li key={row.key} className="te-card" data-on={row.key === "walkrun" ? "" : undefined}>
              <small>{row.name}</small>
              <b>{row.km}km</b>
              <svg viewBox="0 0 100 8" width="100" height="8" aria-hidden="true"><rect width={(row.km / max) * 100} height="8" rx="4" fill="currentColor" /></svg>
              <small className="tl-num">{row.kcal}kcal</small>
            </li>
          ))}
        </ul>
      ) : <ErrorLine>{made.error}</ErrorLine>}
      extra={made.ok && made.assumed && <span className="te-tag">몸무게 60kg로 어림</span>}
    />
  );
}
