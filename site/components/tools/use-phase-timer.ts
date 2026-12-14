"use client";
// 차례 타이머 훅(걷뛰 · 뛰기 전 · 뒤 5분): lib/train-timer 시계(벽시계 기준) + 삑 · 진동 · 화면 켜 둠.
import { useCallback, useEffect, useRef, useState } from "react";
import { clockSec, cuesBetween, newClock, pauseClock, resumeClock, running, startClock, timerAt, type Clock, type Phase } from "@/lib/train-timer";
import { beep, keepAwake, unlockSound, vibrate } from "./sound";

export function usePhaseTimer(phases: readonly Phase[]) {
  const [clock, setClock] = useState<Clock>(newClock);
  const [now, setNow] = useState(0);
  const last = useRef(-1);
  const release = useRef<() => void>(() => {});
  const sec = clockSec(clock, now);
  const view = timerAt(phases, sec);
  const started = clock.startedAt !== null;
  const on = running(clock);

  useEffect(() => {
    if (!running(clock)) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      const at = clockSec(clock, t);
      for (const cue of cuesBetween(phases, last.current, at)) {
        if (cue.type === "start") { beep(cue.phase.type === "work" ? "start" : "end"); vibrate(cue.phase.type === "work" ? [200, 100, 200] : 300); }
        else if (cue.type === "count") beep("tick");
        else { beep("end"); vibrate([400, 150, 400]); }
      }
      last.current = at;
      setNow(t);
      if (at >= timerAt(phases, at).total) { setClock((old) => pauseClock(old, t)); release.current(); }
    }, 250);
    return () => window.clearInterval(id);
  }, [clock, phases]);
  useEffect(() => () => release.current(), []);

  const reset = useCallback(() => { setClock(newClock()); last.current = -1; release.current(); }, []);
  const start = useCallback(async () => {
    unlockSound();
    const t = Date.now();
    setNow(t);
    setClock((old) => (old.startedAt === null ? startClock(newClock(), t) : resumeClock(old, t)));
    release.current = await keepAwake();
  }, []);
  const pause = useCallback(() => { const t = Date.now(); setNow(t); setClock((old) => pauseClock(old, t)); release.current(); }, []);
  return { view, sec, started, on, finished: started && view.finished, start, pause, reset };
}
