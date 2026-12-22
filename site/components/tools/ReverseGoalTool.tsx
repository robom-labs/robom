"use client";
// 목표에서 거꾸로(⑱-9 고수): 목표 거리 + 기록 → 다른 거리에서 필요한 기록(리겔) + 훈련 페이스(VDOT).
import { GOAL_DISTANCES, reverseGoal } from "@/lib/tools-engine/more";
import { ErrorLine, dur } from "./engine-parts";
import { Choice, TimeField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { d: "full", t: "14400" };
const SHARE = ["d", "t"] as const;

export function ReverseGoalTool() {
  const { values, set, shareUrl } = useEngineState("reverse-goal", DEFAULTS, SHARE);
  const goal = GOAL_DISTANCES.find((item) => item.key === values.d) ?? GOAL_DISTANCES[3];
  const made = reverseGoal(goal.km, values.t === "" ? Number.NaN : Number(values.t));
  return (
    <ToolCard
      title="목표에서 거꾸로"
      share={shareUrl}
      inputs={<>
        <Choice label="목표 거리" options={GOAL_DISTANCES.map((item) => ({ value: item.key, label: item.label }))} value={goal.key} onChange={(d) => set({ d })} />
        <TimeField label="목표 기록" sec={values.t === "" ? null : Number(values.t)} onChange={(sec) => set({ t: sec == null ? "" : String(sec) })} />
      </>}
      result={made.ok ? <>
        <Big label="필요한 기록" value={`VDOT ${made.vdot.toFixed(1)}`} />
        <ul className="te-cards" aria-label="거리별 필요한 기록">
          {made.need.map((row) => <li key={row.key} className="te-card"><small>{row.label}</small><b>{dur(row.sec)}</b></li>)}
        </ul>
      </> : <ErrorLine>{made.error}</ErrorLine>}
      extra={made.ok && (
        <ul className="te-list" aria-label="훈련 페이스">
          <li className="te-item"><span>이지런</span><b>{dur(made.easy[1])}~{dur(made.easy[0])}/km</b></li>
          <li className="te-item"><span>템포런</span><b>{dur(made.tempo)}/km</b></li>
          <li className="te-item"><span>인터벌</span><b>{dur(made.interval)}/km</b></li>
        </ul>
      )}
    />
  );
}
