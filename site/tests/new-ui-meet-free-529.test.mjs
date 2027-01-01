// 정모 지도는 사람이 미는 대로만(말씀 529): 놓은 자리에서 안 움직이고, 미는 동안 이름이 따라오고, 누르면 정해지는 곳이 단추에 적힌다.
//   node --experimental-strip-types --test tests/new-ui-meet-free-529.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8"), meet = read("../ui-src/real-b-meet.js"), pc = read("../ui-src/real-pc.js"), mo5 = read("../ui/js/mo5.js");

test("핀이 바뀔 때 지도를 옮기지 않는다(로봄 장소로 안 붙음)", () => {
  const moved = meet.slice(meet.indexOf("    const moved = () => {"), meet.indexOf("    /** 이름 자료는 늦게 온다"));
  assert.ok(moved.length > 200);
  assert.doesNotMatch(moved, /A\.pmg|A\.pmh|NJ\.at ?=/);
  assert.match(meet, /A\.q8h = \(\) => A\.pmh\(\);/);
});

test("미는 동안에도 핀 아래 이름이 바뀐다: 휴대폰은 끌기, 두 손가락, 휠, PC는 끌기", () => {
  assert.equal(mo5.match(/live9\(\);/g).length, 3);
  assert.match(mo5, /cv\.before\(wr\);\n\s+wr\.append\(cv\);/); // 네이버 바탕과 길을 한 덩어리로 민다
  assert.match(mo5, /wr\.style\.transform = `translate/);
  assert.doesNotMatch(mo5, /cv\.style\.transform/);
  assert.match(read("../ui-pc/js/pc241_fn.js"), /if\(o\.going&&performance\.now\(\)-gt>90\)/);
  assert.match(read("../ui-pc/js/pc257_gather.js"), /going:m=>set\(m\.x,m\.y\)/);
});

test("아무 곳이나 되기 전에는 단추에 「○○에서 모이기」, 누르면 그곳으로. 된 뒤에는 「여기서 모이기」", () => {
  assert.match(meet, /const goal = \(\) => \{ const n = live\.pinAnywhere \? null : near\(\)\[0\];/);
  assert.match(meet, /return n \? `\$\{clean\(n\[0\]\)\}에서 모이기` : "여기서 모이기";/);
  assert.match(meet, /if \(n\) setSpot\(n\); fix\(\); go\("mkq"/);
  assert.match(meet, /const s = \(meetPin\(\) && Q9\?\.goal\(\)\) \|\| spotAt\(SP, NJ\.at, NJ\.p\)/);
  assert.match(pc, /!M\(\)\.live\.pinAnywhere \? M\(\)\.near\(m\.at\)\[0\] : null/);
  assert.match(pc, /return make\(n\);/);
});
