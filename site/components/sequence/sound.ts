"use client";
// 차례대로 진행 소리(⑱-5): 코드로 만든 삑(Web Audio, 소리 파일 없음) · 브라우저 음성(speechSynthesis, 예비 안내) · 케이던스 소리 · 화면 꺼짐 막기.
// 진동은 없어요. 소리는 누르는 동작 안에서 처음 켜야 해요(브라우저 규칙) → unlock().
import type { Beep } from "./screen";

let ctx: AudioContext | null = null;

export function unlock(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const Make = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Make) return false;
    ctx ??= new Make();
    if (ctx.state === "suspended") void ctx.resume();
    return true;
  } catch {
    return false;
  }
}

export function beep(kind: Beep, at?: number) {
  if (!ctx) return;
  try {
    const t = at ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const freq = kind === "start" ? 880 : kind === "end" ? 660 : 990;
    const len = kind === "tick" ? 0.06 : 0.25;
    osc.type = kind === "tick" ? "square" : "sine";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(kind === "tick" ? 0.2 : 0.35, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len + 0.02);
  } catch {
    /* 소리를 못 내는 브라우저 */
  }
}

/** 한 번이라도 말했는지. 말한 적 없으면 hush 가 음성 엔진을 건드리지 않아요(어떤 브라우저는 처음 깨우는 데 몇 초 걸려 화면이 멈춤). */
let spoke = false;

/** 기계 음성(예비). 안 되는 브라우저면 조용히 넘어가요. */
export function say(text: string) {
  try {
    const synth = typeof window === "undefined" ? null : window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
    const line = new SpeechSynthesisUtterance(text);
    line.lang = "ko-KR";
    line.rate = 1.05;
    spoke = true;
    synth.speak(line);
  } catch {
    /* 음성 없음 */
  }
}

export function hush() {
  if (!spoke) return;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* 음성 없음 */
  }
}

/** 케이던스 소리: 박자를 미리 예약해서 치기. 멈출 함수를 돌려줘요. */
export function metronome(bpm: number): () => void {
  if (!ctx || typeof window === "undefined") return () => {};
  const gap = 60 / bpm;
  let next = ctx.currentTime + 0.05;
  const timer = window.setInterval(() => {
    if (!ctx) return;
    while (next < ctx.currentTime + 0.2) {
      beep("tick", next);
      next += gap;
    }
  }, 50);
  return () => window.clearInterval(timer);
}

type Lock = { release: () => Promise<void> };
/** 화면 꺼짐 막기(되는 브라우저만). 놓을 함수를 돌려줘요. */
export async function keepAwake(): Promise<() => void> {
  try {
    const nav = navigator as unknown as { wakeLock?: { request: (type: "screen") => Promise<Lock> } };
    const lock = await nav.wakeLock?.request("screen");
    return () => void lock?.release().catch(() => {});
  } catch {
    return () => {};
  }
}
