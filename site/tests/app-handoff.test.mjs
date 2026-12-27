// 앱 → 웹 화면 로그인 넘기기(lib/auth/app-handoff.ts): 앱 UA · 이 사이트 · 맨 위 창일 때만 열림, 토큰 모양 검사,
// 실패는 조용히, 다른 사람으로 바뀌면 앞사람 것을 따로 둠, 토큰은 주소·console 에 안 남음.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const h = await import("../lib/auth/app-handoff.ts");

const APP_UA = "Mozilla/5.0 (Linux; Android 14; SM-S921N; wv) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 RobomApp/0.24.0";
const CHROME_UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const jwt = (sub) => `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub, role: "authenticated", exp: 4102444800 })}.c2lnbmF0dXJlLXNpZ25hdHVyZQ`;
const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
const good = (sub = U1) => ({ access_token: jwt(sub) });

function fakeWindow({ userAgent = APP_UA, origin = "https://robom.kr", top = "self" } = {}) {
  const events = [];
  const win = { navigator: { userAgent }, location: { origin, href: `${origin}/today/` }, dispatchEvent(event) { events.push(event.type); return true; } };
  win.top = top === "self" ? win : {};
  return { win, events };
}
function fakeBackend({ error = null, throws = false } = {}) {
  const calls = [];
  return { calls, kind: "supabase", async adoptAccessToken(token) { calls.push(token); if (throws) throw new Error("network"); return { error }; } };
}
function install({ win, backend = fakeBackend(), user = null, origins, room = true } = {}) {
  const log = { forgot: 0, refreshed: 0 };
  const close = h.installAppHandoff({
    win, origins, getBackend: async () => backend, currentUserId: () => user,
    setAside: async () => { log.forgot += 1; return room; }, refresh: async () => { log.refreshed += 1; },
  });
  return { close, log, backend };
}

test("열리는 곳: 앱 UA + robom.kr(www 포함) + 맨 위 창만", () => {
  const origins = h.handoffOrigins("");
  assert.deepEqual(origins, ["https://robom.kr", "https://www.robom.kr"]);
  assert.equal(h.handoffAllowed({ userAgent: APP_UA, origin: "https://robom.kr", isTop: true }, origins), true);
  assert.equal(h.handoffAllowed({ userAgent: APP_UA, origin: "https://www.robom.kr", isTop: true }, origins), true);
  assert.equal(h.handoffAllowed({ userAgent: CHROME_UA, origin: "https://robom.kr", isTop: true }, origins), false, "보통 브라우저");
  assert.equal(h.handoffAllowed({ userAgent: APP_UA, origin: "https://evil.example", isTop: true }, origins), false, "다른 사이트");
  assert.equal(h.handoffAllowed({ userAgent: APP_UA, origin: "https://robom.kr.evil.example", isTop: true }, origins), false, "비슷한 주소");
  assert.equal(h.handoffAllowed({ userAgent: APP_UA, origin: "http://robom.kr", isTop: true }, origins), false, "http");
  assert.equal(h.handoffAllowed({ userAgent: APP_UA, origin: "https://robom.kr", isTop: false }, origins), false, "iframe 안");
  assert.equal(h.handoffAllowed({ userAgent: "Mozilla/5.0 RobomApp/", origin: "https://robom.kr", isTop: true }, origins), false, "버전 없는 UA");
  assert.equal(h.handoffAllowed({ userAgent: "Mozilla/5.0 NotRobomApp/1.0", origin: "https://robom.kr", isTop: true }, origins), false, "다른 이름");
  // 미리 보기 빌드 주소는 https 만 더해짐
  assert.deepEqual(h.handoffOrigins(" https://next.robom.pages.dev/ , http://localhost:3000, javascript:alert(1)"), ["https://robom.kr", "https://www.robom.kr", "https://next.robom.pages.dev"]);
});

test("보통 브라우저 · 다른 사이트 · iframe 에는 함수가 아예 없음", () => {
  for (const place of [{ userAgent: CHROME_UA }, { origin: "https://evil.example" }, { top: "other" }]) {
    const { win, events } = fakeWindow(place);
    install({ win });
    assert.equal("robomAppHandoff" in win, false, JSON.stringify(place));
    assert.deepEqual(events, []);
  }
});

test("앱 안: 함수가 열리고 준비 신호 · 맞는 토큰이면 세션을 넣고 화면을 다시 읽음", async () => {
  const { win, events } = fakeWindow();
  const { close, log, backend } = install({ win });
  assert.equal(typeof win.robomAppHandoff, "function");
  assert.deepEqual(events, ["robom:app-handoff-ready"]);
  assert.equal(Object.keys(win).includes("robomAppHandoff"), false, "열거 안 됨");
  assert.throws(() => { "use strict"; win.robomAppHandoff = () => {}; }, TypeError, "바꿔 끼울 수 없음");
  assert.deepEqual(await win.robomAppHandoff(good()), { ok: true });
  assert.deepEqual(backend.calls, [jwt(U1)], "access_token 만 창구로");
  assert.equal(log.refreshed, 1);
  assert.equal(log.forgot, 0, "처음 로그인은 지울 것 없음");
  assert.equal(win.location.href, "https://robom.kr/today/", "주소에 토큰 없음");
  close();
  assert.equal("robomAppHandoff" in win, false, "닫으면 사라짐");
  // 두 번 열지 않음
  const again = fakeWindow();
  install({ win: again.win });
  const first = again.win.robomAppHandoff;
  install({ win: again.win });
  assert.equal(again.win.robomAppHandoff, first);
});

