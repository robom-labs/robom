// 동작 사전 자료(data/moves/moves.json, ⑱-17 · ㉑ 판 2): 133동작 · 묶음 5개(준비 21 · 드릴 7 · 근력 68 · 스트레칭 29 · 폼롤러 8),
// id 겹침 없음 · 빈칸 없음(하는 법 3줄 · 흔한 실수 · 쉬운/센 버전 · 빈 그림 칸) · 목적은 약속 8개 키 · 기준 숫자 올바름 · 쉬운/센 버전이 있는 동작을 가리킴 · 금지 말끝 없음 · 출처 있음,
// 꼬리표(§64-A) 값 · 네 조합 × 부위 수(27 · 39 · 46 · 61) · 준비 31 · 마무리 20 후보 = 서서 · 맨몸 · 꼭 필요 없음 · 의료 낱말 0.
//   node --experimental-strip-types --test tests/moves.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const read = async (name) => JSON.parse(await readFile(new URL(`../data/moves/${name}`, import.meta.url), "utf8"));
const doc = await read("moves.json");
const { MUSCLES, MOVES: GYM_MOVES } = await import("../data/train-gym.ts");

const GROUP_COUNTS = { warmup: 21, drill: 7, strength: 68, stretch: 29, foam: 8 };
const EQUIPMENT = ["없음", "밴드", "덤벨", "폼롤러"];
// 목적 = lib/blocks/types MovePurpose 8개 키.
const PURPOSES = ["warm", "knee", "calf", "ankle", "hip", "core", "form", "speed"];
const MUSCLE_KEYS = new Set(MUSCLES.map((part) => part.key));
const BANNED = /(입니다|있습니다|드려요|수 있어요)/;
const moves = doc.moves;
const ids = new Set(moves.map((move) => move.id));

/** 자료 안의 모든 글(키 빼고 값만). */
const strings = (value) => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings) : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []);

