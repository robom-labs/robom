import assert from "node:assert/strict";
import test from "node:test";
import { CAP_KB, gzipBytes, judge, limitKb, pickScripts } from "../scripts/check-first-js.mjs";

test("상한: 바닥선이 없으면 700, 있으면 그 값", () => {
  assert.equal(limitKb(null), CAP_KB);
  assert.equal(limitKb({ limitKb: 812 }), 812);
  assert.equal(limitKb({ limitKb: "x" }), CAP_KB);
});

test("판정: 상한 이하 통과 · 넘으면 실패", () => {
  assert.equal(judge(700 * 1024, { limitKb: 700 }).ok, true);
  assert.equal(judge(700 * 1024 + 200, { limitKb: 700 }).ok, false);
  assert.equal(judge(800 * 1024, { limitKb: 812 }).ok, true);
});

test("바닥선은 내려가기만 · 700 아래로는 안 내림", () => {
  assert.equal(judge(760 * 1024, { limitKb: 812 }).lower, 760);
  assert.equal(judge(400 * 1024, { limitKb: 812 }).lower, 700);
  assert.equal(judge(400 * 1024, { limitKb: 700 }).lower, null);
  assert.equal(judge(900 * 1024, { limitKb: 812 }).lower, null);
});

test("같은 출처 스크립트만 · 같은 주소는 한 번", () => {
  const o = "http://127.0.0.1:4198";
  const picked = pickScripts([
    { url: `${o}/assets/a.js`, type: "script" },
    { url: `${o}/assets/a.js`, type: "script" },
    { url: `${o}/assets/b.mjs`, type: "fetch" },
    { url: `${o}/assets/c.css`, type: "stylesheet" },
    { url: "https://oapi.map.naver.com/x.js", type: "script" },
    { url: `${o}/data/x.json`, type: "fetch" },
  ], o);
  assert.deepEqual(picked.map((r) => new URL(r.url).pathname), ["/assets/a.js", "/assets/b.mjs"]);
});

test("gzip 크기는 원본보다 작음(반복 글)", () => {
  const body = Buffer.from("export const a = 1;\n".repeat(500));
  assert.ok(gzipBytes(body) < body.length / 10);
});
