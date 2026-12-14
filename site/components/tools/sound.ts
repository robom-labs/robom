"use client";
// 브라우저 소리(Web Audio, 코드로 만든 짧은 삑 — 소리 파일 없음). 누르는 동작 안에서 처음 켜야 함(브라우저 규칙).
// 진동은 되는 브라우저(안드로이드)만, 화면 켜 둠(Wake Lock)도 되는 곳만.

type Ctx = AudioContext;
let ctx: Ctx | null = null;

/** 누를 때 부른다(소리 잠금 풀기). 소리를 못 내는 브라우저면 false. */
export function unlockSound(): boolean {
  if (typeof window === "undefined") return false;
  const Make = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Make) return false;
  if (!ctx) ctx = new Make();
  if (ctx.state === "suspended") void ctx.resume();
  return true;
}

/** 삑 한 번. high = 높은 소리(시작 · 바뀜), 낮은 소리 = 세기. */
export function beep(kind: "tick" | "accent" | "start" | "end" = "tick", at?: number) {
  if (!ctx) return;
  const t = at ?? ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const freq = kind === "accent" ? 1320 : kind === "start" ? 880 : kind === "end" ? 660 : 990;
  const len = kind === "start" || kind === "end" ? 0.25 : 0.05;
  osc.type = kind === "tick" || kind === "accent" ? "square" : "sine";
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(kind === "tick" ? 0.25 : 0.4, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + len + 0.02);
}

export const soundNow = () => ctx?.currentTime ?? 0;

export function vibrate(pattern: number | number[]) {
  try { navigator.vibrate?.(pattern); } catch { /* 안 되는 브라우저 */ }
}

/** 화면 켜 둠. 놓을 때 부를 함수를 돌려줌. */
export async function keepAwake(): Promise<() => void> {
  try {
    const lock = await (navigator as unknown as { wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen");
    return () => { void lock?.release().catch(() => {}); };
  } catch { return () => {}; }
}

/** 케이던스 소리: 정해진 박자로 미리 예약해서 치기(setInterval 흔들림 없이). 멈출 함수를 돌려줌. */
export function startMetronome(bpm: number, accentEvery = 0): () => void {
  if (!ctx) return () => {};
  const gap = 60 / bpm;
  let next = ctx.currentTime + 0.05;
  let n = 0;
  const timer = window.setInterval(() => {
    if (!ctx) return;
    while (next < ctx.currentTime + 0.2) {
      beep(accentEvery && n % accentEvery === 0 ? "accent" : "tick", next);
      next += gap;
      n += 1;
    }
  }, 50);
  return () => window.clearInterval(timer);
}
