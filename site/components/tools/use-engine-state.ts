"use client";
// 새 도구(lib/tools-engine)의 값: 이 기기에 기억 + 주소에 공유할 칸(⑱-9). 순수 규칙은 lib/tools-engine/share.ts.
// share 에 없는 칸(몸무게 · 키 · 나이 · 심박)은 기기에만 두고 주소에 싣지 않는다.
import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeQueryNav } from "@/lib/query-nav";
import { readStoredState, shapeOf, shareQuery, startState, type ToolState } from "@/lib/tools-engine/share";

export const engineStorageKey = (slug: string) => `robom:tool:${slug}:v1`;

/** url = false: 다른 도구 쪽에 끼운 것(주소는 그 쪽 것이라 건드리지 않고 기기에만 기억). */
export function useEngineState<T extends ToolState>(slug: string, defaults: T, share: readonly (keyof T & string)[], { url = true }: { url?: boolean } = {}) {
  const first = useRef(defaults);
  const [values, setValues] = useState<T>(defaults);
  const loaded = useRef<T | null>(null);

  // 저장 효과를 읽기 효과보다 먼저: 처음 그릴 때는 아직 안 읽어서(loaded 없음) 기본값으로 덮지 않는다.
  useEffect(() => {
    if (!loaded.current || values === loaded.current) return;
    try { window.localStorage.setItem(engineStorageKey(slug), JSON.stringify(values)); } catch { /* 이번 화면에서만 */ }
    if (!url) return;
    const query = shareQuery(values, share);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, [values, slug, share, url]);

  useEffect(() => {
    const read = () => {
      let stored: Partial<T> = {};
      try { stored = readStoredState(window.localStorage.getItem(engineStorageKey(slug)), shapeOf(first.current)) as Partial<T>; } catch { /* 저장이 막힌 브라우저 */ }
      const start = startState(first.current, stored, url ? window.location.search : "", share);
      loaded.current = start;
      setValues(start);
    };
    read();
    // ? 만 다른 칸으로 뒤로·앞으로(틀이 막고 알려 줌, lib/query-nav · #279): 새로 읽기 대신 그 자리에서 기억 · 주소를 다시 읽는다.
    return url ? subscribeQueryNav(read) : undefined;
    // 처음 한 번만(기억 · 주소 읽기) + 뒤로·앞으로 때
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const set = useCallback((patch: Partial<T>) => setValues((old) => ({ ...old, ...patch })), []);
  const shareUrl = useCallback(() => { const query = shareQuery(values, share); return `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ""}`; }, [values, share]);
  return { values, set, shareUrl };
}
