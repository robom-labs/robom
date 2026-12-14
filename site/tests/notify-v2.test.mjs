// 웹 알림 서버 창구(lib/live/notify-v2.ts) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 부르는 서버 이름 · 인자 이름이 migration 정의와 맞는지 ② 구독 값 · 알림 종류 · 시각 검사가 서버와 같은지
// ③ 받은 줄 → 화면 모양 ④ 비밀키 · 금지 길이 없는지.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const n2 = await import("../lib/live/notify-v2.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");

const MIGRATIONS = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));
const SQL = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(MIGRATIONS + f, "utf8")).join("\n");
const PUSH_SQL = readFileSync(MIGRATIONS + "20261211100100_v2s_web_push.sql", "utf8");

function sqlParams(fn) {
  const re = new RegExp(`create or replace function public\\.${fn}\\s*\\(`, "gi");
  let last = -1;
  for (const m of SQL.matchAll(re)) last = m.index + m[0].length;
  assert.ok(last > 0, `migration 에 public.${fn} 없음`);
  let depth = 1, i = last;
  for (; i < SQL.length && depth > 0; i += 1) { if (SQL[i] === "(") depth += 1; else if (SQL[i] === ")") depth -= 1; }
  const inside = SQL.slice(last, i - 1).replace(/--[^\n]*/g, "");
  const parts = [];
  let d = 0, cur = "";
  for (const ch of inside) { if (ch === "(") d += 1; if (ch === ")") d -= 1; if (ch === "," && d === 0) { parts.push(cur); cur = ""; } else cur += ch; }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => { const name = p.trim().split(/\s+/)[0]; return { name, optional: /\bdefault\b/i.test(p) }; });
}
function fakeDb(answers = {}) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args = {}) { calls.push({ fn, args }); const a = answers[fn]; return typeof a === "function" ? a(args) : a ?? { data: null, error: null }; },
    async query() { throw new Error("query 를 쓰면 안 됨"); },
    async insert() { throw new Error("insert 를 쓰면 안 됨"); },
    listen() { return () => {}; },
  };
}
const TOKEN = "qa:APA91b" + "x".repeat(140);
const KEYS = { endpoint: "https://fcm.googleapis.com/fcm/send/qa-0123456789abcdef", p256dh: "B" + "A".repeat(86), auth: "k".repeat(22) };

test("부르는 함수 이름 · 인자 이름이 migration 정의와 맞음(필수 인자 빠짐 0)", async () => {
  const db = fakeDb();
  await n2.pushSubscribe(db, KEYS, { topics: ["meetup_eve", "good_time"], userAgent: "Mozilla/5.0" });
  await n2.pushUnsubscribe(db, KEYS);
  await n2.getNotifyPrefs(db, KEYS.endpoint);
  await n2.setNotifyPrefs(db, { good_time: true, goodTimeHour: 6 });
  await n2.appPushRegister(db, TOKEN, { appVersion: "0.24.0", topics: ["race_open"] });
  await n2.appPushUnregister(db, TOKEN);
  const used = new Set(db.calls.map((c) => c.fn));
  for (const fn of ["push_subscribe", "push_unsubscribe", "get_notify_prefs", "set_notify_prefs", "app_push_register", "app_push_unregister"]) assert.ok(used.has(fn), `${fn} 을 부름`);
  for (const { fn, args } of db.calls) {
    const params = sqlParams(fn);
    const names = new Set(params.map((p) => p.name));
    for (const key of Object.keys(args)) assert.ok(names.has(key), `${fn}: 인자 ${key} 가 SQL 에 없음`);
    for (const p of params) if (!p.optional) assert.ok(p.name in args, `${fn}: 필수 인자 ${p.name} 빠짐`);
  }
});