test("동작 사전: 133개 · 묶음 5개 · 묶음마다 정한 개수", () => {
  assert.equal(moves.length, 133);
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
    assert.deepEqual(move.art, [], `${at} 그림 칸은 있고 비어 있음(사진 · AI 그림 없음)`);
    assert.ok(!Object.hasOwn(move, "note") && !Object.hasOwn(move, "sources"), `${at} 기록 칸(note · sources)은 문서 머리에만`);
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

test("동작 사전: 옛 근력(train-gym) 27동작이 모두 사전에 · 같은 id 는 근력 묶음 · 같은 주 근육", () => {
  // ㉑ 에서 사전 = 근력 한 벌(§64-3 다): 옛 27 = 있던 20 + 새 70 에 든 4(푸시업 · 사이드 플랭크 다리 들기 · 밴드 로우 · 팔치기) + 사전에만 3.
  assert.equal(GYM_MOVES.length, 27);
  for (const gym of GYM_MOVES) {
    const move = moves.find((item) => item.id === gym.id);
    assert.ok(move, `${gym.id} 가 사전에 없음`);
    assert.equal(move.group, "strength", `${gym.id} 묶음`);
    assert.equal(move.muscles[0], gym.muscle, `${gym.id} 주 근육`);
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

// ───────── ㉑ 꼬리표(§64-A) ─────────

const TAG = {
  stance: ["stand", "floor"],
  gear: ["none", "band", "dumbbell", "foam"],
  need: [null, "step", "chair", "frame", "anchor"],
  space: ["spot", "lane", "both"],
  part: ["leg", "hip", "core", "upper", "foot", "whole"],
  pattern: ["squat", "hinge", "lunge", "abduct", "adduct", "extend", "knee-drive", "front-hold", "side-hold", "rotate", "push", "pull", "heel-raise", "toe-raise", "foot", "balance"],
};
const GEAR_OF = { 없음: "none", 밴드: "band", 덤벨: "dumbbell", 폼롤러: "foam" };
/** 부위 5곳은 쓰는 근육 첫째로(근력 묶음은 늘 이 규칙). */
const PART_OF = { quads: "leg", hams: "leg", add: "leg", gmax: "hip", gmed: "hip", hipf: "hip", core: "core", lowb: "core", lats: "upper", sho: "upper", calf: "foot", shin: "foot", foot: "foot" };
const PARTS5 = ["leg", "hip", "core", "upper", "foot"];

test("꼬리표: 133동작 모두 아홉 칸이 있고 정해진 값만(칸 빠짐 0)", () => {
  for (const move of moves) {
    const at = move.id;
    for (const key of ["stance", "gear", "need", "aid", "space", "jump", "part", "pattern", "stars"]) assert.ok(Object.hasOwn(move, key), `${at} ${key} 칸 없음`);
    assert.ok(TAG.stance.includes(move.stance), `${at} stance`);
    assert.ok(TAG.gear.includes(move.gear), `${at} gear`);
    assert.equal(move.gear, GEAR_OF[move.equipment], `${at} gear 와 equipment 가 다름`);
    assert.ok(TAG.need.includes(move.need), `${at} need`);
    assert.equal(typeof move.aid, "boolean", `${at} aid`);
    assert.ok(TAG.space.includes(move.space), `${at} space`);
    assert.equal(typeof move.jump, "boolean", `${at} jump`);
    assert.ok(TAG.part.includes(move.part), `${at} part`);
    assert.ok(Number.isInteger(move.stars) && move.stars >= 1 && move.stars <= 5, `${at} stars`);
    if (move.group === "strength") {
      assert.ok(TAG.pattern.includes(move.pattern), `${at} 근력인데 pattern 없음`);
      assert.equal(move.part, PART_OF[move.muscles[0]], `${at} 근력 부위 = 첫 근육(${move.muscles[0]})`);
    } else assert.equal(move.pattern, null, `${at} 근력이 아닌데 pattern`);
    if (move.jump) assert.ok(move.stars >= 3, `${at} 뜀 동작은 ★3 부터(첫걸음 ~ 입문 0)`);
  }
});

test("꼬리표: 하는 법 3줄 · 줄마다 24자 이하", () => {
  for (const move of moves) {
    assert.ok(Array.isArray(move.how) && move.how.length === 3, `${move.id} 하는 법 ${move.how?.length}줄`);
    for (const line of move.how) assert.ok(line && line.length <= 24, `${move.id} 하는 법 "${line}" ${line?.length}자`);
    assert.equal(new Set(move.how).size, 3, `${move.id} 같은 줄`);
  }
});

test("꼬리표: 64-4 표 — 서서 32 · 바닥 28 / 맨몸 47 · 밴드 2 · 덤벨 3 · 폼롤러 8(옛 60) · 새 70 중 서서 56", () => {
  const OLD_IDS = new Set(moves.filter((move) => !NEW_IDS.has(move.id) && !MOVED_IDS.has(move.id)).map((move) => move.id));
  const old = moves.filter((move) => OLD_IDS.has(move.id));
  assert.equal(old.length, 60);
  const count = (list, key, value) => list.filter((move) => move[key] === value).length;
  assert.deepEqual([count(old, "stance", "stand"), count(old, "stance", "floor")], [32, 28]);
  assert.deepEqual(["none", "band", "dumbbell", "foam"].map((gear) => count(old, "gear", gear)), [47, 2, 3, 8]);
  const added = moves.filter((move) => NEW_IDS.has(move.id));
  assert.equal(added.length, 70);
  assert.equal(count(added, "stance", "stand"), 56);
  // 자리 · 꼭 필요가 표에 굵게 적힌 동작
  const at = (id) => moves.find((move) => move.id === id);
  for (const id of ["inchworm", "worlds-greatest"]) assert.equal(at(id).stance, "floor", id);
  for (const id of ["adductor-stretch", "roll-foot"]) assert.equal(at(id).stance, "stand", id);
  assert.deepEqual(["step-up", "hip-thrust", "chest-stretch"].map((id) => at(id).need), ["step", "chair", "frame"]);
  assert.equal(at("roll-foot").gear, "foam");
  for (const id of ["a-skip", "high-knees", "pogo"]) assert.equal(at(id).jump, true, id);
  assert.deepEqual(["a-skip", "high-knees", "butt-kicks", "carioca", "strides"].map((id) => at(id).space), ["lane", "spot", "spot", "lane", "lane"]);
});

// §64-5 새 70(id 그대로) · 옛 근력에서 사전으로만 옮기는 3.
const NEW_IDS = new Set([
  "arm-circle", "torso-twist", "knee-hug", "quad-pull", "toy-soldier", "side-shuffle", "calf-pump", "leg-cradle", "lunge-reach", "step-jack", "fast-feet",
  "slow-walk", "deep-breath", "standing-hamstring-stretch", "standing-figure-four", "standing-hip-flexor-stretch", "it-band-stretch", "forward-fold", "wide-fold",
  "standing-shin-stretch", "standing-toe-stretch", "chest-opener", "cross-arm-stretch", "standing-twist", "standing-cat-cow",
  "reverse-lunge", "side-lunge", "split-squat", "good-morning", "standing-abduction", "standing-kickback", "single-leg-rdl", "hip-hike",
  "standing-knee-elbow", "knee-drive-hold", "standing-side-crunch", "standing-wood-chop", "arm-swing", "ytw-raise", "w-pull", "palm-press",
  "short-foot", "toe-yoga", "heel-toe-walk", "pogo",
  "monster-walk", "band-standing-abduction", "band-kickback", "band-knee-drive", "band-squat", "band-hamstring-curl", "band-overhead-march",
  "band-pull-apart", "band-pull-down", "band-external-rotation", "band-row",
  "fire-hydrant", "donkey-kick", "bridge-march", "side-plank-abduction", "hamstring-walkout", "side-lying-adductor", "bear-hold", "leg-lower", "superman",
  "push-up", "prone-y", "shoulder-tap", "band-bridge", "band-dead-bug",
]);
const MOVED_IDS = new Set(["pallof-press", "nordic-curl", "copenhagen-plank"]);

test("새 동작: §64-5 id 70개가 모두 있음 · 옮긴 3은 꼭 필요한 것이 있어 자동에 안 들어감", () => {
  assert.equal(NEW_IDS.size, 70);
  for (const id of [...NEW_IDS, ...MOVED_IDS]) assert.ok(ids.has(id), `${id} 없음`);
  for (const id of MOVED_IDS) assert.notEqual(moves.find((move) => move.id === id).need, null, id);
  // 이름 고침(§64-2 다): 벽이 꼭 필요한 것처럼 읽히지 않게 · 하는 법 첫 줄은 짚기를 고르게
  const at = (id) => moves.find((move) => move.id === id);
  assert.equal(at("calf-stretch").name, "종아리 늘이기");
  for (const id of ["calf-stretch", "soleus-stretch", "quad-stretch"]) {
    assert.equal(at(id).how[0], "벽 · 나무 · 난간을 짚거나 손은 허리에", id);
    assert.equal(at(id).aid, true, id);
  }
});

/** 자동 근력 후보: 근력 묶음 · 꼭 필요 없음 · 맨몸이나 밴드(덤벨 · 폼롤러 뺌). 조합은 포함 관계(바닥 OK ⊃ 서서, 밴드 ⊃ 맨몸). */
const autoStrength = moves.filter((move) => move.group === "strength" && move.need === null && (move.gear === "none" || move.gear === "band"));
const COMBOS = {
  "서서 · 맨몸": [(move) => move.stance === "stand" && move.gear === "none", { leg: 6, hip: 4, core: 4, upper: 4, foot: 9 }, 27],
  "서서 · 밴드": [(move) => move.stance === "stand", { leg: 8, hip: 9, core: 5, upper: 8, foot: 9 }, 39],
  "바닥 · 맨몸": [(move) => move.gear === "none", { leg: 8, hip: 11, core: 11, upper: 7, foot: 9 }, 46],
  "바닥 · 밴드": [() => true, { leg: 10, hip: 18, core: 13, upper: 11, foot: 9 }, 61],
};

test("네 조합 × 부위 5곳 근력 후보 수 = §64-3 가 표(27 · 39 · 46 · 61) · 조합마다 부위 5곳 × 4 이상", () => {
  for (const [name, [fits, perPart, total]] of Object.entries(COMBOS)) {
    const list = autoStrength.filter(fits);
    assert.equal(list.length, total, name);
    const got = Object.fromEntries(PARTS5.map((part) => [part, list.filter((move) => move.part === part).length]));
    assert.deepEqual(got, perPart, name);
    for (const part of PARTS5) assert.ok(got[part] >= 4, `${name} ${part}`);
  }
  // 밴드 조합: 엉덩이 · 상체에 밴드 동작 4 이상 · 다리 2 · 코어 1 이상(§64-3 가 바닥선)
  const band = autoStrength.filter((move) => move.gear === "band");
  for (const [part, min] of Object.entries({ hip: 4, upper: 4, leg: 2, core: 1 })) assert.ok(band.filter((move) => move.stance === "stand" && move.part === part).length >= min, `서서 · 밴드 ${part}`);
  // 자동에 안 들어가는 근력 7(§64-3 가): 꼭 필요한 것이 있거나 덤벨
  const out = moves.filter((move) => move.group === "strength" && !autoStrength.includes(move)).map((move) => move.id).sort();
  assert.deepEqual(out, ["bulgarian-split-squat", "copenhagen-plank", "hip-thrust", "nordic-curl", "pallof-press", "rdl", "step-up"]);
  // 뜀 동작은 자동 근력에 pogo 하나(초급부터 종아리 칸)
  assert.deepEqual(autoStrength.filter((move) => move.jump).map((move) => move.id), ["pogo"]);
});

// §64-2 나 · 다: 준비 칸 8개 후보 31 · 마무리 칸 8개 후보 20.
const WARMUP_SLOTS = {
  P: ["brisk-walk", "easy-jog", "step-jack", "high-knees"],
  A: ["ankle-circle", "calf-pump", "heel-toe-walk", "calf-raise"],
  H: ["hip-circle", "leg-swing-side", "knee-hug", "leg-cradle", "side-shuffle", "lunge-reach", "carioca"],
  B: ["leg-swing-front", "toy-soldier", "good-morning", "butt-kicks"],
  F: ["walking-lunge", "quad-pull", "squat", "reverse-lunge", "side-lunge"],
  T: ["torso-twist", "lunge-twist", "arm-circle"],
  D: ["a-march", "a-skip", "high-knees", "butt-kicks", "carioca", "fast-feet"],
  S: ["strides"],
};
const COOLDOWN_SLOTS = {
  W: ["slow-walk", "deep-breath"],
  C: ["calf-stretch", "soleus-stretch"],
  K: ["standing-shin-stretch", "standing-toe-stretch", "ankle-circle"],
  Q: ["quad-stretch", "standing-hip-flexor-stretch"],
  M: ["standing-hamstring-stretch", "forward-fold"],
  N: ["adductor-stretch", "wide-fold"],
  G: ["standing-figure-four", "it-band-stretch"],
  U: ["side-bend-stretch", "standing-twist", "standing-cat-cow", "chest-opener", "cross-arm-stretch"],
};

test("준비 31 · 마무리 20 후보: 전부 사전에 있고 서서 · 맨몸 · 꼭 필요한 것 없음(대답과 상관없이)", () => {
  for (const [name, slots, total] of [["준비", WARMUP_SLOTS, 31], ["마무리", COOLDOWN_SLOTS, 20]]) {
    const unique = [...new Set(Object.values(slots).flat())];
    assert.equal(unique.length, total, name);
    for (const id of unique) {
      const move = moves.find((item) => item.id === id);
      assert.ok(move, `${name} ${id} 없음`);
      assert.deepEqual([move.stance, move.gear, move.need], ["stand", "none", null], `${name} ${id}`);
    }
  }
  // 마무리는 멈춰 늘이기 · 걷기 · 숨 — 뜀 0. 준비에서 손 짚는 둘은 빠짐(§64-9 2).
  for (const id of Object.values(COOLDOWN_SLOTS).flat()) assert.equal(moves.find((move) => move.id === id).jump, false, id);
  for (const id of ["inchworm", "worlds-greatest"]) assert.ok(!Object.values(WARMUP_SLOTS).flat().includes(id), id);
  // 근력 전 제자리 틀(P · A · H · B · F · T)에 쓸 제자리 후보가 칸마다 있음
  for (const slot of ["P", "A", "H", "B", "F", "T"]) assert.ok(WARMUP_SLOTS[slot].some((id) => moves.find((move) => move.id === id).space !== "lane"), slot);
});

test("쉬운/센 고리: 133동작 모두 끊김 0", () => {
  for (const move of moves)
    for (const key of ["easier", "harder"]) {
      const target = move[key].move;
      if (target === undefined) continue;
      assert.ok(ids.has(target), `${move.id} ${key} → ${target}`);
    }
});

test("의료 낱말 0 · 몸 상태 묻는 말 0(동작 글 전부)", () => {
  const MEDICAL = /치료|처방|진단|재활|교정|완화|예방|통증|부상|질환|증상|완치|낫는|효과|환자|병원|의사/;
  for (const move of moves) for (const text of strings(move)) assert.doesNotMatch(text, MEDICAL, `${move.id}: ${text}`);
  for (const source of doc.sources) assert.doesNotMatch(source.for, /치료|처방|진단|재활|교정|완화|통증|질환|증상/, source.name);
});

test("글 규칙: 사전 자료에 설명 문장 · 풀이 꼴 글 0(check-copy data: 묶음 0 그대로)", async () => {
  const { dataStrings, hintOf, sentencesOf } = await import("../scripts/check-copy.mjs");
  const raw = await readFile(new URL("../data/moves/moves.json", import.meta.url), "utf8");
  const bad = dataStrings(raw, true).filter((text) => sentencesOf(text).length || hintOf(text));
  assert.deepEqual(bad, []);
});

test("출처: 새 글은 로봄이 새로 씀(옮겨 적지 않음)이 기록에 · 새 동작 고른 근거 줄이 있음", () => {
  assert.match(doc.note, /새로 쓴 글\(옮겨 적지 않음\)/);
  assert.equal(doc.version, 2);
  const names = doc.sources.map((source) => source.name).join("\n");
  for (const name of ["Behm", "Leppänen", "Taddei", "train-gym"]) assert.ok(names.includes(name), name);
});
