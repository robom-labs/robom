// 로그인 문의 옛 주소 쪽 규칙(lib/login-gate): 밖에서 온 첫 쪽은 읽고, 안에서 누른 다음 쪽은 로그인. 함수와 <head> 스크립트를 같은 표로 돌린다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";
import vm from "node:vm";

register("./support/ts-resolve.mjs", import.meta.url);
const { GATE_LISTS, GATE_OPEN, gateStep, loginGateScript } = await import("../lib/login-gate.ts");
const PHONE = "Mozilla/5.0 (Linux; Android 17; SM-S931N) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";
const NAVER = "https://search.naver.com/", INSIDE = "https://robom.kr/places/busan/gwangalli-beach/";

function run(path, from, { userAgent = PHONE, signedIn = false, home = false } = {}) {
  const url = new URL(path, "https://robom.kr"), window = {};
  let to = null;
  const location = { origin: url.origin, pathname: url.pathname, search: url.search, hash: url.hash, replace: (next) => { to = next; } };
  vm.runInNewContext(loginGateScript("signedIn", home), { location, document: { referrer: from }, navigator: { userAgent }, window, signedIn, encodeURIComponent, JSON });
  const step = gateStep(url, from, userAgent, signedIn, home);
  assert.equal(to !== null, step === "login", `${path} ← ${from}: 스크립트와 함수가 다름`);
  return { step, to, stay: window.__robomStay === 1 };
}

test("검색, 카톡, 주소로 바로 온 사람은 그 쪽을 읽는다", () => {
  for (const from of [NAVER, "https://www.google.com/", "", "https://robom.kr.evil.com/"]) for (const path of ["/races/seoul-marathon/", "/places/seoul/", "/dict/tempo-run/", "/guide/what-to-wear/0/"]) assert.equal(run(path, from).step, "read");
  for (const path of GATE_LISTS) assert.deepEqual(run(path, NAVER), { step: "read", to: null, stay: true }, "목록은 새 화면으로 넘기지 않음");
});
test("로봄 안에서 누른 다음 쪽은 로그인으로, 돌아올 자리와 함께", () => {
  assert.equal(run("/races/seoul-marathon/?a=1#b", INSIDE).to, "/login/?next=%2Fraces%2Fseoul-marathon%2F%3Fa%3D1%23b");
  assert.equal(run("/places/", INSIDE).step, "login");
});
test("로그인한 사람, 로봇, 로봄 앱, 약관과 고객센터는 언제나 그대로", () => {
  assert.equal(run("/races/seoul-marathon/", INSIDE, { signedIn: true }).step, "pass");
  for (const userAgent of ["Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)", "Mozilla/5.0 (compatible; Googlebot/2.1)", `${PHONE} RobomApp/2.0`, "facebookexternalhit/1.1; kakaotalk-scrap/1.0"]) assert.equal(run("/dict/tempo-run/", INSIDE, { userAgent }).step, "pass");
  for (const open of GATE_OPEN) assert.equal(run(open, INSIDE).step, "pass");
  assert.equal(run("/today/", INSIDE, { home: true }).step, "pass", "첫 화면의 문은 새 화면이 연다");
  assert.equal(run("/dict/tempo-run/", "https://robom.kr/login/").step, "read", "로그인 화면에서 돌아온 길에 다시 막히지 않음");
});
test("꺼져 있으면 아무 쪽에도 끼우지 않는다", () => {
  assert.match(readFileSync(new URL("../worker/index.ts", import.meta.url), "utf8"), /const gate = LOGIN_GATE_ON \? loginGateScript\(/);
});
