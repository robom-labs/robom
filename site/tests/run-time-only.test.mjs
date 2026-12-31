import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// 위치 없이 시간만 잰 달리기도 기록에서 사라지지 않는다(말씀 496). 화면에서 끝까지 누르는 시험은 e2e가 한다
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

test("달 기록: 거리가 0이어도 1분부터 센다", () => {
  const line = read("../ui/js/ml5.js").match(/\.filter\(\((x)\) => (x\.h \|\| \(x\.km > 0 .*?x\.s >= 60\))\)/);
  assert.ok(line, "세는 규칙");
  const keep = new Function("x", `return ${line[2]}`);
  assert.equal(keep({ km: 0, s: 1980, i: 0 }), true, "시간만 잰 33분");
  assert.equal(keep({ km: 0, s: 40, i: 0 }), false, "40초");
  assert.equal(keep({ km: 5.3, s: 1980, i: 0 }), true, "5.3km");
  assert.equal(keep({ km: 5, s: 300, i: 0 }), false, "1km에 1분은 틀린 거리");
});

test("PC 기록: 평균 페이스는 거리를 잰 달리기로만 낸다", () => {
  assert.match(read("../ui-pc/js/pc241_fn.js"), /P=L\.filter\(z=>z\.x\.s&&z\.x\.km>0\)/);
});

test("타이머: 예전 다섯 모양과 다섯 색을 고를 수 있고, 화면 수는 넷 그대로다(말씀 500)", () => {
  const n90 = read("../ui/js/n90.js");
  for (const name of ["운동장", "고리", "색", "숫자", "네 칸"]) assert.ok(n90.includes(`"${name}"]`), name);
  assert.match(n90, /C5 = \[\["robom", "로봄"\], \["midnight", "미드나잇"\], \["neon", "네온"\], \["pc5", "피치"\], \["dawn", "새벽"\]\]/);
  assert.match(n90, /N3 = \{ trk: "타이머", map: "지도", lap: "기록", say: "코치" \}/);
});

test("기록 화면: 회마다 페이스는 정말 간 거리로만(계획한 페이스를 뛴 것처럼 보이지 않게)", () => {
  const n90 = read("../ui/js/n90.js");
  assert.match(n90, /p: kp5\(j\), km \}/);
  assert.doesNotMatch(n90, /avg2\(b\) : mid9\(z\), km \}/);
  assert.match(n90, /if \(de > 0 && dk >= 0 && !Run\.ind\)/, "위치 없이 뛰면 거리를 만들어 내지 않는다");
  const sa = read("../ui/js/p246_sa.js");
  assert.equal((sa.match(/_sp, k5/g) || []).length, 2, "새로 열어도 이어진다");
});
