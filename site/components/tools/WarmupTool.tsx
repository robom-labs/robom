"use client";
// 뛰기 전 · 뒤 5분(⑱-9 입문): [전] [뒤] → 동작 6개 목록 + 5분 따라 하기 타이머(lib/train-timer · 소리 삑).
import { useMemo } from "react";
import { warmupPhases } from "@/lib/tools-engine/intro";
import { dur } from "./engine-parts";
import { Choice } from "./fields";
import { ToolCard } from "./parts";
import { TimerBox } from "./TimerBox";
import { usePhaseTimer } from "./use-phase-timer";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { w: "before" };
const SHARE = ["w"] as const;

export function WarmupTool() {
  const { values, set, shareUrl } = useEngineState("warmup", DEFAULTS, SHARE);
  const when = values.w === "after" ? "after" : "before";
  const phases = useMemo(() => warmupPhases(when), [when]);
  const timer = usePhaseTimer(phases);
  const current = timer.started && !timer.finished ? timer.view.index : -1;
  return (
    <ToolCard
      title="뛰기 전 · 뒤 5분"
      share={shareUrl}
      inputs={<Choice label="언제" options={[{ value: "before", label: "뛰기 전" }, { value: "after", label: "뛴 뒤" }]} value={when} onChange={(w) => { timer.reset(); set({ w }); }} />}
      result={
        <ol className="te-list" aria-label={when === "before" ? "뛰기 전 동작" : "뛴 뒤 동작"}>
          {phases.map((phase, i) => <li key={phase.name} className="te-item" data-on={i === current ? "" : undefined}><span>{i + 1}. {phase.name}</span><b>{dur(phase.sec)}</b></li>)}
        </ol>
      }
      extra={<TimerBox timer={timer} phases={phases} count={(phase) => `${(phase?.group ?? 0) + 1} / ${phases.length}`} />}
    />
  );
}
