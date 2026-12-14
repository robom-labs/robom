"use client";
// 러닝 사전 머리의 [낱말 | 동작](시안 Kit ⑨). 낱말 = 지금 사전(서버에서 구운 목록 그대로), 동작 = 거르기 + 동작 카드(브라우저에서만 그림).
// 주소 끝 #moves 로 동작 칸을 바로 열어요(낱말 주제 탭의 #주소 조각과 겹치지 않는 이름).
import { lazy, Suspense, useSyncExternalStore, type ReactNode } from "react";

// 동작 칸(사전 133동작 · 그림)은 누를 때만 받아요 — 낱말 쪽을 가볍게.
const DictMoves = lazy(() => import("./DictMoves").then((mod) => ({ default: mod.DictMoves })));

const EVENT = "robom:dict-kind";
const MOVES_HASH = "#moves";
const read = () => window.location.hash === MOVES_HASH;
function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(EVENT, onChange);
  return () => { window.removeEventListener("hashchange", onChange); window.removeEventListener(EVENT, onChange); };
}
function go(moves: boolean) {
  const url = new URL(window.location.href);
  url.hash = moves ? MOVES_HASH : "";
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(EVENT));
}

export function DictKinds({ children }: { children: ReactNode }) {
  const moves = useSyncExternalStore(subscribe, read, () => false);
  return (
    <>
      <div className="ui-seg kt-kinds" role="group" aria-label="사전 종류">
        <button type="button" aria-pressed={!moves} onClick={() => go(false)}>낱말</button>
        <button type="button" aria-pressed={moves} onClick={() => go(true)}>동작</button>
      </div>
      <div hidden={moves}>{children}</div>
      {moves && <Suspense fallback={<p className="kt-wait" aria-busy="true" />}><DictMoves /></Suspense>}
    </>
  );
}
