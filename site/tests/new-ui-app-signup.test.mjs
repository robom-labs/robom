// 앱에서 처음 로그인한 사람은 가입의 남은 쪽(약관, 나이 확인, 닉네임)으로 한 번만 간다. 다 마친 사람, 로그인 안 한 사람, 웹은 그대로다.
//   node --experimental-strip-types --test tests/new-ui-app-signup.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const src = readFileSync(new URL("../ui-src/real-b.js", import.meta.url), "utf8");
const from = src.indexOf("/** 가입이 덜 끝난 사람의 남은 쪽"), to = src.indexOf("// ── 나중에 받는 조각 ──");
assert.ok(from > 0 && from < to);
const { memberPageRedirect } = await import("../lib/auth/steps.ts");
const NEXT = memberPageRedirect({ termsOk: false, profileOk: false, quizOk: false, appSeen: false, deletionPending: false });

const world = ({ app = null, who, S = {}, live = false }) => {
  const g = { BX: { app, who, post: (m) => g.sent.push(m.t) }, S, save() {}, $: () => (live ? {} : null), location: { href: "", hash: "#me" }, sent: [], encodeURIComponent };
  vm.runInNewContext(`${src.slice(from, to)}\nauto = () => signGo(); go = () => BX.goLogin();`, g);
  return g;
};
const NEW = { status: "signup", id: "u1", next: NEXT, sure: true }, APP = { t: "init" };

test("앱: 처음 로그인하면 남은 쪽으로 한 번, 뒤로 나와도 다시 안 보낸다", () => {
  assert.match(NEXT, /^\/welcome\//);
  const w = world({ app: APP, who: NEW });
  w.auto();
  assert.equal(w.location.href, NEXT);
  const again = world({ app: APP, who: NEW, S: w.S });
  again.auto(); again.auto();
  assert.equal(again.location.href, "");
  again.go(); // 「가입 이어 하기」는 언제나
  assert.equal(again.location.href, NEXT);
  assert.deepEqual(again.sent, []);
  const other = world({ app: APP, who: { ...NEW, id: "u2" }, S: w.S });
  other.auto();
  assert.equal(other.location.href, NEXT, "다른 사람은 따로 센다");
});

test("앱: 다 마친 사람과 로그인 안 한 사람은 그대로, 달리는 중에는 안 보낸다", () => {
  for (const who of [{ status: "member", id: "u1", next: null }, { status: "guest", id: null, next: null }, { status: "", id: null }]) {
    const w = world({ app: APP, who });
    w.auto();
    assert.equal(w.location.href, "", who.status);
    w.go();
    assert.deepEqual(w.sent, ["login"], who.status);
    assert.equal(w.location.href, "");
  }
  const run = world({ app: APP, who: NEW, live: true });
  run.auto();
  assert.equal(run.location.href, "");
  assert.equal(run.S.sgn, undefined, "달리기가 끝나면 보낼 수 있게 적지 않는다");
});

test("앱: 서버에서 못 읽어 덜 마친 것으로 보이는 사람은 저절로 안 보낸다", () => {
  const w = world({ app: APP, who: { ...NEW, sure: false } });
  w.auto();
  assert.equal(w.location.href, "");
  assert.equal(w.S.sgn, undefined);
});

test("지우기를 신청한 계정은 앱의 계정 화면으로", () => {
  const w = world({ app: APP, who: { status: "signup", id: "u1", next: "/login/?e=deleted" } });
  w.auto(); w.go();
  assert.equal(w.location.href, "");
  assert.deepEqual(w.sent, ["login"]);
});

test("웹은 저절로 안 보내고, 누르면 전과 같은 곳으로", () => {
  const w = world({ who: NEW });
  w.auto();
  assert.equal(w.location.href, "");
  w.go();
  assert.equal(w.location.href, NEXT);
  const guest = world({ who: { status: "guest", id: null, next: null } });
  guest.go();
  assert.equal(guest.location.href, "/login/?next=%2Fm%2F%23me");
});
