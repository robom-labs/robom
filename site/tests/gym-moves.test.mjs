import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// 헬스 동작 자료에서 발 고정, 균형, 손 자리 값이 빠지면 발이 뜨고 미끄러진다(말씀 494)
const load = (file, name) => {
  const box = {};
  box.window = box;
  vm.createContext(box);
  vm.runInContext(`${readFileSync(new URL(file, import.meta.url), "utf8")};globalThis.out=${name}`, box);
  return box.out;
};

test("헬스 동작 자료: 발 고정과 균형 값이 모두 있음", () => {
  const moves = load("../ui/js/moves.js", "MOVES");
  const count = (key) => Object.values(moves).filter((move) => move[key] !== undefined).length;
  assert.equal(Object.values(moves).filter((move) => !move.pin).length, 0, "바닥에 맞추는 기준이 없는 동작");
  for (const [key, least] of [["plant", 27], ["feet", 37], ["bal", 34], ["hips", 15], ["chest", 9], ["grab", 2], ["four", 2]]) assert.ok(count(key) >= least, `${key} ${count(key)}개`);
  for (const id of ["lunge", "lunge_R", "squat", "sidelg"]) assert.deepEqual([...moves[id].plant].sort(), ["foot_L", "foot_R"], id);
});

test("PC 헬스 핵심 포인트: 동작마다 시선, 허리나 무릎, 조심이 있음", () => {
  const source = readFileSync(new URL("../ui-pc/js/pc493_form.js", import.meta.url), "utf8");
  const box = { window: { pc_: { api: { esc: (text) => text } } } };
  vm.createContext(box);
  vm.runInContext(source, box);
  const all = Object.entries(box.window.pc_.form.all);
  assert.equal(all.length, 20);
  for (const [id, [breath, gaze, points, watch]] of all) {
    assert.ok(breath.length >= 1 && gaze && points.length === 3 && watch.length === 2, id);
    for (const text of [gaze, ...points.map((point) => point[1]), ...watch]) assert.ok(text.length <= 14 && !/·|아프|통증|병원/.test(text), `${id} ${text}`);
  }
});
