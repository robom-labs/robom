"use client";
// 축하: 종이 꽃가루 1초(가벼운 2D). 훈련 완료·목표 달성·레벨업·첫 기록에만.
// 줄임 모드(움직임 줄이기·느린 기기·설정)면 꽃가루 없이 아무것도 그리지 않는다 — 글자 축하는 화면이 따로 보여 준다.
// 크게(big)는 하루 한 번만: claimBigCelebration() 이 오늘 처음일 때만 true.
import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "./motion";

export const CELEBRATE_STORAGE_KEY = "robom:celebrate:v1";

/** 오늘 처음 큰 축하면 true(그리고 기억). 저장이 막혀도 true. */
export function claimBigCelebration(now = new Date()): boolean {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  try {
    if (window.localStorage.getItem(CELEBRATE_STORAGE_KEY) === today) return false;
    window.localStorage.setItem(CELEBRATE_STORAGE_KEY, today);
  } catch { /* 저장이 막힌 브라우저 */ }
  return true;
}

const COLORS = ["var(--c-accent)", "var(--t-race)", "var(--t-easy)", "var(--t-lsd)", "var(--t-strength)", "var(--t-tempo)"];

/** 꽃가루 조각(같은 shot 이면 같은 모양). */
function makePieces(shot: number, big: boolean) {
  let seed = 7 + shot * 31;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  return Array.from({ length: big ? 46 : 22 }, (_, index) => ({
    key: index,
    left: `${Math.round(rnd() * 100)}%`,
    delay: `${Math.round(rnd() * 180)}ms`,
    drift: `${Math.round((rnd() - 0.5) * 120)}px`,
    spin: `${Math.round(rnd() * 540)}deg`,
    color: COLORS[index % COLORS.length],
    wide: rnd() > 0.5,
  }));
}

/** run 이 false → true 로 바뀔 때마다 한 번 터진다. 끝나면 onDone. */
export function Celebrate({ run, big = false, onDone }: { run: boolean; big?: boolean; onDone?: () => void }) {
  const reduce = useReducedMotion();
  const [prevRun, setPrevRun] = useState(false);
  const [shot, setShot] = useState(0);
  const [live, setLive] = useState(false);
  // 값이 바뀐 그 그리기에서 바로 맞춘다(효과 안에서 setState 하지 않음)
  if (run !== prevRun) {
    setPrevRun(run);
    if (run && !reduce) { setShot(shot + 1); setLive(true); }
  }

  useEffect(() => {
    if (!live) return;
    const timer = window.setTimeout(() => { setLive(false); onDone?.(); }, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 한 번 터질 때마다
  }, [live, shot]);

  useEffect(() => {
    if (run && reduce) onDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 줄임 모드면 바로 끝
  }, [run, reduce]);

  const pieces = useMemo(() => makePieces(shot, big), [shot, big]);

  if (!live) return null;
  return (
    <div className="ds-confetti" data-big={big || undefined} aria-hidden="true">
      {pieces.map((piece) => (
        <i key={piece.key} data-wide={piece.wide || undefined} style={{ left: piece.left, animationDelay: piece.delay, background: piece.color, ["--drift" as string]: piece.drift, ["--spin" as string]: piece.spin }} />
      ))}
    </div>
  );
}
