/** 로봄 통합 홈페이지의 Cloudflare Worker 진입점. */
import handler from "vinext/server/app-router-entry";
import { SIGNED_IN, SIGNED_IN_HOME_SCRIPT } from "../components/auth/SessionHint";
import { GATE_LISTS, loginGateScript } from "../lib/login-gate";
import { NEW_UI_PC_TALK, NEW_UI_ROUTES, newUiScript } from "../lib/new-ui";
import { LOGIN_GATE_ON, NEW_UI_ON, NEW_UI_PC_ON } from "../lib/site";

// Cloudflare 의 Fetcher 형(@cloudflare/workers-types)을 들이지 않고 쓰는 부분만 적는다(형 검사 typecheck 통과용).
interface Fetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

interface Env {
  ASSETS: Fetcher;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// 사이트 전역에 보안 헤더가 하나도 없어(worker는 단순 passthrough), 회장이 앱을 받는 핵심 경로인
// /get/[id]가 clickjacking(투명 iframe으로 설치 버튼 위 덮기)에 노출돼 있었다. script-src/style-src
// 같은 앱 내부 렌더링에 영향을 줄 수 있는 CSP 세부 지시문은 이 샌드박스에서 실제 배포 검증이 불가능해
// 손대지 않고, 프레이밍만 막는 안전한 헤더(어떤 페이지 렌더링도 깨지지 않음)만 추가한다.
function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Frame-Options", "DENY");
  headers.set("Content-Security-Policy", "frame-ancestors 'none'");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// 로그인했던 브라우저가 "/" 에 오면 그리기 전에 /today/ 로(회원 깜빡임 막기). React 는 스타일(<link data-precedence>)을
// 머리 맨 앞으로 끌어올려 JSX 로는 그보다 앞에 둘 수 없다 → 스타일을 기다리지 않게 <head> 바로 뒤에 끼운다(12/11 #157).
// 정적 배포(prerender)도 이 워커로 그리므로 같은 HTML 이 된다. 세션 값은 읽지 않고 "있나"만 본다.
const HEAD_OPEN = "<head>";
export const withSignedInHome = (response: Response) => withHeadScripts(response, [SIGNED_IN_HOME_SCRIPT]);
/** <head> 바로 뒤에 짧은 스크립트를 끼운다(스타일을 기다리지 않게). */
export function withHeadScripts(response: Response, scripts: readonly string[]): Response {
  if (!response.body || !(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let pending = "";
  let done = false;
  const body = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      if (done) { controller.enqueue(chunk); return; }
      pending += decoder.decode(chunk, { stream: true });
      const at = pending.indexOf(HEAD_OPEN);
      if (at < 0) { if (pending.length > 4096) { controller.enqueue(encoder.encode(pending)); pending = ""; done = true; } return; }
      const cut = at + HEAD_OPEN.length;
      controller.enqueue(encoder.encode(`${pending.slice(0, cut)}${scripts.map((code) => `<script>${code}</script>`).join("")}${pending.slice(cut)}`));
      pending = "";
      done = true;
    },
    flush(controller) {
      const rest = pending + decoder.decode();
      if (rest) controller.enqueue(encoder.encode(rest));
    },
  }));
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const response = await handler.fetch(request, env, ctx);
    const { pathname } = new URL(request.url), path = pathname.endsWith("/") ? pathname : `${pathname}/`;
    // 새 화면을 켜면(NEW_UI_ON) 첫 화면 여덟 곳에 넘김 스크립트를 더한다. 회원 넘김과 함께 있으면 뒤의 것(새 화면)이 이긴다.
    // 로그인 문(LOGIN_GATE_ON)은 그보다 앞: 밖에서 온 사람은 그 쪽을 읽고, 안에서 누른 다음 쪽은 로그인으로(lib/login-gate).
    const gate = LOGIN_GATE_ON ? loginGateScript(SIGNED_IN, Object.hasOwn(NEW_UI_ROUTES, path) && !(GATE_LISTS as readonly string[]).includes(path)) : "";
    const scripts = [
      ...(gate ? [gate] : []),
      ...(pathname === "/" ? [SIGNED_IN_HOME_SCRIPT] : []),
      ...(NEW_UI_ON && (Object.hasOwn(NEW_UI_ROUTES, path) || (NEW_UI_PC_ON && path === NEW_UI_PC_TALK)) ? [newUiScript(NEW_UI_PC_ON)] : []),
    ];
    return withSecurityHeaders(scripts.length ? withHeadScripts(response, scripts) : response);
  },
};

export default worker;
