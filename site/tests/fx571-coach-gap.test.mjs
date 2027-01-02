// 코치가 말하는 간격은 고른 대로(571, set-3). 전에는 남은 대사로 늘린 값이 「1분마다」와 「계속」 둘 다를 120초로 만들었다
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../ui/js/c90.js", import.meta.url), "utf8");
const gp3 = new Function(`return ${/gp3 = (\(v, s, w\) => .+?), gap = /.exec(src)[1]};`)();

test("남은 말이 넉넉하면 1분마다는 55~60초, 계속은 그보다 늘 짧다", () => {
  for (let s = 1; s <= 120; s++) {
    const one = gp3(2, s, 0), all = gp3(3, s, 0);
    assert.ok(one >= 55 && one <= 60, `${s}: ${one}`);
    assert.ok(all >= 9 && all <= 40 && all < one, `${s}: ${all}`);
  }
});
test("남은 말이 모자랄 때만 늘어난다. 그때도 계속이 더 자주", () => {
  for (const w of [80, 120, 200, 300]) assert.ok(gp3(2, 120, w) >= 60 && gp3(3, 120, w) < gp3(2, 120, w), String(w));
  assert.equal(gp3(2, 120, 300), 300);
  assert.ok(gp3(3, 120, 300) <= 240);
});
test("5분마다와 기록만은 그대로", () => {
  for (const [s, w] of [[20, 0], [120, 0], [120, 300]]) {
    assert.equal(gp3(1, s, w), 300);
    assert.equal(gp3(0, s, w), 1e9);
  }
});
test("모자란 것은 이번 달리기에서 아직 안 한 말로 센다", () => {
  assert.match(src, /l = T2\.filter\(\(i2\) => since\(i2\) === 1e9\)\.length/);
  assert.match(src, /UT\.lw = l < Math\.min\(20, UT\.p0 \* 0\.3\)/);
});
