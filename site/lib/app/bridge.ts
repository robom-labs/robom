// 로봄 앱 다리(앱 빌드 19c 에서 확인). 로봄 앱 웹 화면은 <html data-robom-app="1">(app/layout.tsx 인라인 스크립트, 앱도 같은 속성)과
// window.__ROBOM_APP__ = { v: 1, health: 1 } 을 단다. 앱은 robom.kr · https · 맨 위 창에서 온 메시지만 받는다(미리 보기 주소·iframe 은 답 없음).
// 헬스 커넥트: window.ReactNativeWebView.postMessage(JSON.stringify({ type: "robom:health", action })) →
// 답은 window 의 CustomEvent "robom:health"(detail = { action, status, connected, lastImportAt, found?, imported?, error? }).
// 앱은 한 번에 하나씩만 받는다: 기다리는 동안 다음 부름은 "busy", 30초 안에 답이 없으면 "timeout" 으로 풀린다.
// 브라우저 전용(React 없음) — 단위 시험이 가짜 window 로 부른다(tests/app-bridge.test.mjs).

export type HealthAction = "connect" | "import";
export type HealthStatus = "ready" | "needs-install" | "needs-update" | "unavailable";
export type HealthReply = {
  action: HealthAction;
  status: HealthStatus;
  connected: boolean;
  lastImportAt: string | number | null;
  found?: number;
  imported?: number;
  error?: string;
};
export type HealthResult = { ok: true; reply: HealthReply } | { ok: false; reason: "not-app" | "busy" | "timeout" };

export const HEALTH_EVENT = "robom:health";
export const HEALTH_TIMEOUT_MS = 30_000;

type BridgeWindow = {
  document?: { documentElement?: { dataset?: Record<string, string | undefined> } };
  ReactNativeWebView?: { postMessage: (message: string) => void };
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  removeEventListener: (type: string, listener: (event: Event) => void) => void;
};

const currentWindow = () => (typeof window === "undefined" ? undefined : (window as unknown as BridgeWindow));

/** 로봄 앱 웹 화면인가(첫 그림 전에 단 html data-robom-app). 서버·보통 브라우저는 false. */
export function isRobomApp(win: BridgeWindow | undefined = currentWindow()): boolean {
  return win?.document?.documentElement?.dataset?.robomApp === "1";
}

let pending = false;

/** 헬스 커넥트 연결(connect)·가져오기(import)를 앱에 부탁하고 답을 기다린다. 앱이 아니면 부르지 않는다. */
export function callHealth(action: HealthAction, { win = currentWindow(), timeoutMs = HEALTH_TIMEOUT_MS }: { win?: BridgeWindow; timeoutMs?: number } = {}): Promise<HealthResult> {
  if (!win || !isRobomApp(win) || typeof win.ReactNativeWebView?.postMessage !== "function") return Promise.resolve({ ok: false, reason: "not-app" });
  if (pending) return Promise.resolve({ ok: false, reason: "busy" });
  pending = true;
  return new Promise<HealthResult>((resolve) => {
    const finish = (result: HealthResult) => {
      pending = false;
      clearTimeout(timer);
      win.removeEventListener(HEALTH_EVENT, onReply);
      resolve(result);
    };
    function onReply(event: Event) {
      const detail = (event as CustomEvent<HealthReply | undefined>).detail;
      if (!detail || typeof detail !== "object" || (detail.action && detail.action !== action)) return;
      finish({ ok: true, reply: detail });
    }
    // 시간 재기를 먼저 건 뒤 답을 듣는다(finish 가 부르는 clearTimeout(timer) 보다 timer 가 늘 먼저 있다).
    const timer = setTimeout(() => finish({ ok: false, reason: "timeout" }), timeoutMs);
    win.addEventListener(HEALTH_EVENT, onReply);
    try {
      win.ReactNativeWebView!.postMessage(JSON.stringify({ type: HEALTH_EVENT, action }));
    } catch {
      finish({ ok: false, reason: "not-app" });
    }
  });
}

/** 답을 짧은 알림 글로. */
export function healthMessage(action: HealthAction, result: HealthResult): string {
  if (!result.ok) return result.reason === "busy" ? "앞의 요청을 처리 중이에요" : result.reason === "timeout" ? "앱이 답하지 않아요 · 다시 눌러 주세요" : "로봄 앱에서 할 수 있어요";
  const { reply } = result;
  if (reply.status === "needs-install") return "헬스 커넥트를 설치해 주세요";
  if (reply.status === "needs-update") return "헬스 커넥트를 업데이트해 주세요";
  if (reply.status === "unavailable") return "이 휴대폰은 헬스 커넥트를 쓸 수 없어요";
  if (reply.error) return action === "import" ? "가져오기 막힘 · 다시 눌러 주세요" : "연결 막힘 · 다시 눌러 주세요";
  if (action === "import") return reply.imported ? `${reply.imported}개 가져왔어요` : "새로 가져올 기록이 없어요";
  return reply.connected ? "헬스 커넥트 연결됨" : "연결 안 됨 · 권한을 허용해 주세요";
}
