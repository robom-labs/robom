"use client";
// 내 걷기 빠르기(⑱-9 입문): 걸으며 발 디딜 때마다 두드리기 → 분당 걸음 · 빠르기 3단. 걷기 케이던스 소리(100~150, Web Audio 똑딱).
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/ds";
import { WALK_SPEED_NAME } from "@/lib/blocks/types";
import { metronome, tapCadence, walkBand } from "@/lib/tools-engine/intro";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { startMetronome, unlockSound } from "./sound";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { spm: "", bpm: "110" };
const SHARE = ["bpm"] as const;

export function WalkTapTool() {
  const { values, set, shareUrl } = useEngineState("walk-tap", DEFAULTS, SHARE);
  const taps = useRef<number[]>([]);
  const [count, setCount] = useState(0);
  const [tapError, setTapError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const stop = useRef<() => void>(() => {});
  const beat = metronome(Number(values.bpm), "walk");
  useEffect(() => () => stop.current(), []);

  const tap = () => {
    const t = performance.now();
    if (taps.current.length && t - taps.current[taps.current.length - 1] > 3000) taps.current = [];
    taps.current = [...taps.current, t].slice(-13);
    setCount(taps.current.length);
    const made = tapCadence(taps.current);
    if (made.ok) { setTapError(null); set({ spm: String(made.spm) }); }
    else if (taps.current.length >= 5) setTapError(made.error);
  };
  // 소리 나는 중에 빠르기를 바꾸면 새 빠르기로 다시, 틀린 값이면 끔.
  const setBpm = (bpm: string) => {
    set({ bpm });
    if (!playing) return;
    stop.current();
    if (metronome(Number(bpm), "walk").ok) stop.current = startMetronome(Number(bpm), 0);
    else setPlaying(false);
  };
  const toggle = () => {
    if (playing) { stop.current(); setPlaying(false); return; }
    if (!beat.ok || !unlockSound()) return;
    stop.current = startMetronome(Number(values.bpm), 0);
    setPlaying(true);
  };
  const spm = values.spm === "" ? null : Number(values.spm);
  return (
    <ToolCard
      title="내 걷기 빠르기"
      share={shareUrl}
      inputs={<>
        <button type="button" className="te-tap" onClick={tap} aria-label="발 디딜 때 두드리기">두드리기 <span className="tl-num">{count ? ` · ${count}` : ""}</span></button>
        <NumberField label="걷기 케이던스" hint="100~150" unit="걸음/분" value={values.bpm} onChange={setBpm} error={beat.ok ? undefined : beat.error} />
        <div className="te-btns"><Button variant="secondary" size="md" onClick={toggle} aria-pressed={playing}>{playing ? "소리 끄기" : "소리 켜기"}</Button>{spm && <Button variant="text" size="md" onClick={() => setBpm(String(Math.min(150, Math.max(100, spm))))}>잰 빠르기로</Button>}</div>
      </>}
      result={tapError ? <ErrorLine>{tapError}</ErrorLine>
        : spm ? <Big label="분당 걸음" value={spm} unit="걸음" sub={<span className="te-tag" data-tone="good">{WALK_SPEED_NAME[walkBand(spm)]}</span>} />
        : <Big label="분당 걸음" value="—" sub={<span className="te-tag">편하게 · 100 빠르게 · 130 아주 빠르게</span>} />}
    />
  );
}
