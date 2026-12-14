"use client";
// 창·시트 뒤로 = 닫기(v2 규칙 4 · MASTER_PLAN_V2 3-1). 창이 열리면 같은 주소로 history 한 칸을 쌓고,
// 뒤로(폰 뒤로 버튼·스와이프·브라우저 뒤로)를 누르면 쪽을 떠나지 않고 맨 위 창만 닫힌다.
// ✕·바깥 누름·Esc 로 닫으면 쌓은 칸을 되돌려(history.go(-n)) 뒤로 한 번에 이전 쪽으로 가게 한다.
//
// 쓰는 법(화면 묶음): 공용 Sheet(@/components/ui/ds)·Modal(@/components/ui)·셸 겹창은 이미 붙어 있다.
// 직접 만든 <dialog>·패널만 `useBackClose(open, () => setOpen(false))` 한 줄.
//
// 다른 것과 싸우지 않게:
// - app/layout.tsx 의 HASH_NAV_GUARD 가 주소(경로+?)가 같은 popstate 를 라우터보다 먼저 막는다(stopImmediatePropagation).
//   우리 칸은 주소가 같으므로 window popstate 로는 못 듣는다 → guard 가 막을 때 "robom:pop" 을 쏘고, 여기서 그것을 듣는다.
//   (guard 가 없는 곳 — 부품 갤러리·단위 시험 — 에서는 popstate 를 그대로 듣는다. 둘은 동시에 오지 않는다.)
//   경로가 같고 ? 만 다른 칸도 guard 가 막는다: 다루는 화면(lib/query-nav)이 있으면 "robom:pop" 도 쏘고, 없으면 쪽을 새로 읽는다.
// - 칸을 쌓을 때 지금 history.state(앱 라우터가 넣은 값)를 그대로 복사하고 표시(__robomLayer)만 더한다.
// - 같은 순간에 창 A 를 닫고 창 B 를 열면(전체 → 찾기 등) A 의 칸을 B 가 물려받는다(칸이 늘지도 줄지도 않음).
// - 앞으로 가기로 이미 닫힌 창의 칸(유령 칸)에 오면 곧바로 뒤로 되돌린다. 새로 읽은 쪽이 유령 칸에서 시작해도 같다.
// - 주소가 바뀐 뒤(화면 안 이동)에는 되돌리지 않는다 — 쪽을 떠나게 만들지 않는다.
// - 되돌리기(history.go)는 바로 끝나지 않는다(popstate 가 나중에 옴). 그 사이 새 창이 열리면(고르고 곧바로 다시 열기) 칸을 바로 쌓지 않고
//   기다렸다가 그 popstate 가 온 뒤에 쌓는다. 바로 쌓으면 늦게 온 되돌리기가 막 쌓은 칸을 지나쳐 새 창을 닫아 버린다(12/14 동네 고르기 e2e).
import { useEffect, useRef } from "react";

export const LAYER_MARK = "__robomLayer";
export const POP_EVENT = "robom:pop";

type Mark = { doc: string; depth: number };
type Layer = { close: () => void; alive: boolean; href: string };
type Pending = { timer: ReturnType<typeof setTimeout> | null };

/** 우리가 부른 history.go 의 popstate 를 이만큼 기다린다. 끝내 안 오면(이동이 끊김 등) 더 기다리지 않고 기다리던 창의 칸을 쌓는다. */
const BACK_WAIT_MS = 1500;

/** 시험에서 가짜 창을 넣을 수 있게 필요한 것만. */
export type BackHost = {
  history: Pick<History, "state" | "pushState" | "go">;
  location: { href: string };
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  removeEventListener: (type: string, listener: (event: Event) => void) => void;
  /** Navigation API(있으면): 다른 주소로 가는 이동을 미리 안다. */
  navigation?: { addEventListener: (type: string, listener: (event: Event) => void) => void; removeEventListener: (type: string, listener: (event: Event) => void) => void } | null;
};

function markOf(state: unknown): Mark | null {
  const mark = state && typeof state === "object" ? (state as Record<string, unknown>)[LAYER_MARK] : null;
  if (!mark || typeof mark !== "object") return null;
  const { doc, depth } = mark as Partial<Mark>;
  return typeof doc === "string" && typeof depth === "number" && depth > 0 ? { doc, depth } : null;
}

