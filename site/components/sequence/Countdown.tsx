"use client";
// 3 · 2 · 1 · START(⑲-9 · ⑳-5 판 Go): 고리 하나가 그 자리에 있고 숫자만 쿵. 1초에 한 번, 시계는 START 에 시작해요(onGo).
// START 뒤 금 · 청록 잔상이 화면을 쓸고 지나가며 달리는 화면이 나와요(onEnd). 움직임 줄이기면 숫자와 바탕색만 바뀌어요.
import { useEffect, useRef, useState } from "react";
import { RobomMascot } from "@/components/brand/RobomLogo";
import { beep } from "./sound";

type Beat = "3" | "2" | "1" | "go" | "out";
const STEPS: readonly [Beat, number][] = [["2", 1000], ["1", 2000], ["go", 3000], ["out", 3700]];
const END_MS = 4000;

export function Countdown({ title, sound, reduced, onGo, onEnd, onCancel }: { title: string; sound: boolean; reduced: boolean; onGo: () => void; onEnd: () => void; onCancel: () => void }) {
  const [beat, setBeat] = useState<Beat>("3");
  const calls = useRef({ onGo, onEnd, sound });
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    calls.current = { onGo, onEnd, sound };
  });
  useEffect(() => {
    first.current?.focus();
    const tick = () => calls.current.sound && beep("tick");
    tick();
    const timers = STEPS.map(([next, ms]) => window.setTimeout(() => {
      setBeat(next);
      if (next === "go") calls.current.onGo();
      else if (next !== "out") tick();
    }, ms));
    timers.push(window.setTimeout(() => calls.current.onEnd(), END_MS));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);
  const go = beat === "go" || beat === "out";
  return (
    <div className="sq-cd" data-beat={beat} data-still={reduced || undefined}>
      <div className="sq-cd-page">
        {!go && (
          <header className="sq-top">
            <button type="button" className="sq-ibtn" aria-label="취소" onClick={onCancel}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            <b className="sq-cd-t">{title}</b>
          </header>
        )}
        <p className="sr-only" role="status">{go ? "시작" : beat}</p>
        <div className="sq-cd-ring" aria-hidden="true">{!go && <b key={beat} className="sq-cd-n">{beat}</b>}</div>
        {go && <b className="sq-cd-go" aria-hidden="true">START!</b>}
        <div className="sq-cd-run" aria-hidden="true"><i /><i /><i /><RobomMascot height={98} /></div>
        <span className="sq-cd-line" aria-hidden="true" />
        {!go && <button ref={first} type="button" className="sq-btn sq-cd-now" onClick={() => { onGo(); onEnd(); }}>바로 시작</button>}
      </div>
      {go && !reduced && <div className="sq-cd-wipe" aria-hidden="true"><i /><i /></div>}
    </div>
  );
}
