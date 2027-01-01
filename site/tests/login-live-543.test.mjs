// 로그인이 바로 걸리는지(PLAN_543). 전에는 앱이 열쇠를 넘기기 전에 한 번만 확인하고, 로그인해도 화면은 손님으로 남았다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const real = src("ui-src/real-b.js");

/** real-b.js 의 로그인 부분만 꺼내 가짜 창구로 돌린다. */
function rig({ app = null, delay = 0 } = {}) {
  const from = real.indexOf("let LN = 0;"), to = real.indexOf("};", real.indexOf("for (const f of BX.onWho) f();")) + 2;
  const from2 = real.indexOf("let LT = 0;"), to2 = real.indexOf("/** 나간 사람의 것이 되살아나지 않게");
  assert.ok(from > 0 && to > from && from2 > to && to2 > from2, "로그인 부분을 찾음");
  const asked = [], seen = [], now = { id: null };
  let put = null;
  const B = { auth: { who: () => new Promise((r) => { const w = { status: now.id ? "member" : "guest", id: now.id }; setTimeout(() => r(w), delay); }), on: (f) => { put = f; } } };
  const BX = { who: { status: "" }, onWho: [() => seen.push(BX.who.status)], app, post: (m) => asked.push(m.t), gone: 0 };
  const any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => "" : any), apply: () => any, has: () => true });
  const scope = new Proxy({ BX, B, none: () => {}, setTimeout, clearTimeout, Promise, document: any, S: {}, ME: {} }, { has: (_, k) => typeof k === "string", get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : k in globalThis ? globalThis[k] : any) });
  const login = new Function("scope", `with (scope) { ${real.slice(from, to)}\n${real.slice(from2, to2)}\nreturn login; }`)(scope);
  return { BX, asked, seen, login, change: (id) => { now.id = id; put(id); }, now };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("앱이 로그인을 나중에 넘겨도 화면이 바로 로그인된 모습으로 바뀐다", async () => {
  const t = rig({ app: { session: true } });
  await t.login();
  assert.equal(t.BX.who.status, "guest");
  t.change("a");
  await wait(120);
  assert.equal(t.BX.who.status, "member");
});

test("웹의 열쇠만 끝났으면 손님 화면을 번쩍이지 않고 앱에 새 열쇠를 달라고 한다", async () => {
  const t = rig({ app: { session: true } });
  t.change("a");
  await wait(120);
  t.change(null);
  await wait(120);
  assert.deepEqual(t.asked, ["ready"]);
  assert.equal(t.BX.who.status, "member");
  t.change("a");
  await wait(120);
  assert.equal(t.seen.includes("guest"), false);
});

test("같은 사람의 새 열쇠면 화면을 다시 그리지 않는다", async () => {
  const t = rig();
  t.change("a");
  await wait(120);
  const before = t.seen.length;
  t.change("a");
  await wait(120);
  assert.equal(t.seen.length, before);
});

test("앱에 이미 로그인돼 있으면 로그인 창보다 열쇠를 먼저 다시 받는다", () => {
  const go = real.slice(real.indexOf("BX.goLogin = "), real.indexOf("BX.goLogin = ") + 900);
  assert.ok(go.indexOf("askKey()") > 0 && go.indexOf("askKey()") < go.lastIndexOf('BX.post({ t: "login" })'));
});

test("출발선 장면은 앱과 같은 규칙, 그림 여덟 장이 다 있다", async () => {
  const code = src("lib/start-scene.ts");
  for (const s of ["winter", "spring", "summer", "autumn"]) for (const h of ["am", "pm"]) {
    assert.ok(code.includes(`${s}_${h}`));
    assert.ok(readFileSync(new URL(`../public/start/${s}_${h}.webp`, import.meta.url)).length < 160_000, `${s}_${h} 160KB 이하`);
  }
  const panel = src("components/auth/LoginPanel.tsx");
  assert.doesNotMatch(panel, /무료로 훈련 시작|로그인 없이 보기/);
});

test("네이버 앱 같은 앱 안에서 Google 을 누르면 같은 쪽을 Chrome 에서 연다", () => {
  const hook = src("components/auth/hooks.ts"), panel = src("components/auth/LoginPanel.tsx");
  const body = hook.slice(hook.indexOf("const here = "), hook.indexOf("}, () => \"\");", hook.indexOf("const here = ")));
  const url = new Function("window", body)({ location: { host: "robom.kr", pathname: "/login/", search: "?next=%2Fm%2F%23me" } });
  assert.match(url, /^intent:\/\/robom\.kr\/login\/\?next=%2Fm%2F%23me#Intent;scheme=https;package=com\.android\.chrome;/);
  assert.ok(url.includes(`S.browser_fallback_url=${encodeURIComponent("https://robom.kr/login/?next=%2Fm%2F%23me")}`));
  assert.match(panel, /provider\.key === "google" && inApp && chrome/);
});
