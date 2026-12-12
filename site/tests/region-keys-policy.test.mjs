// ⑲ 19-F1 저장 키 방침 시험: 스위치 loc.auto 가 꺼져 있어도 쓰는 동네 · 위치 키(lib/region-keys.ts KEYS_WHEN_OFF 한 곳)가
// 방침(data/legal.ts "8. 쿠키와 브라우저 저장소" 표)에 적힌 robom:region: · robom:loc: 키와 똑같은가.
// 방침은 꺼짐 동작만 적는다(#231). 켜짐에서만 쓰는 키(KEYS_WHEN_ON_ONLY)는 켜는 날 방침에 더한다.
// 지금 next 의 방침 표와는 다르다(아래 차이) → 총괄 결정대로 이 시험은 켜는 날 PR 에서 todo 를 뗀다. 기준은 느슨하게 고치지 않는다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

const keys = await import("../lib/region-keys.ts");
const legal = await readFile(new URL("../data/legal.ts", import.meta.url), "utf8");

/** 방침 저장소 표 줄의 첫 칸에서 robom:region: · robom:loc: 키만. */
function policyKeys() {
  const start = legal.indexOf('table("브라우저 저장소');
  assert.ok(start > 0, "방침에 브라우저 저장소 표가 있음");
  const block = legal.slice(start, legal.indexOf("]),", start));
  const names = [...block.matchAll(/\[\s*"([^"]+)"/g)].flatMap((match) => match[1].split(/,\s*/));
  return names.filter((name) => /^robom:(region|loc):/.test(name)).sort();
}

test("저장 키 한 곳: 꺼짐 키 · 켜짐 전용 키가 겹치지 않고, 켜짐 전용에 동 · 약관 · 자동 찾기 키", () => {
  const off = keys.KEYS_WHEN_OFF.map((item) => item.key);
  const on = keys.KEYS_WHEN_ON_ONLY.map((item) => item.key);
  assert.equal(off.filter((key) => on.includes(key)).length, 0);
  assert.ok(!off.includes(keys.HOME_DONG_KEY), "동 키는 꺼짐 목록에 없음");
  assert.deepEqual([...on].sort(), [keys.HOME_DONG_KEY, keys.LOC_TERMS_KEY, keys.AUTO_KEY].sort());
});

test("방침 표 = 꺼짐일 때 쓰는 키", { todo: "켜는 날 PR: 지금 next 방침 표에는 robom:region:v1 하나뿐(robom:loc:v3 · here · view · asked 없음)" }, () => {
  assert.deepEqual(policyKeys(), keys.KEYS_WHEN_OFF.map((item) => item.key).sort());
});
