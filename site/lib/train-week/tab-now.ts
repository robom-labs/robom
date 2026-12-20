// 훈련 화면에서 지금 펼친 탭. 왼쪽 메뉴의 작은 칸(내 플랜 · 러닝 · 근력 · 프로그램)이 같이 움직이게 여기 하나만 둬요.
import type { Tab } from "./types";

let now: Tab | null = null;
const listeners = new Set<() => void>();

export const readTrainTab = (): Tab | null => now;
export const noTrainTab = (): Tab | null => null;

export function tellTrainTab(next: Tab | null) {
  if (now === next) return;
  now = next;
  listeners.forEach((listener) => listener());
}

export function subscribeTrainTab(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
