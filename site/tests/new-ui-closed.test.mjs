// 정모와 톡이 닫혀 있는 동안(NEW_UI_MEET_ON = false): 새로 보내는 일이 하나도 없고, 이미 있는 톡방으로 가는 길은 있다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const { NEW_UI_MEET_ON } = await import("../lib/site.ts");
const { newUiTarget } = await import("../lib/new-ui.ts");
const { closed, oldRoom, planName } = await import("../ui-src/real-b-closed.js");
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/** 화면 파일의 전역 이름을 흉내 낸다. */
const world = (joined = {}) => {
  const said = [], sent = [], g = globalThis;
  g.A = Object.fromEntries(["join", "mkjm", "cjm", "newt", "rin", "t7j", "snd", "emo", "sk9", "rplus", "jed"].map((k) => [k, (...q) => sent.push([k, ...q])]));
  g.R = { meet: () => "", jm: () => "", room: () => "" };
  g.MT = { joined, t: "jm" };
  g.TKR = []; g.REAL = { qt: (s) => s }; g.FREE_ = {}; g.top_ = (t) => t; g.a = (...q) => q.join("|");
  g.JM = [{ i: 0, id: "x", day: "2026-12-30", t: "07:00", n: "아침 정모", km: 5, P: [360] }];
  g.Plan = { d: {}, saved: 0, mk: (k, _, m) => ({ k, m, u: "q1", n: "러닝" }), save() { this.saved++; } };
  g.toast = (t) => said.push(t);
  g.document = { documentElement: { classList: { add() {} } } };
  closed({ G: { k: "ok" }, redo() {}, wide: () => false, RI: new Map() });
  return { said, sent };
};

test("새 화면과 정모, 톡은 같은 값: 함께 켜고 함께 끈다", () => assert.equal(NEW_UI_MEET_ON, /const NEW_UI_DEFAULT: boolean = true;/.test(read("lib/site.ts"))));

test("새 화면을 열 때 정모와 톡도 같이 켠다: 새 화면만 켠 채로는 못 올린다", () => {
  const on = read("lib/site.ts").match(/const NEW_UI_DEFAULT: boolean = (true|false);/)[1] === "true";
  assert.ok(!on || NEW_UI_MEET_ON, "NEW_UI_DEFAULT 를 켜면 NEW_UI_MEET_ON 도 켜기");
});

test("닫힌 동안: 참가, 만들기, 톡 보내기를 불러도 서버로 안 가고 준비 중이라고 말한다", () => {
  const w = world();
  for (const k of Object.keys(A).filter((k) => k !== "jpl")) A[k](0);
  assert.deepEqual(w.sent, []);
  assert.equal(new Set(w.said).size, 1);
  assert.match(w.said[0], /준비 중/);
});

test("이미 참가한 정모는 취소할 수 있다", () => {
  const w = world({ 0: true });
  A.join(0);
  assert.deepEqual(w.sent, [["join", 0]]);
});

test("계획에 추가: 시각이 붙은 보통 러닝으로 들어가고, 다시 누르면 빠진다", () => {
  world();
  A.jpl(0);
  assert.deepEqual(Plan.d["2026-12-30"].map((x) => [x.n, x.m]), [["07:00 아침 정모", 30]]);
  assert.doesNotMatch(Plan.d["2026-12-30"][0].u, /^j-/, "참가한 정모로 세지 않는다");
  A.jpl(0);
  assert.deepEqual(Plan.d["2026-12-30"], []);
  assert.equal(planName({ t: "07:00", n: "가".repeat(60) }).length, 40);
});

test("이전 화면의 톡방 주소는 새 화면의 같은 방으로 넘어간다", () => {
  const u = new URL(oldRoom("a-b_c"), "https://robom.kr");
  assert.equal(u.searchParams.get("room"), "a-b_c");
  assert.equal(newUiTarget(u, "Mozilla/5.0"), "/m/#room=a-b_c");
});

test("만들기, 새 톡방, 톡방 찾기 단추는 어디서나 숨긴다", () => {
  const css = read("ui-src/real.css");
  for (const k of ["mkjm", "cjm|", "newt", "rin|", "t7j|", "t7m|"]) assert.ok(css.includes(`[data-a^="${k}"]`), k);
  assert.match(read("ui-src/real-b-meet.js"), /if \(!live\.meetOn\) closed\(/);
});