test("알림 종류 · 손님 알림 · 한 줄 · 시각이 서버와 같음", () => {
  assert.match(PUSH_SQL, /check \(topic in \('good_time', 'race_open', 'meetup_eve', 'dong_meetup', 'premium_open'\)\)/);
  assert.deepEqual([...n2.NOTIFY_TOPICS].sort(), ["dong_meetup", "good_time", "meetup_eve", "premium_open", "race_open"]);
  assert.match(PUSH_SQL, /guest_topics <@ array\['premium_open'\]::text\[\]/);
  assert.deepEqual([...n2.GUEST_TOPICS], ["premium_open"]);
  for (const code of ["PUSH_INVALID", "PUSH_TOPIC", "GUEST_TOPIC", "PUSH_RATE_LIMIT", "PUSH_LIMIT", "APP_PUSH_INVALID"]) {
    assert.ok(PUSH_SQL.includes(`'${code}', '${n2.NOTIFY_TEXT[code]}'`), `${code} 한 줄이 서버와 같음`);
  }
  assert.ok(PUSH_SQL.includes(`'INVALID_INPUT', '${n2.NOTIFY_TEXT.HOUR}'`));
  assert.match(PUSH_SQL, /good_time_hour between 5 and 21/);
  assert.match(PUSH_SQL, /if n >= 10 then perform runningbom_private\.fail\('PUSH_LIMIT'/);
  assert.equal(n2.NOTIFY_LIMITS.devicesMax, 10);
  for (const h of [5, 21]) assert.equal(n2.notifyHourProblem(h), null, `${h}시 통과`);
  for (const h of [4, 22, 6.5]) assert.equal(n2.notifyHourProblem(h)?.code, "INVALID_INPUT", `${h}시 막힘`);
  assert.equal(n2.notifyHourProblem(null), null);
  assert.match(PUSH_SQL, /'notify\.web_push_enqueue', false/, "쌓기 스위치 기본 꺼짐");
  assert.match(PUSH_SQL, /'notify\.app_push_enqueue', false/, "앱 쌓기 스위치 기본 꺼짐");
  assert.match(PUSH_SQL, /"outbox_days":null,"stale_days":null,"fail_limit":null/, "정리 기간 빈 값");
});

test("구독 값: 알려진 푸시 서비스(https)만 · 키 모양 · 서버 검사와 같은 주소", () => {
  for (const ok of [KEYS.endpoint, "https://web.push.apple.com/QA-apple-0123456789abcdef", "https://updates.push.services.mozilla.com/wpush/v2/qa-0123456789",
                    "https://wns2-pn1p.notify.windows.com/w/?token=qa-0123456789"]) assert.equal(n2.pushEndpointOk(ok), true, ok);
  for (const bad of ["http://fcm.googleapis.com/fcm/send/0123456789abcdef", "https://evil.example.com/push/0123456789abcdef0123", "https://fcm.googleapis.com.evil.io/x/0123456789abcdef",
                     "https://fcm.googleapis.com/", "https://fcm.googleapis.com/fcm/send/a b c d e f g h", ""]) assert.equal(n2.pushEndpointOk(bad), false, bad);
  // 서버 정규식과 같은 주소 목록인지
  assert.ok(PUSH_SQL.includes("fcm\\.googleapis\\.com|android\\.googleapis\\.com|updates\\.push\\.services\\.mozilla\\.com|([a-z0-9-]+\\.)*push\\.apple\\.com|([a-z0-9-]+\\.)*notify\\.windows\\.com"));
  assert.deepEqual(n2.pushKeysOf({ endpoint: KEYS.endpoint, keys: { p256dh: KEYS.p256dh, auth: KEYS.auth } }), KEYS);
  assert.equal(n2.pushKeysOf({ endpoint: KEYS.endpoint, keys: { p256dh: "short", auth: KEYS.auth } }), null);
  assert.equal(n2.pushKeysOf({ endpoint: KEYS.endpoint, keys: { p256dh: KEYS.p256dh, auth: "k" } }), null);
  assert.equal(n2.pushKeysOf(null), null);
});

test("공개키 → 바이트 · 이 브라우저에서 되는지(아이폰은 홈 화면에 추가한 때만)", () => {
  const raw = new Uint8Array(65); raw[0] = 4; for (let i = 1; i < 65; i += 1) raw[i] = i;
  const b64url = Buffer.from(raw).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  assert.deepEqual([...n2.vapidKeyBytes(b64url)], [...raw]);
  const bad = new Uint8Array(65); bad[0] = 3;
  assert.equal(n2.vapidKeyBytes(Buffer.from(bad).toString("base64url")), null, "0x04 로 시작해야");
  assert.equal(n2.vapidKeyBytes(""), null);
  assert.equal(n2.vapidKeyBytes(undefined), null);
  const env = { serviceWorker: true, pushManager: true, notification: true, ios: false, standalone: false };
  assert.equal(n2.pushSupport(env), "ok");
  assert.equal(n2.pushSupport({ ...env, ios: true }), "ios_home_screen");
  assert.equal(n2.pushSupport({ ...env, ios: true, standalone: true }), "ok");
  assert.equal(n2.pushSupport({ ...env, pushManager: false }), "unsupported");
});

test("구독: 걸리면 서버를 안 부름 · 손님은 프리미엄 오픈만 · 회원 고르기 · 돌려받은 값", async () => {
  const db = fakeDb({ [LIVE_RPC.pushSubscribe]: (args) => ({ data: { subscribed: true, guest: false, topics: args.p_topics ?? ["premium_open"] }, error: null }) });
  assert.equal((await n2.pushSubscribe(db, { ...KEYS, endpoint: "https://evil.example.com/0123456789abcdef0123456789" })).error.code, "PUSH_INVALID");
  assert.equal((await n2.pushSubscribe(db, KEYS, { topics: ["lottery"] })).error.code, "PUSH_TOPIC");
  assert.equal((await n2.pushSubscribe(db, KEYS, { guest: true, topics: ["meetup_eve"] })).error.code, "GUEST_TOPIC");
  assert.equal((await n2.pushSubscribe(db, KEYS, { guest: true, topics: [] })).error.code, "GUEST_TOPIC");
  assert.equal(db.calls.length, 0, "서버 안 부름");
  const got = await n2.pushSubscribe(db, KEYS, { topics: ["race_open", "meetup_eve", "meetup_eve"], userAgent: "x".repeat(300) });
  assert.deepEqual(got.data, { guest: false, topics: ["meetup_eve", "race_open"] });
  assert.deepEqual(db.calls[0].args.p_topics, ["race_open", "meetup_eve"], "겹침 없앰");
  assert.equal(db.calls[0].args.p_user_agent.length, 120);
  await n2.pushSubscribe(db, KEYS, { guest: true });
  assert.equal(db.calls[1].args.p_topics, null, "손님 빈 값 = 서버가 프리미엄 오픈");
  const err = fakeDb({ [LIVE_RPC.pushSubscribe]: { data: null, error: { message: "PUSH_LIMIT", hint: "알림 받는 기기는 10개까지", code: "P0001" } } });
  assert.equal((await n2.pushSubscribe(err, KEYS)).error.text, "알림 받는 기기는 10개까지");
});

test("끊기 · 고르기 읽기/바꾸기: undefined 는 그대로 · 시각 null = 빈 값(0) · 줄 → 화면 모양", async () => {
  const db = fakeDb({
    [LIVE_RPC.pushUnsubscribe]: { data: true, error: null },
    [LIVE_RPC.notifyPrefs]: { data: { prefs: { good_time: true, race_open: false, meetup_eve: true, dong_meetup: false, premium_open: false, good_time_hour: 6 }, devices: 2, this_device: true, switch_on: false }, error: null },
    [LIVE_RPC.setNotifyPrefs]: { data: { good_time: false, race_open: false, meetup_eve: false, dong_meetup: true, premium_open: false, good_time_hour: null }, error: null },
  });
  assert.equal((await n2.pushUnsubscribe(db, { endpoint: KEYS.endpoint, auth: "" })).data, true);
  assert.deepEqual(db.calls[0].args, { p_endpoint: KEYS.endpoint, p_auth: null });
  assert.deepEqual((await n2.getNotifyPrefs(db)).data, {
    prefs: { good_time: true, race_open: false, meetup_eve: true, dong_meetup: false, premium_open: false, goodTimeHour: 6 }, devices: 2, thisDevice: true, appDevices: 0, switchOn: false, appSwitchOn: false });
  assert.equal(db.calls[1].args.p_endpoint, null);
  await n2.setNotifyPrefs(db, { dong_meetup: true });
  assert.deepEqual(db.calls[2].args, { p_good_time: null, p_race_open: null, p_meetup_eve: null, p_dong_meetup: true, p_premium_open: null, p_good_time_hour: null });
  await n2.setNotifyPrefs(db, { goodTimeHour: null });
  assert.equal(db.calls[3].args.p_good_time_hour, 0);
  const n = db.calls.length;
  assert.equal((await n2.setNotifyPrefs(db, { goodTimeHour: 22 })).error.code, "INVALID_INPUT");
  assert.equal(db.calls.length, n);
  assert.deepEqual(n2.toNotifyPrefs(null), { good_time: false, race_open: false, meetup_eve: false, dong_meetup: false, premium_open: false, goodTimeHour: null });
});

test("앱 기기(FCM 토큰): 서버와 같은 규칙 · 걸리면 서버 안 부름 · 고르기는 웹과 같은 표 · 보낼 줄 채널 2개", async () => {
  assert.match(PUSH_SQL, /char_length\(token\) between 100 and 4096 and token ~ '\^\[A-Za-z0-9_:-\]\+\$'/);
  assert.match(PUSH_SQL, /check \(channel in \('web', 'app'\)\)/);
  assert.match(PUSH_SQL, /grant execute on function public\.app_push_register\(text, text, text, text\[\]\) to authenticated;/, "회원만(손님 없음)");
  assert.doesNotMatch(PUSH_SQL, /app_push_register[^;]*to anon/);
  assert.equal(n2.fcmTokenOk("a".repeat(100)), true, "경계 100");
  assert.equal(n2.fcmTokenOk("a".repeat(4096)), true, "경계 4096");
  for (const bad of ["a".repeat(99), "a".repeat(4097), "qa/" + "x".repeat(120), "qa " + "x".repeat(120), null, undefined]) assert.equal(n2.fcmTokenOk(bad), false, String(bad).slice(0, 10));
  const db = fakeDb({ [LIVE_RPC.appPushRegister]: (args) => ({ data: { registered: true, topics: args.p_topics ?? ["premium_open"] }, error: null }),
                      [LIVE_RPC.appPushUnregister]: { data: true, error: null } });
  assert.equal((await n2.appPushRegister(db, "short")).error.code, "APP_PUSH_INVALID");
  assert.equal((await n2.appPushRegister(db, TOKEN, { appVersion: "1.0 beta" })).error.code, "APP_PUSH_INVALID");
  assert.equal((await n2.appPushRegister(db, TOKEN, { topics: ["lottery"] })).error.code, "PUSH_TOPIC");
  assert.equal((await n2.appPushUnregister(db, "")).error.code, "APP_PUSH_INVALID");
  assert.equal(db.calls.length, 0, "서버 안 부름");
  assert.deepEqual((await n2.appPushRegister(db, TOKEN, { topics: ["race_open", "meetup_eve", "race_open"] })).data, { topics: ["meetup_eve", "race_open"] });
  assert.deepEqual(db.calls[0].args, { p_token: TOKEN, p_platform: "android", p_app_version: null, p_topics: ["race_open", "meetup_eve"] });
  await n2.appPushRegister(db, TOKEN);
  assert.equal(db.calls[1].args.p_topics, null, "안 주면 고르기 그대로");
  assert.equal((await n2.appPushUnregister(db, TOKEN)).data, true);
});

test("비밀키 · 금지 길이 없음(저장소 · 이 파일 · migration)", () => {
  const src = readFileSync(fileURLToPath(new URL("../lib/live/notify-v2.ts", import.meta.url)), "utf8").replace(/\/\/[^\n]*/g, "");
  for (const bad of [/\.insert\(/, /\.query\(/, /service_role/i, /location\./, /localStorage/, /console\./, /VAPID_PRIVATE/i, /privateKey/, /private_key/i, /FCM_SERVER_KEY/i]) assert.doesNotMatch(src, bad);
  // migration 에 개인키 모양(base64url 43자 하나만 있는 값) · private 키 이름이 값으로 없음
  assert.doesNotMatch(PUSH_SQL, /vapid[_a-z]*\s*[:=]\s*'[A-Za-z0-9_-]{40,}/i);
  assert.doesNotMatch(PUSH_SQL, /BEGIN (EC |RSA )?PRIVATE KEY/);
  assert.doesNotMatch(PUSH_SQL, /"private_key"|service_account/i, "FCM 서비스 계정 값 없음");
});
