// 로봄 앱 다리(lib/app/bridge.ts): 메시지 모양, 앱이 아니면 안 부름, 한 번에 하나, 30초 시간 초과, 답 → 짧은 알림 글.
// 가짜 window(EventTarget + dataset + ReactNativeWebView)로 부른다. 앱 안 버튼이 무엇으로 바뀌었는지도 소스로 본다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test, { mock } from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const b = await import("../lib/app/bridge.ts");

function fakeWindow({ app = true, bridge = true } = {}) {
  const target = new EventTarget();
  const sent = [];
  const win = {
    document: { documentElement: { dataset: app ? { robomApp: "1" } : {} } },
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    reply: (detail) => target.dispatchEvent(new CustomEvent(b.HEALTH_EVENT, { detail })),
    sent,
  };
  if (bridge) win.ReactNativeWebView = { postMessage: (message) => sent.push(message) };
  return win;
}
const READY = { status: "ready", connected: true, lastImportAt: null };

test("isRobomApp: html data-robom-app=\"1\" 일 때만", () => {
  assert.equal(b.isRobomApp(fakeWindow()), true);
  assert.equal(b.isRobomApp(fakeWindow({ app: false })), false);
  assert.equal(b.isRobomApp(undefined), false);
  assert.equal(b.isRobomApp(), false, "node(창 없음)");
});

test("메시지 모양: {type:\"robom:health\", action} 문자열 하나, 답 오면 풀림", async () => {
  const win = fakeWindow();
  const wait = b.callHealth("connect", { win });
  assert.deepEqual(win.sent.map((m) => JSON.parse(m)), [{ type: "robom:health", action: "connect" }]);
  assert.equal(typeof win.sent[0], "string");
  win.reply({ action: "connect", ...READY });
  assert.deepEqual(await wait, { ok: true, reply: { action: "connect", ...READY } });

  const imp = b.callHealth("import", { win });
  assert.deepEqual(JSON.parse(win.sent[1]), { type: "robom:health", action: "import" });
  win.reply({ action: "connect", ...READY }); // 다른 action 답은 무시
  win.reply({ action: "import", ...READY, found: 4, imported: 3 });
  const got = await imp;
  assert.equal(got.ok && got.reply.imported, 3);
});

test("앱이 아니면(속성 없음·다리 없음) 부르지 않는다", async () => {
  for (const win of [fakeWindow({ app: false }), fakeWindow({ bridge: false })]) {
    assert.deepEqual(await b.callHealth("connect", { win }), { ok: false, reason: "not-app" });
    assert.equal(win.sent.length, 0);
  }
  assert.deepEqual(await b.callHealth("connect"), { ok: false, reason: "not-app" }, "창 없음");
});

test("한 번에 하나: 기다리는 동안 다음 부름은 busy(보내지 않음), 30초 지나면 timeout 으로 풀림", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    assert.equal(b.HEALTH_TIMEOUT_MS, 30_000);
    const win = fakeWindow();
    const first = b.callHealth("connect", { win });
    assert.deepEqual(await b.callHealth("import", { win }), { ok: false, reason: "busy" });
    assert.equal(win.sent.length, 1);
    mock.timers.tick(29_999);
    let done = false;
    first.then(() => { done = true; });
    await Promise.resolve();
    assert.equal(done, false, "30초 전에는 기다림");
    mock.timers.tick(1);
    assert.deepEqual(await first, { ok: false, reason: "timeout" });
    win.reply({ action: "connect", ...READY }); // 늦은 답은 아무 일 없음(듣기 끝)
    const again = b.callHealth("connect", { win });
    assert.equal(win.sent.length, 2, "풀린 뒤 다시 부를 수 있음");
    win.reply({ action: "connect", ...READY });
    assert.equal((await again).ok, true);
  } finally {
    mock.timers.reset();
  }
});

test("답 → 짧은 알림 글", () => {
  const r = (reply) => ({ ok: true, reply: { action: "connect", connected: false, lastImportAt: null, ...reply } });
  assert.equal(b.healthMessage("connect", r({ status: "ready", connected: true })), "헬스 커넥트 연결됨");
  assert.equal(b.healthMessage("connect", r({ status: "ready" })), "연결 안 됨 · 권한을 허용해 주세요");
  assert.equal(b.healthMessage("import", r({ status: "ready", connected: true, imported: 3 })), "3개 가져왔어요");
  assert.equal(b.healthMessage("import", r({ status: "ready", connected: true, imported: 0 })), "새로 가져올 기록이 없어요");
  assert.equal(b.healthMessage("connect", r({ status: "needs-install" })), "헬스 커넥트를 설치해 주세요");
  assert.equal(b.healthMessage("connect", r({ status: "needs-update" })), "헬스 커넥트를 업데이트해 주세요");
  assert.equal(b.healthMessage("connect", r({ status: "unavailable" })), "이 휴대폰은 헬스 커넥트를 쓸 수 없어요");
  assert.equal(b.healthMessage("import", r({ status: "ready", error: "x" })), "가져오기 막힘 · 다시 눌러 주세요");
  assert.equal(b.healthMessage("connect", { ok: false, reason: "timeout" }), "앱이 답하지 않아요 · 다시 눌러 주세요");
  assert.equal(b.healthMessage("connect", { ok: false, reason: "busy" }), "앞의 요청을 처리 중이에요");
});

test("앱 안 버튼: 워치 연결은 다리, 계정 고치기는 /account/, 내보내기는 통째로 빼기 · 보통 브라우저는 QR 그대로", () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  const btn = read("components/app/HealthButton.tsx");
  assert.match(btn, /useSyncExternalStore\(noop, \(\) => isRobomApp\(\), \(\) => false\)/, "서버·하이드레이션은 false(QR 그대로)");
  assert.match(btn, /disabled=\{busy\}/);
  const conn = read("components/insights/ConnectList.tsx");
  assert.match(conn, /<HealthButton action="import"[^>]*>지금 가져오기</);
  assert.match(conn, /<HealthButton action="connect"[^>]*>헬스 커넥트 연결</);
  assert.match(conn, /else actions = on \? null : <button[^>]*onClick=\{\(\) => onQr\("갤럭시 워치 · 삼성 헬스 연결"/);
  const st = read("components/settings/SettingsScreen.tsx");
  assert.match(st, /href="\/account\/">내 계정에서 고치기</);
  assert.match(st, /: <button[^\n]*openQr\("앱에서 프로필 고치기"/);
  assert.match(st, /\{!app && <Panel k="export"/);
  assert.match(st, /const sections = app \? SECTIONS\.filter\(\(section\) => section\.key !== "export"\) : SECTIONS;/);
  assert.match(st, /const hash = app && rawHash === "export" \? "" : rawHash;/);
});
