// 화면 오류 알림: 쓰는 사람의 화면이 멈춘 것을 우리가 알게. 종류, 파일과 줄, 화면 이름, 화면 판, 기기 종류만 보낸다.
// 오류 글은 보내지 않는다(사람이 쓴 글이나 주소가 섞일 수 있음). 한 번 연 동안 다섯 가지까지. 서버가 꼴을 다시 본다(20261227093000).
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../auth/config";

export type UiError = { p_kind: string; p_place: string; p_screen: string; p_build: string; p_device: string };
const PLACE = /([a-z0-9_-]{1,40}(?:\.[a-z0-9]{1,16})?\.js)(?:\?[^:\s)]*)?:(\d{1,7})(?::(\d{1,7}))?/i;

/** 오류 → 보낼 것. 우리 파일에서 난 것이 아니면(브라우저 확장, 다른 곳의 글) null. */
export function uiErrorOf(error: unknown, at: { screen: string; build: string; device: string }, origin: string): UiError | null {
  const e = error as { name?: unknown; stack?: unknown } | null;
  const line = String(e?.stack ?? "").split("\n").find((row) => row.includes(`${origin}/`) && PLACE.test(row));
  const found = line ? PLACE.exec(line) : null;
  if (!found) return null;
  const kind = String(e?.name ?? "Error").replace(/[^A-Za-z]/g, "").slice(0, 40);
  return {
    p_kind: kind.length < 3 ? "Error" : kind, p_place: `${found[1].toLowerCase()}:${found[2]}${found[3] ? `:${found[3]}` : ""}`,
    p_screen: at.screen.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) || "none", p_build: at.build.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20) || "dev",
    p_device: ["phone", "tablet", "pc", "app"].includes(at.device) ? at.device : "pc",
  };
}

/** 오류를 듣는다. 보내는 일이 안 되어도 화면에는 아무 일도 없다. 돌려주는 것은 그만두기. */
export function watchUiErrors(where: () => { screen: string; build: string; device: string }, send = post, max = 5): () => void {
  const seen = new Set<string>();
  const take = (error: unknown) => {
    const row = uiErrorOf(error, where(), location.origin), key = row && `${row.p_kind} ${row.p_place}`;
    if (!row || !key || seen.has(key) || seen.size >= max) return;
    seen.add(key);
    send(row);
  };
  const onError = (event: ErrorEvent) => take(event.error), onReject = (event: PromiseRejectionEvent) => take(event.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onReject);
  return () => { window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onReject); };
}

function post(row: UiError) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
  void fetch(`${SUPABASE_URL}/rest/v1/rpc/report_ui_error`, {
    method: "POST", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY }, body: JSON.stringify(row),
  }).catch(() => {});
}