test("값 검사: 모양이 틀리면 서버에 보내지도 않고 조용히 실패", async () => {
  const { win } = fakeWindow();
  const { backend } = install({ win });
  for (const bad of [null, "token", [], {}, { token: jwt(U1) }, { ...good(), extra: 1 }, { access_token: 1 }, { access_token: "not.a.jwt" },
    { access_token: jwt(U1), refresh_token: "r3fr3sh-t0ken-abc" },   // 갱신 열쇠는 받지 않음
    { access_token: jwt("not-a-uuid") }, { access_token: `${b64({ alg: "HS256" })}.${b64({ role: "authenticated" })}.c2lnbmF0dXJlLXNpZw` },   // 사람 id 없음
    { access_token: `${jwt(U1)}x`.repeat(400) }]) {
    assert.deepEqual(await win.robomAppHandoff(bad), { ok: false, reason: "bad-input" }, JSON.stringify(bad)?.slice(0, 60));
  }
  assert.equal(backend.calls.length, 0);
});

test("서버가 거절 · 네트워크 오류 · 로그인 값 없는 빌드 → 조용히 실패(던지지 않음)", async () => {
  for (const [backend, reason] of [[fakeBackend({ error: { message: "invalid JWT" } }), "rejected"], [fakeBackend({ throws: true }), "rejected"], [null, "unavailable"], [{ kind: "mock" }, "unavailable"]]) {
    const { win } = fakeWindow();
    const { log } = install({ win, backend });
    assert.deepEqual(await win.robomAppHandoff(good()), { ok: false, reason });
    assert.equal(log.refreshed, 1, "화면 상태는 다시 읽음(손님 그대로)");
  }
});

test("다른 사람으로 바뀌면 앞사람 것을 먼저 따로 둠 · 같은 사람이면 그대로", async () => {
  const same = fakeWindow();
  const a = install({ win: same.win, user: U1 });
  await same.win.robomAppHandoff(good(U1));
  assert.equal(a.log.forgot, 0);
  const other = fakeWindow();
  const b = install({ win: other.win, user: U1 });
  await other.win.robomAppHandoff(good(U2));
  assert.equal(b.log.forgot, 1);
  // 자리가 없어 못 옮기면 그대로 두고 새 열쇠를 받지 않는다
  const tight = fakeWindow();
  const d = install({ win: tight.win, user: U1, room: false });
  assert.deepEqual(await tight.win.robomAppHandoff(good(U2)), { ok: false, reason: "rejected" });
  assert.equal(d.backend.calls.length, 0);
  assert.equal(h.tokenSubject(jwt(U2)), U2);
  assert.equal(h.tokenSubject("a.b.c"), null);
  // 사이트가 모르는 사람(손님)에서 로그인 → 지울 것 없음
  const guest = fakeWindow();
  const c = install({ win: guest.win, user: null });
  await guest.win.robomAppHandoff(good(U2));
  assert.equal(c.log.forgot, 0);
});

test("한 화면에서 20번까지 · 동시에 둘은 안 됨", async () => {
  const { win } = fakeWindow();
  let release;
  const slow = { kind: "supabase", calls: 0, adoptAccessToken() { this.calls += 1; return new Promise((resolve) => { release = () => resolve({ error: null }); }); } };
  install({ win, backend: slow });
  const first = win.robomAppHandoff(good());
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(await win.robomAppHandoff(good()), { ok: false, reason: "busy" });
  release();
  assert.deepEqual(await first, { ok: true });
  for (let i = 0; i < h.HANDOFF_MAX_CALLS - 2; i += 1) { const p = win.robomAppHandoff(good()); await new Promise((r) => setImmediate(r)); release(); await p; }
  assert.deepEqual(await win.robomAppHandoff(good()), { ok: false, reason: "too-many" });
  assert.equal(slow.calls, h.HANDOFF_MAX_CALLS - 1);
});

test("토큰을 console 에 남기지 않음 · 소스에 postMessage·주소 읽기 없음", async () => {
  const seen = [];
  const original = { log: console.log, warn: console.warn, error: console.error, info: console.info, debug: console.debug };
  for (const key of Object.keys(original)) console[key] = (...args) => seen.push(args.join(" "));
  try {
    const { win } = fakeWindow();
    install({ win, backend: fakeBackend({ throws: true }) });
    await win.robomAppHandoff(good());
    await win.robomAppHandoff({ access_token: "bad token" });
  } finally {
    Object.assign(console, original);
  }
  assert.deepEqual(seen, []);
  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("../lib/auth/app-handoff.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const word of ["postMessage", "addEventListener", "location.hash", "location.search", "location.href", "URLSearchParams", "console.", "localStorage", "sessionStorage", "refresh_token"]) {
    assert.equal(source.includes(word), false, `app-handoff.ts 에 ${word}`);
  }
});
