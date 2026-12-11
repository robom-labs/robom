// 동작 사전 자료(data/moves/moves.json, ⑱-17): 60동작 · 묶음 5개(준비 10 · 드릴 6 · 근력 20 · 스트레칭 16 · 폼롤러 8),
// id 겹침 없음 · 빈칸 없음(하는 법 3줄 · 흔한 실수 · 쉬운/센 버전 · 빈 그림 칸) · 목적은 약속 8개 키 · 기준 숫자 올바름 · 쉬운/센 버전이 있는 동작을 가리킴 · 금지 말끝 없음 · 출처 있음.
//   node --experimental-strip-types --test tests/moves.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const read = async (name) => JSON.parse(await readFile(new URL(`../data/moves/${name}`, import.meta.url), "utf8"));
const doc = await read("moves.json");
const { MUSCLES, MOVES: GYM_MOVES } = await import("../data/train-gym.ts");

const GROUP_COUNTS = { warmup: 10, drill: 6, strength: 20, stretch: 16, foam: 8 };
const EQUIPMENT = ["없음", "밴드", "덤벨", "폼롤러"];
// 목적 = lib/blocks/types MovePurpose 8개 키.
const PURPOSES = ["warm", "knee", "calf", "ankle", "hip", "core", "form", "speed"];
const MUSCLE_KEYS = new Set(MUSCLES.map((part) => part.key));
const BANNED = /(입니다|있습니다|드려요|수 있어요)/;
const moves = doc.moves;
const ids = new Set(moves.map((move) => move.id));

/** 자료 안의 모든 글(키 빼고 값만). */
const strings = (value) => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings) : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []);

test("동작 사전: 60개 · 묶음 5개 · 묶음마다 정한 개수", () => {
  assert.equal(moves.length, 60);
  assert.deepEqual(doc.groups.map((group) => group.id), Object.keys(GROUP_COUNTS));
  assert.deepEqual(doc.groups.map((group) => group.name), ["준비 운동", "드릴", "근력", "스트레칭", "폼롤러"]);
  for (const [group, count] of Object.entries(GROUP_COUNTS)) assert.equal(moves.filter((move) => move.group === group).length, count, group);
});

test("동작 사전: id 는 겹치지 않는 영문 소문자 kebab · 이름도 겹치지 않음", () => {
  assert.equal(ids.size, moves.length);
  assert.equal(new Set(moves.map((move) => move.name)).size, moves.length);
  for (const move of moves) assert.match(move.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, move.id);
});

test("동작 사전: 칸이 모두 차 있고 정해진 값만", () => {
  for (const move of moves) {
    const at = move.id;
    assert.ok(move.name && move.name.length <= 14, `${at} 이름`);
    assert.ok(Object.hasOwn(GROUP_COUNTS, move.group), `${at} 묶음`);
    assert.ok(move.muscles.length >= 1 && move.muscles.every((key) => MUSCLE_KEYS.has(key)), `${at} 근육 ${move.muscles}`);
    assert.equal(new Set(move.muscles).size, move.muscles.length, `${at} 근육 겹침`);
    assert.ok(move.purposes.length >= 1 && move.purposes.every((tag) => PURPOSES.includes(tag)), `${at} 목적 ${move.purposes}`);
    assert.ok(EQUIPMENT.includes(move.equipment), `${at} 장비`);
    assert.ok(move.mistake && move.mistake.length <= 30, `${at} 흔한 실수`);
    assert.equal(move.how.length, 3, `${at} 하는 법 3줄`);
    for (const step of move.how) assert.ok(step.length >= 4 && step.length <= 24, `${at} 하는 법 한 줄 길이: ${step}`);
    assert.equal(new Set(move.how).size, 3, `${at} 하는 법 겹침`);
    assert.deepEqual(move.art, [], `${at} 그림 칸은 있고 비어 있음(그림은 APK 뒤)`);
    if (move.group === "foam") assert.equal(move.equipment, "폼롤러", `${at} 폼롤러 묶음`);
    else assert.notEqual(move.equipment, "폼롤러", `${at}`);
  }
});

test("동작 사전: 기준(횟수 · 초 · m × 세트)이 올바름", () => {
  for (const { id, dose } of moves) {
    assert.ok(["reps", "sec", "m"].includes(dose.unit), `${id} 단위`);
    assert.ok(Number.isInteger(dose.value) && dose.value > 0, `${id} 값`);
    assert.ok(Number.isInteger(dose.sets) && dose.sets >= 1 && dose.sets <= 5, `${id} 세트`);
    assert.equal(typeof dose.perSide, "boolean", `${id} 양쪽`);
    if (dose.unit === "reps") {
      assert.ok(dose.value <= 30, `${id} 횟수`);
      assert.ok(dose.tempoSec > 0 && dose.tempoSec <= 10, `${id} 1회 시간`);
    } else assert.equal(dose.tempoSec, undefined, `${id} 횟수 아닌데 1회 시간`);
    if (dose.unit === "sec") assert.ok(dose.value <= 300, `${id} 초`);
    if (dose.unit === "m") assert.ok(dose.value <= 100, `${id} m`);
  }
  // 스트레칭은 10~30초 유지(ACSM), 폼롤러는 부위마다 2분 넘지 않게.
  for (const move of moves.filter((item) => item.group === "stretch" && item.dose.unit === "sec")) assert.ok(move.dose.value >= 10 && move.dose.value <= 30, move.id);
  for (const move of moves.filter((item) => item.group === "foam")) assert.ok(move.dose.unit === "sec" && move.dose.value * move.dose.sets <= 120, move.id);
});

test("동작 사전: 쉬운/센 버전 = 사전 안 동작(자기 자신 아님) 또는 짧은 글", () => {
  for (const move of moves)
    for (const key of ["easier", "harder"]) {
      const alt = move[key];
      const has = ["move", "text"].filter((field) => alt[field] !== undefined);
      assert.equal(has.length, 1, `${move.id} ${key}: move 나 text 하나만`);
      if (alt.move !== undefined) {
        assert.ok(ids.has(alt.move), `${move.id} ${key} → 없는 동작 ${alt.move}`);
        assert.notEqual(alt.move, move.id, `${move.id} ${key} 자기 자신`);
      } else assert.ok(alt.text.length >= 2 && alt.text.length <= 24, `${move.id} ${key} 글 길이`);
    }
});

test("동작 사전: 근력 동작은 훈련 근력 자료(train-gym)와 같은 id · 같은 주 근육", () => {
  const gym = new Map(GYM_MOVES.map((move) => [move.id, move]));
  for (const move of moves.filter((item) => item.group === "strength")) {
    assert.ok(gym.has(move.id), `${move.id} 가 train-gym 에 없음`);
    assert.equal(move.muscles[0], gym.get(move.id).muscle, `${move.id} 주 근육`);
  }
});

test("동작 사전: 금지 말끝(입니다 · 있습니다 · 드려요 · 수 있어요) 없음 · 출처 있음", () => {
  for (const text of strings(moves)) assert.doesNotMatch(text, BANNED, text);
  assert.ok(doc.sources.length >= 3);
  for (const source of doc.sources) {
    assert.ok(source.name && source.for, "출처 이름 · 쓴 곳");
    assert.doesNotMatch(source.url, /naver|kakao|daum|google/i, source.url);
  }
});
