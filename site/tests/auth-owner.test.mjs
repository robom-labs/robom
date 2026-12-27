// 로그아웃 없이 다른 계정으로 로그인해도 앞사람의 기록과 훈련을 지우지 않는다(lib/auth/owner.ts · session.ts settleOwner).
// 따로 두고, 돌아오면 되돌리고, 자리가 없으면 아무것도 안 바꾸고 로그인을 멈추고, 사람이 로그아웃한 때만 그 사람 것을 지운다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

class Area {
  map = new Map(); room = Infinity; dieAt = Infinity; writes = 0;
  get length() { return this.map.size; }
  key(index) { return [...this.map.keys()][index] ?? null; }
  getItem(key) { return this.map.get(key) ?? null; }
  setItem(key, value) {
    if ((this.writes += 1) >= this.dieAt) throw new Error("꺼짐");
    const used = [...this.map].reduce((sum, [k, v]) => sum + (k === key ? 0 : k.length + v.length), 0);
    if (used + key.length + String(value).length > this.room) throw new DOMException("full", "QuotaExceededError");
    this.map.set(key, String(value));
  }
  removeItem(key) { this.map.delete(key); }
  clear() { this.map.clear(); }
}

const target = new EventTarget();
let reloads = 0, sent = [];
globalThis.window = Object.assign(target, {
  localStorage: new Area(), sessionStorage: new Area(),
  location: { origin: "http://localhost", href: "http://localhost/", pathname: "/today/", search: "", reload() { reloads += 1; }, assign(url) { sent.push(url); } },
  navigator: { userAgent: "node" }, __robomAuthMock: { signedIn: true },
  setTimeout: globalThis.setTimeout,
});
const { settle, setAside, OWNER_KEY, KEPT_PREFIX } = await import("../lib/auth/owner.ts");
const { currentSession, forgetThisBrowser, signOut } = await import("../lib/auth/session.ts");
const { getAuthBackend } = await import("../lib/auth/backend.ts");
const backend = await getAuthBackend();
const local = window.localStorage, tab = window.sessionStorage;
let who = null;
backend.getUser = async () => (who ? { id: who, provider: "kakao" } : null);
backend.signOut = async () => { who = null; };
const as = async (id) => { who = id; return currentSession(); };

const LOG = "robom:log:v1", PLAN = "robom:plan:v2";
const runs = (...list) => JSON.stringify({ v: 1, runs: list.map(([id, km]) => ({ id, km })) });
const total = () => JSON.parse(local.getItem(LOG) ?? '{"runs":[]}').runs.reduce((sum, run) => sum + run.km, 0);
const fresh = () => { local.clear(); tab.clear(); local.room = tab.room = Infinity; reloads = 0; sent = []; };
const dump = (area) => JSON.stringify([...area.map].sort());

test("카카오 → 풀림 → 구글 → 다시 카카오: 기록 수 · 거리 합 · 훈련이 그대로 · 구글 쪽은 빈 화면에서 시작하고 그것도 따로 남는다", async () => {
  fresh();
  local.setItem(LOG, runs(["a1", 5], ["a2", 10.5])); // 손님 때 적은 것은 처음 로그인한 사람 것
  await as("kakao");
  local.setItem(PLAN, "카카오 훈련"); local.setItem("robom:ui:v1", "카카오 화면"); tab.setItem("robom:board-draft:v1", "카카오 글");
  local.setItem("robom:theme:v1", "동트는 산"); local.setItem("robom-auth", "열쇠");
  const mine = local.getItem(LOG);
  await as(null); // 풀림
  assert.equal(local.getItem(LOG), mine);
  assert.equal(reloads, 0);

  await as("google");
  for (const key of [LOG, PLAN, "robom:ui:v1"]) assert.equal(local.getItem(key), null, `앞사람 것이 비침: ${key}`);
  assert.equal(tab.getItem("robom:board-draft:v1"), null);
  assert.deepEqual([local.getItem("robom:theme:v1"), local.getItem("robom-auth")], ["동트는 산", "열쇠"]);
  assert.equal(local.getItem(OWNER_KEY), "google");
  assert.equal(reloads, 1, "열린 화면을 새로 연다");
  local.setItem(LOG, runs(["g1", 3]));

  await as("kakao");
  assert.equal(local.getItem(LOG), mine);
  assert.equal(total(), 15.5);
  assert.deepEqual([local.getItem(PLAN), local.getItem("robom:ui:v1"), tab.getItem("robom:board-draft:v1")], ["카카오 훈련", "카카오 화면", "카카오 글"]);
  assert.equal(local.getItem(`${KEPT_PREFIX}kakao`), null);

  await as("google");
  assert.equal(total(), 3);
});