export type BackStack = {
  /** 창 하나를 연다(칸 하나). 돌려받은 함수 = ✕·바깥·Esc 로 닫혔을 때 부른다(뒤로로 닫혔으면 아무것도 안 함). */
  open: (close: () => void) => () => void;
  /** 지금 열린 창 수(시험·디버그). */
  depth: () => number;
  /** 듣기를 멈춘다(시험). */
  dispose: () => void;
};

export function createBackStack(host: BackHost, schedule: (run: () => void) => void = queueMicrotask): BackStack {
  const doc = Math.random().toString(36).slice(2, 10);
  const layers: Layer[] = [];
  let owed = 0; // ✕ 로 닫혀 아직 되돌리지 않은 칸 수(마이크로태스크에서 한꺼번에)
  let owedHref = ""; // 그 칸을 쌓을 때 주소
  let queued = false;

  // 부른 되돌리기 중 popstate 가 아직 안 온 것(오는 차례대로) · 그동안 열려 칸을 기다리는 창.
  const pending: Pending[] = [];
  const waiting: Layer[] = [];
  const back = (n: number) => {
    if (n <= 0) return;
    const entry: Pending = { timer: null };
    entry.timer = setTimeout(() => {
      const at = pending.indexOf(entry);
      if (at < 0) return;
      pending.splice(at, 1);
      settle();
    }, BACK_WAIT_MS);
    pending.push(entry);
    host.history.go(-n);
  };
  const answered = () => {
    const entry = pending.shift();
    if (entry?.timer != null) clearTimeout(entry.timer);
  };
  const pushLayer = (layer: Layer) => {
    const state = host.history.state;
    const base = state && typeof state === "object" ? state : {};
    host.history.pushState({ ...base, [LAYER_MARK]: { doc, depth: layers.length + 1 } }, "", host.location.href);
    layers.push(layer);
  };
  // 되돌리기가 다 끝났으면(오는 popstate · 갚을 칸 0) 기다리던 창의 칸을 이제 쌓는다. 떠나는 중이면 쌓지 않는다(이동을 끊지 않게).
  const settle = () => {
    if (pending.length || owed || queued || leaving) return;
    while (waiting.length) {
      const layer = waiting.shift()!;
      if (layer.alive) pushLayer(layer);
    }
  };
  const myDepth = (state: unknown) => { const mark = markOf(state); return mark && mark.doc === doc ? mark.depth : 0; };

  // 맨 위에 죽은 창(아래 창이 먼저 닫힘)이 있으면 그 칸도 같이 되돌린다.
  const trimDead = () => {
    while (layers.length && !layers[layers.length - 1].alive) {
      const layer = layers.pop()!;
      if (!owed) owedHref = layer.href;
      owed += 1;
    }
  };

  const flush = () => {
    queued = false;
    const n = owed;
    owed = 0;
    if (!n) { settle(); return; }
    // 창을 닫으며 다른 쪽으로 떠나는 중(location.assign · 링크 · 앱 라우터 이동)이면 되돌리지 않는다: history.go 가 그 이동을 끊는다
    // (12/11 #139 CI — 크루방 만들기 → 방으로 넘어가다 목록으로 되돌아감). 남은 칸은 유령 칸이 되어 뒤로 올 때 onPop 이 건너뛴다.
    if (leaving) { settle(); return; }
    // 지금 칸이 우리 칸이고 주소도 그대로일 때만 되돌린다(화면 안 이동으로 주소가 바뀌었으면 쪽을 떠나게 되므로 하지 않음).
    if (host.location.href !== owedHref || myDepth(host.history.state) !== layers.length + n) { settle(); return; }
    back(n);
  };

  const owe = () => {
    if (queued) return;
    queued = true;
    schedule(flush);
  };

  // 떠나는 중인지: beforeunload(문서 이동은 시작할 때 바로 옴) · navigate(Navigation API 가 있으면 다른 주소로 push/replace).
  // 이동이 취소되면(내려받기 등) 다음 작업 틈에 풀고, bfcache 로 돌아오면(pageshow) 푼다.
  let leaving = false;
  const markLeaving = () => { leaving = true; setTimeout(() => { leaving = false; settle(); }, 1500); };
  const onNavigate = (event: Event) => {
    const nav = event as Event & { navigationType?: string; destination?: { url?: string }; downloadRequest?: string | null };
    // 내려받기(a[download] · 그림 저장)도 navigate(push, blob 주소)로 오지만 쪽을 떠나지 않아요 → 떠남으로 보지 않음(12-12 #189).
    if (nav.downloadRequest != null) return;
    if ((nav.navigationType === "push" || nav.navigationType === "replace") && nav.destination?.url && nav.destination.url !== host.location.href) markLeaving();
  };
  const onShow = () => { leaving = false; };

  // 뒤로·앞으로로 칸이 바뀜: 새 칸의 깊이에 맞춘다.
  const onPop = (event: Event) => {
    answered();
    const state = (event as PopStateEvent).state ?? (event as CustomEvent).detail ?? host.history.state;
    const mark = markOf(state);
    if (mark && mark.doc !== doc) { back(mark.depth); return; } // 예전에 읽은 쪽의 유령 칸
    const depth = mark ? mark.depth : 0;
    if (depth > layers.length + owed) { back(depth - layers.length - owed); return; } // 앞으로 가기로 닫힌 창의 칸에 옴
    while (layers.length > depth) {
      const layer = layers.pop()!;
      if (layer.alive) { layer.alive = false; layer.close(); }
    }
    trimDead();
    if (owed) owe();
    settle();
  };

  host.addEventListener(POP_EVENT, onPop);
  host.addEventListener("popstate", onPop);
  host.addEventListener("beforeunload", markLeaving);
  host.addEventListener("pageshow", onShow);
  host.navigation?.addEventListener("navigate", onNavigate);

  // 새로 읽은 쪽이 예전 창의 칸에서 시작했으면(창을 연 채 새로 고침 등) 그 칸을 되돌린다.
  const start = markOf(host.history.state);
  if (start) back(start.depth);

  return {
    open(close) {
      const layer: Layer = { close, alive: true, href: host.location.href };
      if (pending.length) {
        waiting.push(layer); // 되돌리기가 아직 가는 중: 그 popstate 뒤에 칸을 쌓는다(settle).
      } else if (owed > 0) {
        owed -= 1; // 같은 순간 닫힌 창의 칸을 물려받는다(지금 칸이 그 칸).
        layers.push(layer);
      } else {
        pushLayer(layer);
      }
      return () => {
        if (!layer.alive) return; // 뒤로로 이미 닫힘
        layer.alive = false;
        const wait = waiting.indexOf(layer);
        if (wait >= 0) { waiting.splice(wait, 1); return; } // 칸을 쌓기 전에 닫힘: 되돌릴 칸 없음
        trimDead();
        if (owed) owe();
      };
    },
    depth: () => layers.filter((layer) => layer.alive).length + waiting.filter((layer) => layer.alive).length,
    dispose() {
      for (const entry of pending.splice(0)) if (entry.timer != null) clearTimeout(entry.timer);
      host.removeEventListener(POP_EVENT, onPop);
      host.removeEventListener("popstate", onPop);
      host.removeEventListener("beforeunload", markLeaving);
      host.removeEventListener("pageshow", onShow);
      host.navigation?.removeEventListener("navigate", onNavigate);
    },
  };
}

let shared: BackStack | null = null;
function sharedStack() {
  if (typeof window === "undefined") return null;
  shared ??= createBackStack(window as unknown as BackHost);
  return shared;
}

/** 창·시트·큰 창에 한 줄: 열려 있는 동안 history 한 칸, 뒤로 = onClose. enabled=false 면 쓰지 않음(이미 주소로 여닫는 창). */
export function useBackClose(open: boolean, onClose: () => void, enabled = true) {
  const latest = useRef(onClose);
  useEffect(() => { latest.current = onClose; });
  useEffect(() => { sharedStack(); }, []); // 처음 붙을 때 유령 칸 정리(창을 연 채 새로 고친 쪽)
  useEffect(() => {
    if (!open || !enabled) return;
    const stack = sharedStack();
    if (!stack) return;
    return stack.open(() => latest.current());
  }, [open, enabled]);
}
