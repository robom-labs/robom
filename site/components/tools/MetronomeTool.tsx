"use client";
// 케이던스 소리(⑱-9 공통 · 케이던스 쪽 아래, 화면 말은 "메트로놈" 대신 "케이던스" — #226): 달리기 150~220 · 걷기 100~150. Web Audio 로 박자를 미리 예약해서 침(코드로 만든 소리).
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/ds";
import { metronome } from "@/lib/tools-engine/intro";
import { ErrorLine } from "./engine-parts";
import { Choice, NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { startMetronome, unlockSound } from "./sound";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { mode: "run", bpm: "170" };
const SHARE = ["mode", "bpm"] as const;

export function MetronomeTool() {
  const { values, set } = useEngineState("metronome", DEFAULTS, SHARE, { url: false });
  const mode = values.mode === "walk" ? "walk" : "run";
  const made = metronome(Number(values.bpm), mode);
  const [on, setOn] = useState(false);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  // 소리 나는 중에 박자를 바꾸면 새 박자로 다시, 틀린 값이면 끔.
  const change = (patch: Partial<typeof DEFAULTS>) => {
    set(patch);
    if (!on) return;
    stop.current();
    const bpm = Number(patch.bpm ?? values.bpm);
    if (metronome(bpm, (patch.mode ?? mode) === "walk" ? "walk" : "run").ok) stop.current = startMetronome(bpm, 4);
    else setOn(false);
  };
  const toggle = () => {
    if (on) { stop.current(); setOn(false); return; }
    if (!made.ok || !unlockSound()) return;
    stop.current = startMetronome(Number(values.bpm), 4);
    setOn(true);
  };
  return (
    <ToolCard
      title="케이던스 소리"
      className="te-metro"
      inputs={<>
        <Choice label="케이던스 소리" options={[{ value: "run", label: "달리기" }, { value: "walk", label: "걷기" }]} value={mode} onChange={(next) => change({ mode: next, bpm: next === "walk" ? "120" : "170" })} />
        <NumberField label="박자" hint={mode === "run" ? "150~220" : "100~150"} unit="걸음/분" value={values.bpm} onChange={(bpm) => change({ bpm })} error={made.ok ? undefined : made.error} />
      </>}
      result={made.ok ? <Big label="박자 사이" value={(made.intervalMs / 1000).toFixed(2)} unit="초" /> : <ErrorLine>{made.error}</ErrorLine>}
      extra={<div className="te-btns"><Button variant={on ? "secondary" : "primary"} size="lg" onClick={toggle} aria-pressed={on}>{on ? "멈춤" : "소리 켜기"}</Button></div>}
    />
  );
}
