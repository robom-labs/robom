// 톡 사진 지우기 일꾼(Supabase Edge Function · Deno). 아직 올리지 않음. 켜는 차례는 20261227091000 migration 머리글.
// DB 가 한 번 쓰는 표를 만들어 부른다. 로그인 확인 없이 열리므로(verify_jwt=false) 표가 맞지 않으면 아무 일도 안 한다.
import { createClient } from "npm:@supabase/supabase-js@2";
import { work } from "./work.ts";

const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const body = await request.json().catch(() => null);
  const { status, removed, failed } = await work({
    rpc: async (name, args) => await client.rpc(name, args),
    remove: async (bucket, paths) => await client.storage.from(bucket).remove(paths),
  }, body?.capability);
  return Response.json({ removed, failed }, { status });
});
