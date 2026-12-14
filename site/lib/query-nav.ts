// 같은 쪽에서 ? 만 다른 칸으로 뒤로·앞으로(popstate)를 화면이 스스로 다루는 길(v2 틀).
//
// 왜: vinext 앱 라우터는 popstate 마다 <경로>.rsc?… 를 받으러 간다. 정적 배포에는 .rsc 가 없어 404 → 쪽을 통째로 다시 읽는다.
// app/layout.tsx 의 HASH_NAV_GUARD 가 경로가 같고 ? 만 다른 popstate 를 라우터보다 먼저 막고, 대신
//   - 그 경로를 다루는 화면이 있으면(아래 표시) "robom:query-nav" 를 쏜다 → 화면이 주소를 다시 읽어 그 자리에서 바꾼다.
//   - 없으면 location.reload() — 지금까지와 같은 결과(새로 읽기)지만 .rsc 404 는 없다.
// 화면이 window 에 capture popstate 를 따로 붙여 먼저 막으려 하면 안 된다: Chromium 은 window 듣기를 capture 와 상관없이
// 붙인 차례대로 부르므로, 틀(먼저 붙음)이 화면보다 먼저 돈다(WebKit 만 capture 를 먼저 부른다). ? 를 바꾸는 화면은 이 파일의
// subscribeQueryNav 하나로만 다룬다.
//
// 쓰는 법: useSyncExternalStore(subscribeQueryNav, () => new URLSearchParams(location.search).get("x"), …) 처럼
// 주소를 읽는 화면의 subscribe 로 그대로 쓴다. 쪽이 떠 있는 동안 그 경로(pathname)에 "다룸" 표시가 붙는다.

export const QUERY_NAV_EVENT = "robom:query-nav";
/** window 위 표시: { [pathname]: 구독 수 }. layout 의 HASH_NAV_GUARD 가 이 이름을 그대로 읽는다. */
export const QUERY_NAV_MARK = "__robomQueryNav";

export type QueryNavDetail = {
  /** 새 칸의 history.state */
  state: unknown;
  /** 떠난 주소(경로+?+#) */
  from: string;
  /** 온 주소(경로+?+#) */
  to: string;
};

/** 시험에서 가짜 창을 넣을 수 있게 필요한 것만. */
export type QueryNavHost = {
  location: { pathname: string };
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  removeEventListener: (type: string, listener: (event: Event) => void) => void;
} & { [QUERY_NAV_MARK]?: Record<string, number> };

/** ? 만 바뀐 뒤로·앞으로를 듣는다. 돌려받은 함수로 그만 듣는다(표시도 뗌). */
export function subscribeQueryNav(onChange: (detail: QueryNavDetail) => void, host: QueryNavHost = globalThis as unknown as QueryNavHost): () => void {
  const path = host.location.pathname;
  const marks = (host[QUERY_NAV_MARK] ??= {});
  marks[path] = (marks[path] ?? 0) + 1;
  const listener = (event: Event) => onChange((event as CustomEvent<QueryNavDetail>).detail);
  host.addEventListener(QUERY_NAV_EVENT, listener);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    host.removeEventListener(QUERY_NAV_EVENT, listener);
    const left = (marks[path] ?? 1) - 1;
    if (left > 0) marks[path] = left;
    else delete marks[path];
  };
}
