"use client";
// 차례 타이머 화면: 지금 차례 이름 · 남은 초(크게) · 몇 번째 · 남은 전체 + [시작]/[멈춤]/[처음부터].
import { Button } from "@/components/ui/ds";
import type { Phase } from "@/lib/train-timer";
import { dur } from "./engine-parts";
import type { usePhaseTimer } from "./use-phase-timer";

export function TimerBox({ timer, phases, count }: { timer: ReturnType<typeof usePhaseTimer>; phases: readonly Phase[]; count: (phase: Phase | null) => string }) {
  const { view, started, on, finished } = timer;
  return (
    <>
      <div className="te-timer" data-type={started && !finished ? view.phase?.type : undefined} aria-live="polite">
        <span className="te-timer-l">{finished ? "끝" : started ? view.phase?.name : `준비 · ${phases[0]?.name ?? ""}`}</span>
        <span className="te-timer-n">{dur(started ? view.left : phases[0]?.sec ?? 0)}</span>
        <span className="te-timer-s tl-num">{count(view.phase)} · 남은 {dur(view.total - view.elapsed)}</span>
      </div>
      <div className="te-btns">
        {!on && !finished && <Button variant="primary" size="lg" onClick={() => void timer.start()}>{started ? "이어서" : "시작"}</Button>}
        {on && <Button variant="secondary" size="lg" onClick={timer.pause}>멈춤</Button>}
        {started && <Button variant="secondary" size="lg" onClick={timer.reset}>처음부터</Button>}
      </div>
    </>
  );
}
