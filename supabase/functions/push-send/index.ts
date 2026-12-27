// 폰 알림 일꾼(Supabase Edge Function · Deno). 아직 올리지 않음. 켜는 차례는 20261227094000 migration 머리글.
// 로그인 확인 없이 열리므로(verify_jwt=false) DB 가 만든 한 번 쓰는 표가 맞지 않으면 아무 일도 안 한다.
// 비밀 칸 FCM_SERVICE_ACCOUNT = Firebase 서비스 계정 JSON 글 그대로. 저장소, DB, 기록 어디에도 두지 않는다.
import { createClient } from "npm:@supabase/supabase-js@2";
import { messageOf, resultOf, work } from "./work.ts";

const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const b64 = (data: string | Uint8Array) => btoa(typeof data === "string" ? unescape(encodeURIComponent(data)) : String.fromCharCode(...data)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** 서비스 계정으로 한 시간짜리 표를 받는다. */
async function access(account: { client_email: string; private_key: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const head = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(JSON.stringify({ iss: account.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }))}`;
  const der = Uint8Array.from(atob(account.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sign = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head)));
  const got = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${b64(sign)}` }) });
  if (!got.ok) throw new Error("token");
  return (await got.json()).access_token;
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const body = await request.json().catch(() => null);
  let ready: Promise<{ token: string; project: string }> | null = null;
  const open = () => (ready ??= (async () => { const account = JSON.parse(Deno.env.get("FCM_SERVICE_ACCOUNT")!); return { token: await access(account), project: account.project_id }; })());
  const { status, ...count } = await work({ rpc: async (name, args) => await client.rpc(name, args) }, async (row) => {
    const { token, project } = await open();
    const got = await fetch(`https://fcm.googleapis.com/v1/projects/${project}/messages:send`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(messageOf(row)) });
    const problem = got.ok ? null : await got.json().catch(() => null);
    return resultOf(got.status, problem?.error?.details?.find((item: { errorCode?: string }) => item.errorCode)?.errorCode ?? "");
  }, body?.capability);
  return Response.json(count, { status });
});
