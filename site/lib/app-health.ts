// 워치 기록(헬스 커넥트) 다리 — 사이트 Sync ③ "불러오기" 줄이 쓰는 자료 층(화면 없음). 앱 방 계약(12/12, 앱 robom/site.ts)과 같은 모양.
//  웹 → 앱: window.ReactNativeWebView.postMessage(JSON.stringify({ type: "robom:health", action: "status" | "connect" | "import" }))
//           robom.kr(https) 맨 위 창 · 앱 안(window.__ROBOM_APP__?.health === 1)일 때만, 글은 200자 안.
//  앱 → 웹: window 의 "robom:health" 이벤트, detail = HealthReply(이름 · 숫자만 — 심박 · 길 · 앱 이름 없음).
//  불러온 기록 자체는 이 다리로 오지 않아요: 앱이 늘 쓰는 window.robomAppRecords(from/origin "watch", lib/records/app-inbox.ts)로 넣어요.
import { handoffOrigins } from "./auth/app-handoff";

export const HEALTH_TYPE = "robom:health";
export const HEALTH_EVENT = "robom:health";
export const HEALTH_ACTIONS = ["status", "connect", "import"] as const;
export const HEALTH_STATUSES = ["unavailable", "needs-install", "needs-update", "ready"] as const;
/** 앱 parseHealthRequest(글 200자) · healthReplyScript(찾은 운동 5개) 와 같은 한도. */
export const HEALTH_LIMITS = { message: 200, items: 5, count: 10_000, km: 100_000 } as const;

export type HealthAction = (typeof HEALTH_ACTIONS)[number];
export type HealthStatus = (typeof HEALTH_STATUSES)[number];
export type HealthFoundItem = { kind: "run" | "walk"; km: number; sec: number; date: string; startAt: number };
export type HealthReply = {
  action: HealthAction;
  /** unavailable = 줄 숨김 · needs-install / needs-update = [설치] · ready = 헬스 커넥트 있음 */
  status: HealthStatus;
  /** 읽기 권한(운동)을 받았는지 — ready 인데 false 면 [연결] */
  connected: boolean;
  /** 마지막으로 불러온 때(ms) · 없으면 null */
  lastImportAt: number | null;
  /** 아직 안 불러온 새 운동(연결됐을 때만) */
  found?: { count: number; km: number; items: HealthFoundItem[] };
  /** import: 이번에 불러온 것 */
  imported?: { count: number; km: number };
  /** busy = 앱이 하던 일이 있어 건너뜀 · failed = 헬스 커넥트를 읽지 못함 */
  error?: "busy" | "failed";
};

type Bridge = { postMessage: (data: string) => void };
export type HealthWindow = {
  top?: unknown;
  location?: { origin?: string };
  __ROBOM_APP__?: { health?: unknown } | null;
  ReactNativeWebView?: Bridge;
  addEventListener?: (type: string, fn: (event: Event) => void) => void;
  removeEventListener?: (type: string, fn: (event: Event) => void) => void;
};

const browserWindow = (): HealthWindow | undefined => (typeof window === "undefined" ? undefined : (window as unknown as HealthWindow));

/** 다리를 쓸 수 있나: 앱 안(health 1) + 이 사이트 주소 + 맨 위 창 + 웹뷰 postMessage 있음. false 면 Sync ③ 줄을 그리지 않아요. */
export function healthBridgeReady(win: HealthWindow | undefined = browserWindow(), origins = handoffOrigins()): boolean {
  if (!win || win.top !== win) return false;
  if (win.__ROBOM_APP__?.health !== 1) return false;
  if (!origins.includes(String(win.location?.origin ?? ""))) return false;
  return typeof win.ReactNativeWebView?.postMessage === "function";
}

/** 앱에 한 번 묻기. 보냈으면 true(답은 onHealthReply 로). 앱 밖 · 틀린 action 이면 아무것도 안 하고 false. */
export function requestHealth(action: HealthAction, win: HealthWindow | undefined = browserWindow(), origins = handoffOrigins()): boolean {
  if (!(HEALTH_ACTIONS as readonly string[]).includes(action) || !healthBridgeReady(win, origins)) return false;
  const text = JSON.stringify({ type: HEALTH_TYPE, action });
  if (text.length > HEALTH_LIMITS.message) return false;
  try {
    win!.ReactNativeWebView!.postMessage(text);
    return true;
  } catch {
    return false;
  }
}

const fin = (value: unknown, lo: number, hi: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= lo && value <= hi;
const obj = (value: unknown): Record<string, unknown> | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function countKm(value: unknown): { count: number; km: number } | null {
  const o = obj(value);
  if (!o || !fin(o.count, 0, HEALTH_LIMITS.count) || !Number.isInteger(o.count) || !fin(o.km, 0, HEALTH_LIMITS.km)) return null;
  return { count: o.count, km: o.km };
}

/** 앱 답 검사 → 받는 칸만 새로 담아요(모르는 칸 버림). 틀리면 null(화면은 그대로). */
export function parseHealthReply(detail: unknown): HealthReply | null {
  const d = obj(detail);
  if (!d) return null;
  if (!(HEALTH_ACTIONS as readonly unknown[]).includes(d.action) || !(HEALTH_STATUSES as readonly unknown[]).includes(d.status)) return null;
  if (typeof d.connected !== "boolean") return null;
  if (d.lastImportAt !== null && !fin(d.lastImportAt, 0, Number.MAX_SAFE_INTEGER)) return null;
  const reply: HealthReply = { action: d.action as HealthAction, status: d.status as HealthStatus, connected: d.connected, lastImportAt: d.lastImportAt as number | null };
  if (d.found !== undefined) {
    const head = countKm(d.found);
    const items = obj(d.found)?.items;
    if (!head || !Array.isArray(items) || items.length > HEALTH_LIMITS.items) return null;
    const list: HealthFoundItem[] = [];
    for (const raw of items) {
      const i = obj(raw);
      if (!i || (i.kind !== "run" && i.kind !== "walk") || !fin(i.km, 0, HEALTH_LIMITS.km) || !fin(i.sec, 0, 7 * 86_400) || typeof i.date !== "string" || !DATE.test(i.date) || !fin(i.startAt, 0, Number.MAX_SAFE_INTEGER)) return null;
      list.push({ kind: i.kind, km: i.km, sec: i.sec, date: i.date, startAt: i.startAt });
    }
    reply.found = { ...head, items: list };
  }
  if (d.imported !== undefined) {
    const imported = countKm(d.imported);
    if (!imported) return null;
    reply.imported = imported;
  }
  if (d.error !== undefined) {
    if (d.error !== "busy" && d.error !== "failed") return null;
    reply.error = d.error;
  }
  return reply;
}

/** 앱 답 듣기(맞는 답만 넘겨요). 돌려주는 함수 = 그만 듣기. */
export function onHealthReply(listener: (reply: HealthReply) => void, win: HealthWindow | undefined = browserWindow()): () => void {
  if (!win?.addEventListener) return () => {};
  const handle = (event: Event) => {
    const reply = parseHealthReply((event as CustomEvent).detail);
    if (reply) listener(reply);
  };
  win.addEventListener(HEALTH_EVENT, handle);
  return () => win.removeEventListener?.(HEALTH_EVENT, handle);
}
