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

test("핀이 있는 그 자리에서만 모인다(말씀 569): 로봄 장소가 아니면 말없이 바꾸지 않고 핀을 먼저 옮긴다", async () => {
  const { onSpot, toward, PIN_SOON, nearSpots } = await import("../ui-src/meet-shape.js");
  const { register } = await import("node:module");
  register("./support/ts-resolve.mjs", import.meta.url);
  const { MEET_PLACE_NOTICE, koreanDateOf } = await import("../data/legal.ts");
  assert.ok(koreanDateOf(MEET_PLACE_NOTICE.effective).endsWith(PIN_SOON.slice(0, PIN_SOON.indexOf("부터"))), "알림의 시행일과 같은 날");
  const L = [["석촌호수", 37.5108, 127.1018, "p1"]];
  assert.equal(onSpot(nearSpots(L, [37.5108, 127.1018])[0]), true);
  assert.equal(onSpot(nearSpots(L, [37.5112, 127.0915])[0]), false); // 900m 떨어진 곳을 찍었는데 석촌호수로 만들던 것
  assert.equal(onSpot(null), false);
  assert.deepEqual(["석촌호수", "망원한강공원", "서울", "중랑천 장안교~성동교", "N타워 5km"].map(toward), ["석촌호수로", "망원한강공원으로", "서울로", "중랑천 장안교~성동교로", "N타워 5km로"]);
  assert.match(meet, /const goal = \(\) => \{ const n = live\.pinAnywhere \? null : near\(\)\[0\];/);
  assert.match(meet, /if \(n && !onSpot\(n\)\) return hop\(n\);/);
  assert.match(meet, /if \(g && !onSpot\(g\)\) \{ c\.ok = was; return Q9\.hop\(g\); \}/);
  assert.match(pc, /!M\(\)\.live\.pinAnywhere \? M\(\)\.near\(m\.at\)\[0\] : null/);
  assert.match(pc, /return M\(\)\.onSpot\(n\) \? make\(n\) : on\.mk_to\(n\[1\], n\[2\], n\[0\]\);/);
  for (const s of [meet, pc]) assert.doesNotMatch(s, /에서 모이기`|에서 만들기`/);
});

test("네이버 바탕은 화소 눈금에 놓고 남는 소수만큼 민다(미는 동안 안 떨리게)", async () => {
  const { onGrid } = await import("../ui-src/map-nv.js"), U = 1e6, n = 16, k = (256 * 2 ** n) / U;
  for (const [x, s, w] of [[870123.4567, 1.2, 411], [396001.019, 0.8, 300]]) {
    const [a, b, ox, oy] = onGrid(x, x, n, s, U, w, w + 1);
    for (const [v, half, o] of [[a, w / 2, ox], [b, (w + 1) / 2, oy]]) {
      const px = v * k - half;
      assert.ok(Math.abs(px - Math.round(px)) < 1e-5); // 조각이 화소에 딱 놓인다
      assert.ok(Math.abs(o - (v - x) * k * s) < 1e-6 && Math.abs(o) <= s / 2 + 1e-6); // 옮긴 만큼 되민다
    }
  }
  assert.deepEqual(onGrid(1.5, 2.5, n, 1, U, 400, 300), [1.5, 2.5, 0, 0]); // 늘이지 않을 때는 그대로(글자가 흐려지지 않게)
});
