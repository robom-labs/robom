// 옷차림 "챙길 것"(§57): 내가 더 적은 것과 오늘 챙겼다고 누른 것을 이 브라우저에만 기억한다(서버로 보내지 않음).
// 챙김 표시는 날마다 새로(날짜가 바뀌면 비움), 내가 적은 것은 지울 때까지 남는다.
import { useSyncExternalStore } from "react";

const KEY = "robom.carry.v1";
export type CarryState = { mine: string[]; day: string; done: string[] };
const EMPTY: CarryState = { mine: [], day: "", done: [] };

let memory: CarryState | null = null;
let cachedRaw: string | null = null;
const listeners = new Set<() => void>();

function read(): CarryState {
  if (memory) return memory;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cachedRaw && memory) return memory;
    cachedRaw = raw;
    const data = raw ? JSON.parse(raw) : null;
    memory = data && Array.isArray(data.mine) && Array.isArray(data.done)
      ? { mine: data.mine.filter((item: unknown) => typeof item === "string").slice(0, 30), day: String(data.day ?? ""), done: data.done.filter((item: unknown) => typeof item === "string") }
      : EMPTY;
  } catch {
    memory = EMPTY;
  }
  return memory;
}

function write(next: CarryState) {
  memory = next;
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 기억 못 해도 이번 방문 동안은 보인다 */ }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** 오늘(day) 기준 챙김 표시. 날짜가 다르면 챙김은 빈 채로 보인다. */
export function useCarry(day: string) {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY);
  const done = state.day === day ? state.done : [];
  return {
    mine: state.mine,
    done,
    toggle(item: string) {
      const now = read();
      const list = now.day === day ? now.done : [];
      write({ ...now, day, done: list.includes(item) ? list.filter((value) => value !== item) : [...list, item] });
    },
    add(item: string) {
      const text = item.trim().slice(0, 40);
      const now = read();
      if (!text || now.mine.includes(text)) return false;
      write({ ...now, mine: [...now.mine, text].slice(-30) });
      return true;
    },
    remove(item: string) {
      const now = read();
      write({ ...now, mine: now.mine.filter((value) => value !== item), done: now.done.filter((value) => value !== item) });
    },
  };
}
