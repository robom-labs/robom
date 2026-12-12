"use client";
// 움직이는 동작 그림(⑰ 차례대로 진행 화면 타이머 아래 작은 그림): 컷 → 컷을 천천히 오간다(컷에서 잠깐 멈춤).
// 움직임 줄이기 설정 · 화면 밖 · 탭 숨김이면 멈추고 첫 컷만 보인다. 그림 계산은 figure/draw.ts(정적 그림과 같은 틀).
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { moveById } from "@/data/moves";
import { drawTween } from "./figure/draw";
import { FIGURES } from "./figure/poses";
import { hasMovePhoto, movePhotoCount } from "./figure/photos";
import { FigureSvg, MovePhoto, figureOf, glowOf } from "./MoveFigure";

export type MoveFigureLoopProps = {
  id: string;
  /** 컷 하나에 머무는 + 다음 컷으로 가는 시간(ms). */
  beat?: number;
  /** 멈춤(쉬는 시간 · 일시 정지). */
  paused?: boolean;
  label?: string;
  decorative?: boolean;
  className?: string;
};

const HOLD = 0.38;

export default function MoveFigureLoop({ id, beat = 1600, paused, label, decorative, className }: MoveFigureLoopProps) {
  const fig = figureOf(id);
  const uid = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !fig || paused) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seen = true;
    let raf = 0;
    let start = 0;
    const n = hasMovePhoto(id) ? movePhotoCount(id) : FIGURES[id].cuts.length;
    const tick = (now: number) => {
      if (!start) start = now;
      const beats = (now - start) / beat;
      const k = Math.floor(beats);
      const local = beats - k;
      setT((k % n) + (local < HOLD ? 0 : (local - HOLD) / (1 - HOLD)));
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      start = 0;
      const go = seen && !still.matches && document.visibilityState === "visible";
      setLive(go);
      if (go) raf = requestAnimationFrame(tick);
      else setT(0);
    };
    const io = new IntersectionObserver((entries) => {
      seen = entries.some((e) => e.isIntersecting);
      sync();
    });
    io.observe(el);
    still.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      still.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [id, beat, paused, fig]);

  const drawn = useMemo(() => {
    if (!fig) return null;
    // 멈춰 있으면 첫 컷(작은 화살표 포함), 움직이면 컷 사이 그림(움직임이 보이니 화살표 없음).
    if (!live || paused) return fig.cuts[0];
    return drawTween(FIGURES[id], t, fig.frame, { glow: glowOf(id) });
  }, [fig, id, t, live, paused]);

  if (!fig || !drawn) return null;
  const name = decorative ? undefined : (label ?? `${moveById(id)?.name ?? id} 동작 그림`);
  if (hasMovePhoto(id)) {
    // 실사: 시작 · 중간 · 끝을 겹쳐 두고 차례로 보여 줌(멈춰 있으면 첫 장).
    const total = movePhotoCount(id);
    const on = live && !paused ? Math.floor(t) % total : 0;
    return (
      <div ref={ref} className={className ? `mf-loop mf-loop-photo ${className}` : "mf-loop mf-loop-photo"} role={name ? "img" : undefined} aria-label={name}>
        {Array.from({ length: total }, (_, k) => (
          <MovePhoto key={k} id={id} n={k + 1} eager={k === 0} className={k === on ? "is-on" : undefined} />
        ))}
      </div>
    );
  }
  return (
    <div ref={ref} className={className ? `mf-loop ${className}` : "mf-loop"}>
      <FigureSvg drawn={drawn} frame={fig.frame} uid={uid} label={name} />
    </div>
  );
}
