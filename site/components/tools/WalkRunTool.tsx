"use client";
// 걷기·달리기 타이머(⑱-9 입문): 전체 시간 + 달리기 : 걷기 → 줄무늬 그림 + 웹에서 바로 [시작]. 시계는 lib/train-timer(벽시계 기준),
// 소리는 Web Audio 삑(바뀔 때 · 끝나기 3초 전) · 진동(되는 폰만) · 화면 켜 둠(되는 브라우저만).
import { useMemo } from "react";
import { WALK_RUN_MINUTES, WALK_RUN_RATIOS, walkRunPlan } from "@/lib/tools-engine/intro";
import { ChipRadio, ErrorLine, dur } from "./engine-parts";
import { ToolCard } from "./parts";
import { TimerBox } from "./TimerBox";
import { usePhaseTimer } from "./use-phase-timer";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { min: "20", r: "1-2" };
const SHARE = ["min", "r"] as const;

export function WalkRunTool() {
  const { values, set, shareUrl } = useEngineState("walk-run", DEFAULTS, SHARE);
  const plan = useMemo(() => walkRunPlan(Number(values.min), values.r), [values.min, values.r]);
  const phases = useMemo(() => (plan.ok ? plan.phases : []), [plan]);
  const timer = usePhaseTimer(phases);
  const change = (patch: Partial<typeof DEFAULTS>) => { timer.reset(); set(patch); };
  const total = plan.ok ? plan.totalSec : 1;
  const starts = useMemo(() => phases.reduce<number[]>((list, phase, i) => [...list, i ? list[i - 1] + phases[i - 1].sec : 0], []), [phases]);
  return (
    <ToolCard
      title="걷기·달리기 타이머"
      share={shareUrl}
      inputs={<>
        <ChipRadio label="전체 시간" options={WALK_RUN_MINUTES.map((m) => ({ value: String(m), label: `${m}분` }))} value={values.min} onChange={(min) => change({ min })} />
        <ChipRadio label="달리기 : 걷기" options={WALK_RUN_RATIOS.map((r) => ({ value: r.key, label: r.label }))} value={values.r} onChange={(r) => change({ r })} />
      </>}
      result={plan.ok ? (
        <div className="tl-big">
          <span className="tl-big-l">걷기·달리기 {Math.round(plan.totalSec / 60)}분</span>
          <span className="tl-big-v"><b className="tl-num">{plan.rounds}</b><small>번 반복</small></span>
          <span className="tl-big-s">달리기 {dur(plan.run)} · 걷기 {dur(plan.walk)}</span>
          <svg className="te-pic" viewBox={`0 0 ${total} 24`} preserveAspectRatio="none" role="img" aria-label={`달리기 ${plan.rounds}번 · 걷기 ${plan.rounds}번`} height="24">
            {phases.map((phase, i) => <rect key={i} x={starts[i]} y={0} width={phase.sec} height={24} fill={phase.type === "work" ? "var(--c-accent-strong)" : "var(--c-line)"} />)}
            {timer.started && <rect x={Math.max(0, Math.min(timer.sec, total) - total / 300)} y={0} width={total / 150} height={24} fill="var(--c-text)" />}
          </svg>
        </div>
      ) : <ErrorLine>{plan.error}</ErrorLine>}
      extra={plan.ok && <TimerBox timer={timer} phases={phases} count={(phase) => `${phase?.rep ?? 1} / ${plan.rounds}`} />}
    />
  );
}
