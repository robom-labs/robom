"use client";
// 도구 값: 이 브라우저에 기억 + 주소에 공유할 값(대개편 11b). 순수 규칙은 lib/tools/state.ts.
// sync=false(다른 화면에 끼운 작은 도구)면 주소는 건드리지 않고 기억만 한다.
import { useCallback, useEffect, useRef, useState } from "react";
import { decodeShare, encodeShare, readStored, startValues, toolStorageKey, type ToolValues } from "@/lib/tools/state";

export function useToolState<T extends ToolValues>(id: string, defaults: T, shareKeys: readonly (keyof T & string)[], options: { sync?: boolean; initial?: Partial<T> } = {}) {
  const { sync = true } = options;
  const first = useRef<{ defaults: T; initial: Partial<T> | undefined }>({ defaults, initial: options.initial });
  const [values, setValues] = useState<T>(() => startValues(defaults, (options.initial ?? {}) as ToolValues));
  const loaded = useRef<T | null>(null);

  // 저장 효과를 읽기 효과보다 먼저 둔다: 처음 그릴 때는 아직 읽기 전이라(loaded 없음) 기본값으로 주소·기억을 덮지 않는다.
  useEffect(() => {
    if (!loaded.current || values === loaded.current) return;
    try { window.localStorage.setItem(toolStorageKey(id), JSON.stringify(values)); } catch { /* 이번 화면에서만 */ }
    if (sync) {
      const url = `${window.location.pathname}${encodeShare(values, shareKeys)}${window.location.hash}`;
      window.history.replaceState(window.history.state, "", url);
    }
  }, [values, id, sync, shareKeys]);

  useEffect(() => {
    const { defaults: base, initial } = first.current;
    let stored: ToolValues = {};
    try { stored = readStored(window.localStorage.getItem(toolStorageKey(id)), Object.keys(base)); } catch { /* 저장이 막힌 브라우저 */ }
    const shared = sync ? decodeShare(window.location.search, shareKeys) : {};
    const start = startValues(base, stored, (initial ?? {}) as ToolValues, shared);
    loaded.current = start;
    setValues(start);
    // 처음 한 번만(주소·기억에서 읽기)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, sync]);

  const set = useCallback((patch: Partial<T>) => setValues((old) => ({ ...old, ...patch })), []);
  const shareUrl = useCallback(() => `${window.location.origin}${window.location.pathname}${encodeShare(values, shareKeys)}`, [values, shareKeys]);
  return { values, set, shareUrl };
}