test("로그아웃 · 탈퇴: 그 사람 것과 그 사람의 따로 둔 칸만 지운다. 다른 회원의 칸은 남는다", async () => {
  for (const all of [false, true]) {
    fresh();
    local.setItem(LOG, runs(["a", 5])); await as("kakao"); await as("google");
    local.setItem(LOG, runs(["g", 3])); local.setItem(`${KEPT_PREFIX}google`, "낡은 것");
    if (all) { forgetThisBrowser(true); await as(null); } else await signOut();
    assert.deepEqual([local.getItem(LOG), local.getItem(OWNER_KEY), local.getItem(`${KEPT_PREFIX}google`)], [null, null, null]);
    // 손님이 한 번 뛰고 카카오로 돌아옴: 둘 다 있다
    local.setItem(LOG, runs(["s", 2]));
    await as("kakao");
    assert.equal(total(), 7);
  }
});

test("자리가 없으면 아무것도 안 바꾸고 로그인을 멈춘다", async () => {
  fresh();
  local.setItem(LOG, runs(["a", 5])); local.setItem(PLAN, "x".repeat(4000));
  await as("kakao");
  const before = dump(local);
  local.room = 4500;
  const state = await as("google");
  assert.equal(state.status, "signed-out");
  assert.equal(dump(local), before);
  assert.deepEqual(sent, ["/login/?e=full"]);
  assert.equal((await as("kakao")).status, "signed-in");
  assert.equal(total(), 5);
});

test("어디서 꺼져도 잃지 않는다: 쓰기마다 한 번씩 끊어 보고, 다음에 누가 들어와도 카카오 것은 카카오에게 그대로", () => {
  const mine = (key) => key.startsWith("robom:") && key !== OWNER_KEY && !key.startsWith(KEPT_PREFIX) && key !== "robom:theme:v1";
  for (const [first, next] of [["google", "kakao"], ["google", "google"], ["google", "third"]]) for (let at = 1; at < 24; at += 1) {
    const l = new Area(), t = new Area();
    const go = (user) => settle({ local: l, tab: t, mine }, user);
    go("google"); l.setItem(LOG, runs(["g", 3])); go("kakao"); l.setItem(LOG, runs(["a", 5], ["b", 6])); l.setItem(PLAN, "카카오"); l.setItem("robom:days:v1", "{}");
    l.writes = 0; l.dieAt = at;
    try { go(first); } catch { /* 꺼짐 */ }
    l.dieAt = Infinity;
    go(next); go("kakao");
    assert.deepEqual(JSON.parse(l.getItem(LOG)).runs.map((run) => run.id), ["a", "b"], `${first} 로 옮기다 ${at}번째에서 꺼지고 ${next}`);
    assert.equal(l.getItem(PLAN), "카카오");
    go("google");
    assert.deepEqual(JSON.parse(l.getItem(LOG)).runs.map((run) => run.id), ["g"], `구글 것: ${at}`);
  }
});

test("다른 탭: 이 탭에만 둔 앞사람 글은 앞사람 칸으로 가고 새 사람에게 안 보인다", () => {
  const mine = (key) => key.startsWith("robom:") && key !== OWNER_KEY && !key.startsWith(KEPT_PREFIX);
  const l = new Area(), one = new Area(), two = new Area();
  settle({ local: l, tab: one, mine }, "kakao"); settle({ local: l, tab: two, mine }, "kakao");
  l.setItem(PLAN, "카카오"); two.setItem("robom:board-draft:v1", "둘째 탭 글");
  assert.equal(settle({ local: l, tab: one, mine }, "google"), "changed");
  assert.equal(settle({ local: l, tab: two, mine }, "google"), "changed", "둘째 탭도 새로 열어야 한다");
  assert.equal(two.getItem("robom:board-draft:v1"), null);
  assert.equal(settle({ local: l, tab: two, mine }, "google"), "same");
  settle({ local: l, tab: one, mine }, "kakao");
  assert.equal(one.getItem("robom:board-draft:v1"), "둘째 탭 글");
  assert.equal(setAside({ local: l, tab: one, mine }), true);
  assert.equal(l.getItem(PLAN), null);
  // 치우다 꺼진 뒤에 앱이 계정을 바꿔도 온전한 칸을 남은 것으로 덮지 않는다
  settle({ local: l, tab: one, mine }, "kakao"); setAside({ local: l, tab: one, mine });
  l.setItem(OWNER_KEY, "-kakao"); l.setItem("robom:days:v1", "치우다 남은 것");
  assert.equal(setAside({ local: l, tab: one, mine }), true);
  settle({ local: l, tab: one, mine }, "kakao");
  assert.deepEqual([l.getItem(PLAN), l.getItem("robom:days:v1")], ["카카오", null]);
  // 누구 것인지 적을 자리도 없으면 로그인을 멈춘다
  const tiny = new Area(); tiny.setItem(LOG, runs(["s", 1])); tiny.room = 60;
  assert.equal(settle({ local: tiny, tab: new Area(), mine }, "kakao"), "full");
});
