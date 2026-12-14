// 루틴 틀 판 2(data/moves/routines.json, ㉑ 21-D2 · REVISION §64-2 · 64-3 다):
// 준비 7 · 마무리 6 · 드릴 4 · 근력 12(옛 8 + §64-3 나 표의 온몸 15 · 30 · 다리 10 · 상체 10) · 풀어 주기 3 + 옛 프로그램 6 · 칸(부위 · 꼴) + 먼저 쓸 동작 · 옛 루틴 id 24 · 프로그램 id 6 이 풀림 ·
// 이 자료가 lib/kit 의 하나뿐인 틀 원본(12/12 탑 결정 · 부위 · 초점 = 사전 이름 · 제자리 only · 칸 세트 · 쉬기 · 고르는 규칙까지 자료에 ·
// lib/kit kitRoutinesFrom 은 꼴만 바꾸고 메우는 값 없음 · 고르는 규칙도 lib/kit 이 pick 을 그대로 읽음) ·
// 준비 · 마무리 후보는 서서 · 맨몸 · 꼭 필요한 것 없음(5분 이상 틀 칸마다 4개 · 3분 틀 3개) ·
// lib/kit 으로 14날 이어 뽑기(준비 · 마무리 다른 목록 10 · 3분 틀 7 · 연달아 같은 목록 0 / 근력은 연달아 같은 목록 0만) ·
// 잰 분 = 목표 분 ±20% · 3분 이상(수준 9 × 조합 4 · 못 닿는 곳은 tests/support/kit-time.mjs 의 정확한 목록) · 5분 틀 부위 4 · 10분 틀 5.
//   node --experimental-strip-types --test tests/routines.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const read = async (name) => JSON.parse(await readFile(new URL(`../data/moves/${name}`, import.meta.url), "utf8"));
const { moves } = await read("moves.json");
const doc = await read("routines.json");
const K = await import("../lib/kit/index.ts");
const { toKitMoves, KIT_PART } = await import("../data/moves/kit.ts");
const { MOVES: GYM_MOVES, PROGRAMS: GYM_PROGRAMS } = await import("../data/train-gym.ts");
const { GYM_ROUTINES } = await import("../data/train-v2/gym-routines.ts");
const { kitRoutinesFrom, programFocus, programTemplate } = K;
const { timeMisses, TIME_SHORT } = await import("./support/kit-time.mjs");

const byId = new Map(moves.map((move) => [move.id, move]));
// lib/kit 이 받는 틀 묶음(프로그램 포함 · 사이트 · 앱 같은 함수 kitRoutinesFrom).
const R = kitRoutinesFrom(doc);
/** 사전 부위 이름(hip · foot …) — 자료의 부위 · 초점은 전부 이 이름. */
const DICT_PARTS = new Set(Object.keys(KIT_PART));
// §64-2 나 · 다 표(첫 판 lib/kit a0c01344)의 칸마다 후보 수 — 이 뒤에 더한 후보는 칸 부위와 같은 동작이어야 해요.
const TABLE_LENGTH = {
  warmup: { P: 5, A: 4, H: 7, B: 4, F: 5, T: 3, D: 6, S: 1 },
  cooldown: { W: 2, C: 2, K: 3, Q: 2, M: 2, N: 2, G: 2, U: 5 },
};
const kitMoves = toKitMoves(moves);
const kitById = new Map(kitMoves.map((move) => [move.id, move]));
const { routines, programs, slots } = doc;
const routineOf = (id) => routines.find((routine) => routine.id === (doc.aliases[id] ?? id));
const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const BANNED = /(입니다|있습니다|드려요|수 있어요)/;
const day = (n) => new Date(Date.UTC(2026, 11, 12 + n)).toISOString().slice(0, 10);
const listOf = (routine) => routine.items.map((item) => item.move).join(",");
const within = (seconds, minutes) => Math.abs(seconds / 60 - minutes) <= minutes * 0.2 + 1e-9;
const idOf = (item) => (typeof item === "string" ? item : item[0]);
const easyOk = (move) => move.stance === "stand" && move.gear === "none" && move.need == null;

// 옛 자료(판 1)의 루틴 id 24 — 저장해 둔 블록이 이 id 로 열려요.
const OLD_IDS = [
  "warmup-easy-5", "warmup-dynamic-8", "warmup-interval-12", "warmup-cold-10", "warmup-walk-3", "warmup-race-15",
  "cooldown-stretch-5", "cooldown-full-10", "cooldown-foam-8", "cooldown-calf-foot-6", "cooldown-hip-8", "cooldown-long-15",
  "drill-basic-6", "drill-cadence-5", "drill-hill-6", "drill-speed-8",
  "strength-beginner-10", "strength-core-10", "strength-glute-12", "strength-calf-8", "strength-ankle-8", "strength-knee-12", "strength-full-20", "strength-gear-15",
];
const KIND_COUNTS = { warmup: 7, cooldown: 6, drill: 4, strength: 12, release: 3 };
// 줄이 정해진 루틴에 넣어도 되는 동작 묶음.
const ALLOWED = { drill: ["drill", "warmup", "strength"], release: ["stretch", "foam"] };
// 준비 · 마무리 칸 후보에 넣어도 되는 동작 묶음(준비 = 움직이는 동작 · 마무리 = 늘이기 · 걷기 · 숨).
const SLOT_GROUPS = { warmup: ["warmup", "drill", "strength"], cooldown: ["stretch", "warmup"] };

// ── 모양 · 옛 id ──

test("루틴 판 2: 준비 7 · 마무리 6 · 드릴 4 · 근력 12 · 풀어 주기 3 · id 겹침 없음(kebab) · 이름 10자 안 · 분은 양의 정수", () => {
  assert.equal(doc.version, 2);
  assert.deepEqual(doc.kinds.map((kind) => kind.id), Object.keys(KIND_COUNTS));
  for (const [kind, count] of Object.entries(KIND_COUNTS)) assert.equal(routines.filter((routine) => routine.kind === kind).length, count, kind);
  const ids = [...routines.map((routine) => routine.id), ...programs.map((program) => program.id)];
  assert.equal(new Set(ids).size, ids.length);
  for (const routine of routines) {
    assert.match(routine.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, routine.id);
    assert.ok(routine.name && routine.name.length <= 10, routine.id);
    assert.doesNotMatch(routine.name, BANNED, routine.id);
    assert.ok(Number.isInteger(routine.minutes) && routine.minutes >= 3 && routine.minutes <= 30, routine.id);
  }
  for (const kind of Object.keys(KIND_COUNTS)) {
    const names = routines.filter((routine) => routine.kind === kind).map((routine) => routine.name);
    assert.equal(new Set(names).size, names.length, kind);
  }
  assert.equal(routineOf("strength-gear-15").name, "밴드", "장비 있는 날 15분 → 밴드 15분");
  assert.equal(routineOf("strength-gear-15").band, true);
});

// 옛 블록 자리 id 9(⑱-17 line.ts 가 블록에 담던 이름) → 판 2 틀 id. 원본 = routines.json aliases(같은 이름 3개는 그대로 풀림).
const OLD_SLOT_IDS = {
  "warmup-5": "warmup-easy-5",
  "warmup-8": "warmup-dynamic-8",
  "warmup-12": "warmup-interval-12",
  "warmup-walk-3": "warmup-walk-3",
  "cooldown-5": "cooldown-stretch-5",
  "cooldown-10": "cooldown-full-10",
  "cooldown-long-15": "cooldown-long-15",
  "cooldown-walk-3": "cooldown-walk-3",
  "strength-10": "strength-beginner-10",
};

test("옛 블록 자리 id 9 가 aliases 로 판 2 틀에 풀림", () => {
  assert.equal(Object.keys(OLD_SLOT_IDS).length, 9);
  for (const [from, to] of Object.entries(OLD_SLOT_IDS)) {
    const routine = routineOf(from);
    assert.ok(routine, `${from} 가 안 풀림`);
    assert.equal(routine.id, to, from);
  }
});

test("옛 루틴 id 24 · 옛 프로그램 id 6 이 전부 풀림 · 폼롤러 8분은 풀어 주기로 이어짐", () => {
  assert.equal(OLD_IDS.length, 24);
  for (const id of OLD_IDS) {
    const routine = routineOf(id);
    assert.ok(routine, `${id} 가 안 풀림`);
    if (id === "cooldown-foam-8") {
      assert.equal(routine.kind, "release");
      assert.equal(routine.from, id);
    } else assert.equal(routine.id, id, "같은 id 그대로");
  }
  for (const [from, to] of Object.entries(doc.aliases)) {
    assert.ok((OLD_IDS.includes(from) || from in OLD_SLOT_IDS) && !routines.some((routine) => routine.id === from), `${from} 이어 주기`);
    assert.ok(routines.some((routine) => routine.id === to), to);
  }
  assert.equal(GYM_PROGRAMS.length, 6);
  for (const old of GYM_PROGRAMS) {
    const program = programs.find((item) => item.id === old.id);
    assert.ok(program, `프로그램 ${old.id} 가 안 풀림`);
    assert.equal(program.name, old.name, old.id);
    assert.equal(program.weeks, old.weeks, old.id);
  }
  assert.equal(programs.length, 6);
});

// ── lib/kit 과 같은 틀 ──

test("하나뿐인 원본: 준비 · 마무리 틀이 lib/kit 에 그대로 넘어감(id · 이름 · 분 · 칸 순서 · 걷기 분 · 정한 동작 · 제자리) · lib/kit 이 그 틀을 고름", () => {
  const easy = routines.filter((routine) => routine.kind === "warmup" || routine.kind === "cooldown");
  assert.deepEqual(R.easy.filter((template) => !template.id.startsWith("program-")).map((template) => template.id), easy.map((routine) => routine.id));
  for (const routine of easy) {
    const template = K.easyTemplateById(R, routine.id);
    assert.deepEqual({ id: template.id, kind: template.kind, name: template.name, minutes: template.minutes, slots: template.slots, ...(template.spot ? { spot: true } : {}) }, { id: routine.id, kind: routine.kind, name: routine.name, minutes: routine.minutes, slots: routine.slots, ...(routine.spot ? { spot: true } : {}) }, routine.id);
  }
  // 근력 전 · 제자리(§64-2 나): P = 팔 벌려 딛기 · 제자리 걷기 · 다른 칸 = 칸 후보 중 서서 · 맨몸 · 꼭 필요 없음 · 길(lane) 아님 전부(후보 순서 그대로).
  const spot = routineOf("warmup-spot-5");
  assert.deepEqual(spot.slots[0].only, ["step-jack", "brisk-walk"]);
  for (const step of spot.slots) {
    assert.ok(step.only?.length, `제자리 ${step.slot} only`);
    const ids = slots.warmup[step.slot].moves.map(idOf);
    for (const id of step.only) assert.ok(ids.includes(id) && easyOk(byId.get(id)) && byId.get(id).space !== "lane", `제자리 ${step.slot} ${id}`);
    if (step.slot !== "P") assert.deepEqual(step.only, ids.filter((id) => easyOk(byId.get(id)) && byId.get(id).space !== "lane"), `제자리 ${step.slot} 전부`);
  }
  for (const routine of easy.filter((item) => item.id !== "warmup-spot-5")) assert.ok(routine.slots.every((step) => !step.only), `${routine.id} only 는 제자리 틀만`);
  for (const kind of ["warmup", "cooldown"]) {
    assert.deepEqual(Object.keys(R.slots[kind]), Object.keys(slots[kind]), kind);
    for (const [slot, spec] of Object.entries(slots[kind])) {
      assert.deepEqual(R.slots[kind][slot].parts, spec.parts, `${kind} ${slot} 부위`);
      for (const part of spec.parts) assert.ok(DICT_PARTS.has(part), `${kind} ${slot} 부위 ${part} = 사전 이름`);
      assert.deepEqual(K.slotCandidates(R, kind, slot, 8), spec.moves.map(idOf), `${kind} ${slot} 후보 = 자료 그대로`);
    }
  }
  assert.equal(K.warmupTemplateFor({ routines: R, minutes: 12, next: "strength" }).id, "warmup-spot-5");
  assert.equal(K.cooldownTemplateFor({ routines: R, minutes: 9, next: "run", run: "long" }).id, "cooldown-long-15");
});

// 고르는 규칙(pick): lib/kit 은 상수 없이 이 값을 그대로 읽어요(틀 묶음 pick = 자료 pick · 고르는 함수가 이 값대로 고름).
test("고르는 규칙(pick) = lib/kit 이 읽는 값 그대로 · 가리키는 틀이 있고 종류가 맞음", () => {
  const { warmup, cooldown, strength } = doc.pick;
  assert.deepEqual(R.pick, doc.pick);
  const top = (ladder) => ladder[ladder.length - 1];
  assert.equal(K.warmupTemplateFor({ routines: R, minutes: 30, next: "run" }).id, top(warmup.ladder));
  assert.equal(K.warmupTemplateFor({ routines: R, minutes: 30, next: "walk" }).id, top(warmup.walk));
  assert.equal(K.warmupTemplateFor({ routines: R, minutes: 30, next: "strength" }).id, warmup.strength);
  assert.equal(K.warmupTemplateFor({ routines: R, minutes: 8, next: "run", run: "race" }).id, warmup.race);
  assert.equal(K.cooldownTemplateFor({ routines: R, minutes: 30, next: "run" }).id, top(cooldown.ladder));
  assert.equal(K.cooldownTemplateFor({ routines: R, minutes: 5, next: "run", run: "long" }).id, cooldown.long);
  const warm = (tempC) => K.buildWarmup({ moves: kitMoves, routines: R, date: "2026-12-12", minutes: 5, level: 3, next: "run", tempC });
  assert.equal(warm(warmup.coldBelowC - 1).suggest, warmup.cold);
  assert.equal(warm(warmup.coldBelowC).suggest, null);
  assert.equal(K.strengthTableFor(R, "no-such-focus", 30, { floor: true, band: true }).focus, strength.fallback);
  for (const id of [...warmup.ladder, ...warmup.walk, warmup.strength, warmup.race, warmup.cold]) assert.equal(routineOf(id)?.kind, "warmup", id);
  for (const id of [...cooldown.ladder, cooldown.long]) assert.equal(routineOf(id)?.kind, "cooldown", id);
  for (const ladder of [warmup.ladder, warmup.walk, cooldown.ladder]) assert.deepEqual(ladder.map((id) => routineOf(id).minutes), ladder.map((id) => routineOf(id).minutes).sort((a, b) => a - b), "사다리 = 분 순서");
  assert.equal(routineOf(warmup.strength).spot, true);
  assert.ok(routines.some((routine) => routine.kind === "strength" && routine.focus === strength.fallback), "초점 틀이 없을 때 쓸 초점");
});

test("하나뿐인 원본: 근력 12 = lib/kit 근력 틀(초점 · 분으로 고르면 그 틀) · 칸(이름 · 부위 · 꼴 · 번갈아 · 세트 · 쉬기) 그대로 · 부위 · 초점 = 사전 이름", () => {
  const strength = routines.filter((routine) => routine.kind === "strength");
  assert.equal(strength.length, 12);
  for (const routine of strength) {
    assert.ok(!["glute", "calf"].includes(routine.focus), `${routine.id} 초점 ${routine.focus}`);
    const table = K.strengthTableFor(R, routine.focus, routine.minutes, { floor: true, band: true });
    assert.equal(table.id, routine.id, routine.id);
    const shape = routine.slots.map(({ prefer, ...slot }) => slot);
    assert.deepEqual(JSON.parse(JSON.stringify(table.slots)), shape, routine.id);
    for (const slot of routine.slots) {
      assert.ok(DICT_PARTS.has(slot.part) && slot.part !== "whole", `${routine.id} ${slot.slot} 부위 ${slot.part} = 사전 이름`);
      if (slot.sets != null) assert.ok(Number.isInteger(slot.sets) && slot.sets >= 1 && slot.sets <= 3, `${routine.id} ${slot.slot} 세트`);
      if (slot.restSec != null) assert.ok(Number.isInteger(slot.restSec) && slot.restSec >= 15 && slot.restSec <= 45 && slot.sets >= 2, `${routine.id} ${slot.slot} 쉬기`);
    }
  }
  assert.equal(K.strengthTableFor(R, "band", 15, { floor: true, band: false }), null, "밴드 15분은 밴드일 때만");
  // §64-3 나 표: 온몸 10 · 15 · 20 · 30 칸 부위 · 부위 하나 4칸(번갈아 · 번갈아 뒤집기 · 자유 · 자유).
  const parts = (id) => routineOf(id).slots.map((slot) => slot.part);
  assert.deepEqual(parts("strength-beginner-10"), ["leg", "hip", "core", "foot"]);
  assert.deepEqual(parts("strength-full-15"), ["leg", "hip", "core", "foot", "upper"]);
  assert.deepEqual(parts("strength-full-20"), ["leg", "hip", "hip", "core", "core", "foot", "upper"]);
  assert.deepEqual(parts("strength-full-30"), ["leg", "leg", "hip", "hip", "core", "core", "foot", "foot", "upper"]);
  for (const [id, part] of [["strength-leg-10", "leg"], ["strength-upper-10", "upper"], ["strength-core-10", "core"], ["strength-glute-12", "hip"], ["strength-calf-8", "foot"]]) {
    const four = routineOf(id).slots;
    assert.deepEqual(four.map((slot) => [slot.part, !!slot.alt, !!slot.flip, !!slot.patterns]), [[part, true, false, false], [part, true, true, false], [part, false, false, false], [part, false, false, false]], id);
  }
  for (const focus of ["full", "leg", "hip", "core", "upper", "foot", "knee", "ankle", "band"]) assert.ok(strength.some((routine) => routine.focus === focus), `초점 ${focus} 틀`);
  // 세트 · 쉬기 = 옛 판 1 같은 칸 동작 값(초보 10분 · 코어 10분 몇 줄).
  assert.deepEqual(routineOf("strength-beginner-10").slots.map((slot) => [slot.sets, slot.restSec]), [[2, 30], [2, 30], [2, 30], [2, 30]]);
  assert.deepEqual(routineOf("strength-core-10").slots.map((slot) => [slot.sets, slot.restSec]), [[2, 20], [2, 20], [2, 20], [2, 20]]);
});

// ── 준비 · 마무리 후보 ──

test("준비 · 마무리 칸 후보: 사전에 있음 · 서서 · 맨몸 · 꼭 필요한 것 없음 · 칸 부위와 같은 동작(뒤에 더한 것) · 칸 안 겹침 없음", () => {
  for (const kind of ["warmup", "cooldown"])
    for (const [slot, spec] of Object.entries(slots[kind])) {
      const ids = spec.moves.map(idOf);
      assert.equal(new Set(ids).size, ids.length, `${kind} ${slot} 겹침`);
      const kitLength = TABLE_LENGTH[kind][slot];
      spec.moves.forEach((item, i) => {
        const move = byId.get(idOf(item));
        assert.ok(move, `${kind} ${slot} → 없는 동작 ${idOf(item)}`);
        assert.ok(easyOk(move), `${kind} ${slot} ${move.id} 서서 · 맨몸 · 꼭 필요 없음`);
        assert.ok(SLOT_GROUPS[kind].includes(move.group), `${kind} ${slot} ${move.id} 묶음 ${move.group}`);
        if (typeof item !== "string") assert.ok(LEVELS.includes(item[1]), `${slot} ${move.id} 수준 문`);
        if (i >= kitLength) assert.ok(spec.parts.includes(KIT_PART[move.part]), `${kind} ${slot} 더한 ${move.id} 부위 ${move.part}`);
      });
    }
});

// 12/12 총괄 규칙: 5분 이상 틀은 칸마다 후보 4개 이상 · 3분 틀은 3개 이상(전부 서서 · 맨몸 · 꼭 필요 없음).
// 사전(moves.json 판 2)에 서서 · 맨몸 동작이 모자라 못 채운 칸은 아래 표에 개수 그대로 적어 두고, 사전에 더 없음을 함께 봐요.
const SHORT = {
  // 가속 칸: 가속 동작이 사전에 가속 달리기 하나뿐.
  "warmup S": { count: 1, same: (move) => move.id === "strides" },
  // 걷기 · 숨 칸: 마무리에 쓰는 온몸 동작이 천천히 걷기 · 숨 고르기 둘뿐(빠르게 걷기 · 조깅 · 팔 벌려 딛기는 준비 동작).
  "cooldown W": { count: 2, same: (move) => move.part === "whole" && (move.group === "stretch" || move.id === "slow-walk") },
  // 엉덩이 칸: 서서 하는 엉덩이 늘이기가 사전에 셋뿐(서서 4자 · 다리 꼬고 기울이기 · 서서 엉덩이 앞).
  "cooldown G": { count: 3, same: (move) => move.group === "stretch" && move.part === "hip" },
};

test("12/12 규칙: 5분 이상 틀은 칸마다 후보 4개 이상 · 3분 틀은 3개 이상 · 못 채운 칸은 사전에 더 없음", () => {
  for (const routine of routines.filter((item) => item.kind === "warmup" || item.kind === "cooldown"))
    for (const { slot } of routine.slots) {
      const count = slots[routine.kind][slot].moves.length;
      const short = SHORT[`${routine.kind} ${slot}`];
      if (short) {
        assert.equal(count, short.count, `${routine.id} ${slot}`);
        continue;
      }
      assert.ok(count >= (routine.minutes >= 5 ? 4 : 3), `${routine.id} ${slot}: 후보 ${count}`);
    }
  for (const [key, short] of Object.entries(SHORT)) {
    const [kind, slot] = key.split(" ");
    const listed = new Set(slots[kind][slot].moves.map(idOf));
    const more = moves.filter((move) => easyOk(move) && short.same(move) && !listed.has(move.id));
    assert.deepEqual(more.map((move) => move.id), [], `${key}: 사전에 더 있으면 칸에 넣어요`);
  }
});

// ── 근력 · 프로그램의 "먼저 쓸 동작" ──

const SETUPS = Object.fromEntries(K.KIT_SETUPS.map((setup) => [K.setupKey(setup), setup]));
function checkPrefer(where, slot, prefer, band) {
  for (const [key, list] of Object.entries(prefer ?? {})) {
    const setup = SETUPS[key];
    assert.ok(setup, `${where} 모르는 조합 ${key}`);
    if (band) assert.ok(setup.band, `${where} 밴드 15분은 밴드 조합만`);
    assert.ok(list.length >= 1 && new Set(list).size === list.length, `${where} ${key}`);
    for (const id of list) {
      const move = kitById.get(id);
      assert.ok(move, `${where} → 없는 동작 ${id}`);
      assert.ok(K.inSetup(move, setup), `${where} ${key} ${id} 조합 밖`);
      assert.ok(move.group === "strength" && K.autoOk(move, "strength", 8), `${where} ${id} 자동 근력 아님`);
      assert.equal(move.part, slot.part, `${where} ${id} 부위`);
      if (slot.patterns) assert.ok(slot.patterns.includes(move.pattern), `${where} ${id} 꼴 ${move.pattern}`);
    }
  }
}

test("근력 12: 칸마다 조합별 먼저 쓸 동작 = 사전에 있음 · 조합 안 · 자동 근력 · 같은 부위 · 정한 꼴 안 · §64-3 다 표의 첫 동작", () => {
  for (const routine of routines.filter((item) => item.kind === "strength"))
    for (const slot of routine.slots) checkPrefer(`${routine.id} ${slot.slot}`, slot, slot.prefer, routine.band);
  // §64-3 다 표에서 몇 줄(초보 10분 · 밴드 15분)을 그대로.
  const first = (id, key) => routineOf(id).slots.map((slot) => slot.prefer?.[key]?.[0] ?? null);
  assert.deepEqual(first("strength-beginner-10", "stand-none"), ["squat", "standing-kickback", "knee-drive-hold", "calf-raise"]);
  assert.deepEqual(first("strength-beginner-10", "stand-band"), ["band-squat", "band-kickback", "band-overhead-march", "calf-raise"]);
  assert.deepEqual(first("strength-beginner-10", "floor-none"), ["squat", "bridge", "plank", "calf-raise"]);
  assert.deepEqual(first("strength-beginner-10", "floor-band"), ["squat", "band-bridge", "plank", "calf-raise"]);
  assert.deepEqual(first("strength-gear-15", "stand-band"), ["band-walk", "monster-walk", "band-squat", "band-kickback", "band-row", "band-pull-apart"]);
  assert.deepEqual(first("strength-gear-15", "stand-none"), [null, null, null, null, null, null], "밴드 15분은 맨몸 조합에 안 보임");
});

test("옛 프로그램 6 = 같은 틀: 근력은 날(A · B)마다 칸(부위 · 꼴) + 옛 동작 · 옛 값 · 조합 안이면 옛 동작 먼저 / 스트레칭 · 고관절은 서서 틀 + 바닥 판은 풀어 주기", () => {
  const parse = (text) => Number(text.match(/(\d+)/)[1]);
  for (const old of GYM_PROGRAMS) {
    const program = programs.find((item) => item.id === old.id);
    if (program.kind === "cooldown") {
      assert.ok(["stretch", "hip"].includes(program.id), program.id);
      assert.equal(routineOf(program.floor)?.kind, "release", `${program.id} 바닥 판`);
      for (const step of program.slots) {
        assert.ok(slots.cooldown[step.slot], `${program.id} 칸 ${step.slot}`);
        for (const id of step.prefer ?? []) assert.ok(slots.cooldown[step.slot].moves.map(idOf).includes(id), `${program.id} ${step.slot} ${id}`);
      }
      // 옛 글의 늘이기 이름이 사전 동작으로 풀리고 그 동작이 이 틀의 먼저 쓸 동작에 있음(엉덩이 앞 · 종아리 …).
      const preferred = new Set(program.slots.flatMap((step) => step.prefer ?? []));
      const names = old.phases.flat(2).map((item) => item[0]).filter((name) => byId.get(doc.names[name])?.group === "stretch");
      for (const name of names) assert.ok(preferred.has(doc.names[name]), `${program.id} ${name}`);
      continue;
    }
    assert.equal(program.phases.length, old.phases.length, old.id);
    program.phases.forEach((phase, i) => {
      for (const [d, oldDay] of [["A", old.phases[i][0]], ["B", old.phases[i][1]]]) {
        const all = phase[d];
        // 옛 동작 칸(앞) + 첫걸음 ~ 입문에서 분이 모자라 더한 칸(뒤 · 옛 동작 · 값 · 먼저 쓸 동작 없음).
        const steps = all.filter((step) => step.from);
        const added = all.slice(steps.length);
        assert.equal(steps.length, oldDay.length, `${old.id} ${i}${d}`);
        assert.deepEqual(all.slice(0, steps.length), steps, `${old.id} ${i}${d} 옛 칸 먼저`);
        // 엉덩이 6주 0B · 1A · 2A 는 다리 칸 하나 더(수준 3 서서 · 맨몸 분 맞추기).
        assert.equal(added.length, old.id === "glute" && ["0B", "1A", "2A"].includes(`${i}${d}`) ? 2 : 1, `${old.id} ${i}${d} 더한 칸`);
        for (const step of added) {
          assert.deepEqual(Object.keys(step).filter((key) => !["slot", "part", "patterns", "alt"].includes(key)), [], `${old.id} ${i}${d} 더한 칸 ${step.slot}`);
          assert.ok(DICT_PARTS.has(step.part) && (step.alt === true) !== !!step.patterns, `${old.id} ${i}${d} 더한 칸 ${step.slot}`);
          // 정한 꼴 칸이면 그날 같은 부위 칸에 없던 꼴(돌려 쓰기 칸은 부위 칸 하나 더 · 엉덩이 6주 = 엉덩이 12분처럼).
          if (step.patterns) assert.ok(!steps.some((each) => each.part === step.part && step.patterns.some((pattern) => each.patterns.includes(pattern))), `${old.id} ${i}${d} 더한 칸 ${step.slot} = 그날 없던 꼴`);
        }
        assert.equal(new Set(all.map((step) => step.slot)).size, all.length, `${old.id} ${i}${d} 칸 이름`);
        steps.forEach((step, j) => {
          const [name, value] = oldDay[j];
          const from = kitById.get(step.from);
          assert.equal(step.from, doc.names[name] ?? moves.find((move) => move.name === name)?.id, `${old.id} ${name}`);
          assert.equal(step.part, from.part, `${old.id} ${name} 부위`);
          assert.equal(step.patterns[0], from.pattern, `${old.id} ${name} 꼴(첫째 = 옛 동작 꼴 · 뒤 = 대신 쓸 동작 꼴)`);
          assert.equal(step[from.dose.unit], parse(value), `${old.id} ${name} 값 · 단위`);
          checkPrefer(`${old.id} ${i}${d} ${step.slot}`, step, step.prefer, false);
          for (const setup of K.KIT_SETUPS) {
            const key = K.setupKey(setup);
            if (K.strengthOk(from, setup, 8)) assert.equal(step.prefer?.[key]?.[0], step.from, `${old.id} ${name} ${key}: 조합 안이면 옛 동작 그대로`);
          }
        });
      }
    });
  }
});

// ── 옛 근력 27동작 → 사전 하나(근육 지도 · 프로그램이 사전을 읽게) ──

test("옛 이름 → 사전 id: train-gym 27동작 · 프로그램 · 헬스 루틴 이름이 전부 풀림 · 근육 지도 값(주 · 돕는 근육)이 사전과 같음", () => {
  const resolve = (name) => doc.names[name] ?? moves.find((move) => move.name === name)?.id;
  for (const gym of GYM_MOVES) {
    assert.equal(resolve(gym.name), gym.id, gym.name);
    const move = byId.get(gym.id);
    assert.deepEqual(move.muscles.slice(0, 2), [gym.muscle, gym.help], `${gym.id} 근육 지도`);
  }
  const programNames = GYM_PROGRAMS.flatMap((program) => program.phases.flat(2).map((item) => item[0]));
  const routineNames = GYM_ROUTINES.flatMap((routine) => routine.moves.map((move) => move.name));
  for (const name of new Set([...programNames, ...routineNames])) assert.ok(byId.get(resolve(name)), `${name} 가 사전에 안 풀림`);
  for (const [name, id] of Object.entries(doc.names)) {
    assert.ok(byId.get(id), `${name} → ${id}`);
    assert.ok(!moves.some((move) => move.name === name), `${name}: 사전 이름과 같으면 표에 안 적음`);
  }
});

// ── 줄이 정해진 루틴(드릴 · 풀어 주기) ──

const SWITCH_SEC = 10;
const itemSeconds = (item) => {
  const dose = byId.get(item.move).dose;
  const work = item.sec ?? (item.reps != null ? item.reps * (dose.tempoSec ?? 3) : item.m * 1);
  return item.sets * (work * (dose.perSide ? 2 : 1) + (item.restSec ?? 0)) + SWITCH_SEC;
};

test("드릴 4 · 풀어 주기 3: 동작이 사전에 있고 묶음에 맞음 · 값 단위 = 동작 기준 단위 · 숫자 올바름 · 잰 분 ±20% · 풀어 주기는 바닥 · 폼롤러만", () => {
  for (const routine of routines.filter((item) => item.kind === "drill" || item.kind === "release")) {
    assert.ok(routine.items.length >= 3, routine.id);
    for (const item of routine.items) {
      const move = byId.get(item.move);
      assert.ok(move, `${routine.id} → 없는 동작 ${item.move}`);
      assert.ok(ALLOWED[routine.kind].includes(move.group), `${routine.id} 에 ${move.group} 동작 ${item.move}`);
      assert.ok(item.slot, `${routine.id} ${item.move} 칸`);
      const units = ["reps", "sec", "m"].filter((unit) => item[unit] !== undefined);
      assert.deepEqual(units, [move.dose.unit], `${routine.id} ${item.move} 단위`);
      assert.ok(Number.isInteger(item[move.dose.unit]) && item[move.dose.unit] > 0, `${routine.id} ${item.move} 값`);
      assert.ok(Number.isInteger(item.sets) && item.sets >= 1 && item.sets <= 5, `${routine.id} ${item.move} 세트`);
      if (item.restSec !== undefined) assert.ok(Number.isInteger(item.restSec) && item.restSec > 0 && item.restSec <= 90);
      if (routine.kind === "release") assert.ok(move.stance === "floor" || move.gear === "foam", `${routine.id} ${item.move} 바닥 · 폼롤러`);
    }
    const minutes = routine.items.reduce((sum, item) => sum + itemSeconds(item), 0) / 60;
    assert.ok(within(minutes * 60, routine.minutes), `${routine.id}: ${minutes.toFixed(1)}분 / ${routine.minutes}분`);
  }
  for (const routine of routines.filter((item) => item.kind === "release")) assert.equal(routine.floor, true, `${routine.id} 바닥 OK 일 때만`);
});

// ── lib/kit 으로 뽑기(틀 = 위 R · 동작 = 사전) ──

const EASY = [...routines.filter((item) => item.kind === "warmup" || item.kind === "cooldown"), ...programs.filter((item) => item.kind === "cooldown").map((item) => ({ ...item, id: programTemplate(item.id) }))];
const buildEasy = (routine, input) => (routine.kind === "warmup" ? K.buildWarmup : K.buildCooldown)({ moves: kitMoves, routines: R, template: routine.id, minutes: routine.minutes, ...input });

/** 14날 이어 뽑기(날마다 최근 2번 = 앞 두 날): 다른 목록 수 · 연달아 같은 목록 수 · 잰 분. */
function fortnight(build) {
  let recent = [];
  let prev = null;
  let repeats = 0;
  const seen = new Set();
  const seconds = [];
  for (let n = 0; n < 14; n += 1) {
    const routine = build({ date: day(n), recent });
    const list = listOf(routine);
    if (list === prev) repeats += 1;
    prev = list;
    seen.add(list);
    seconds.push(routine.seconds);
    recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
  }
  return { distinct: seen.size, repeats, seconds };
}

test("lib/kit 뽑기: 준비 7 · 마무리 6 · 스트레칭 · 고관절 프로그램 × 수준 9 × 100번 → 바닥 · 도구 · 꼭 필요한 것 0 · 칸 후보 밖 0", () => {
  for (const routine of EASY)
    for (const level of LEVELS) {
      let recent = [];
      for (let n = 0; n < 100; n += 1) {
        const out = buildEasy(routine, { date: day(n), level, recent });
        assert.equal(out.template, routine.id);
        for (const item of out.items) {
          assert.ok(easyOk(byId.get(item.move)), `${routine.id} ${level} ${item.move}`);
          assert.ok(slots[routine.kind].hasOwnProperty(item.slot) && slots[routine.kind][item.slot].moves.map(idOf).includes(item.move), `${routine.id} ${item.slot} ${item.move}`);
        }
        recent = [K.picksOf(out.items), ...recent].slice(0, 2);
      }
    }
});

test("12/12 규칙: 준비 · 마무리 틀 전부 × 수준 9 — 14날 이어 뽑기 → 다른 목록 10개 이상(3분 틀은 7개) · 연달아 같은 목록 0", () => {
  for (const routine of EASY)
    for (const level of LEVELS) {
      const { distinct, repeats } = fortnight((input) => buildEasy(routine, { ...input, level }));
      assert.equal(repeats, 0, `${routine.id} ${level}`);
      assert.ok(distinct >= (routine.minutes >= 5 ? 10 : 7), `${routine.id} ${level}: 다른 목록 ${distinct}`);
    }
});

test("5분 틀 = 부위 4곳 이상 · 10분 틀 = 5곳(준비 · 마무리 틀 · 뽑힌 동작의 부위 · 온몸을 한 곳으로 셈)", () => {
  for (const routine of EASY.filter((item) => !item.id.startsWith("program-")).filter((item) => item.minutes === 5 || item.minutes === 10))
    for (const level of LEVELS)
      for (let n = 0; n < 14; n += 1) {
        const parts = new Set(buildEasy(routine, { date: day(n), level }).items.map((item) => kitById.get(item.move).part));
        assert.ok(parts.size >= (routine.minutes === 5 ? 4 : 5), `${routine.id} ${level} ${day(n)}: ${[...parts]}`);
      }
});

// 근력 · 프로그램: lib/kit buildStrength 그대로(칸 = 위에서 lib/kit 과 같음을 본 표 · 프로그램 날은 부은 표).
const STRENGTH = [
  ...routines.filter((item) => item.kind === "strength").map((item) => ({ key: item.id, focus: item.focus, minutes: item.minutes, band: item.band })),
  ...programs.filter((item) => item.kind === "strength").flatMap((program) =>
    program.phases.flatMap((_, i) => ["A", "B"].map((d) => ({ key: `${program.id}:${i}${d}`, focus: programFocus(program.id, i, d), minutes: program.minutes, program: true }))),
  ),
];
const buildStrength = (item, setup, input) => K.buildStrength({ moves: kitMoves, routines: R, template: item.key, minutes: item.minutes, setup, focus: item.focus, ...input });

// 근력 합격선(12/12 탑 결정): 다른 목록 수는 안 보고 — 연달아 같은 목록 0 · 꼴 돌려 쓰기 · 정한 꼴 안 · 조합 밖 0.
// 꼴 돌려 쓰기 = 번갈아 칸이 직전에 쓴 무리의 다음 무리(lib/kit nextGroup · 오늘 칸 후보에 동작이 있는 무리만),
// 그 무리에 오늘 이 칸이 쓸 수 있는 동작(이 목록에 아직 없음 · 최근 2번에 안 씀 · 밴드 칸이면 밴드)이 남아 있을 때.
// (lib/kit 은 최근 2번 빼기를 꼴보다 먼저 봐요 — 정한 꼴 동작이 다 최근에 쓰였으면 다른 꼴이 나올 수 있음, 보고에 적음.)
const tableOf = (item) => R.strength.find((table) => table.id === item.key);

test("근력 12 · 프로그램 날 × 조합 4 × 수준 9 — 14날 이어 뽑기 → 연달아 같은 목록 0 · 꼴 돌려 쓰기 · 정한 꼴 안 · 조합 밖 0", () => {
  let turns = 0;
  for (const item of STRENGTH)
    for (const setup of K.KIT_SETUPS) {
      if (item.band && !setup.band) {
        assert.equal(buildStrength(item, setup, { date: day(0), level: 5 }).items.length, 0, "밴드 15분은 밴드일 때만");
        continue;
      }
      const table = tableOf(item);
      for (const level of LEVELS) {
        const where = `${K.setupKey(setup)} ${item.key} ${level}`;
        const pool = kitMoves.filter((move) => K.strengthOk(move, setup, level));
        let prev = null;
        let older = null;
        const { repeats } = fortnight((input) => {
          const out = buildStrength(item, setup, { ...input, level });
          const seenSlot = new Set();
          out.items.forEach((row, i) => {
            const move = kitById.get(row.move);
            assert.ok(K.strengthOk(move, setup, level), `${where} ${row.move} 조합 밖`);
            const slot = table.slots.find((each) => each.slot === row.slot);
            assert.ok(slot, `${where} 칸 ${row.slot}`);
            const fixed = (each) => !slot.patterns || slot.patterns.includes(each.pattern);
            // 같은 칸 둘째 줄 = 모자라서 더한 다음 후보(정한 꼴 안만 봄).
            if (seenSlot.has(row.slot)) return assert.ok(fixed(move), `${where} ${row.slot} 더한 ${row.move} 꼴`);
            seenSlot.add(row.slot);
            const earlier = new Set(out.items.slice(0, i).map((each) => each.move));
            const part = pool.filter((each) => each.part === slot.part);
            const stale = new Set([...(prev ?? []), ...(older ?? [])].map((each) => each.move));
            const free = part.filter((each) => !earlier.has(each.id) && !stale.has(each.id) && (move.gear !== "band" || each.gear === "band"));
            const before = prev && kitById.get(prev.find((each) => each.slot === row.slot)?.move ?? "");
            // 정한 꼴 칸: 쓸 수 있는 그 꼴 동작이 남아 있으면 그 꼴.
            if (slot.patterns && free.some(fixed)) assert.ok(fixed(move), `${where} ${row.slot} ${row.move} 꼴 ${move.pattern}`);
            const last = before ? K.groupOf(slot.part, before.pattern) : -1;
            if (!slot.alt || last < 0) return;
            const available = K.ALTERNATE[slot.part].map((_, g) => g).filter((g) => part.some((each) => K.groupOf(slot.part, each.pattern) === g));
            const want = K.nextGroup(available, last, 0, false);
            if (!free.some((each) => fixed(each) && K.groupOf(slot.part, each.pattern) === want)) return;
            assert.equal(K.groupOf(slot.part, move.pattern), want, `${where} ${input.date} ${row.slot}: ${before.id} → ${row.move} 꼴 돌려 쓰기`);
            turns += 1;
          });
          older = prev;
          prev = out.items;
          return out;
        });
        assert.equal(repeats, 0, `${where}: 연달아 같은 목록`);
      }
    }
  assert.ok(turns > 1000, `꼴 돌려 쓰기 본 수 ${turns}`);
});

// 12/12 탑 결정: 모자라면 같은 칸 다음 후보 → 쉬기 60초 → 세트(첫걸음 1 · 입문 2) → 그래도 모자라면 그 시간 그대로.
// 그 마지막 경우만 tests/support/kit-time.mjs 의 TIME_SHORT 에 [틀, 수준, 조합, 밖인 날 수, 가장 짧은 분, 가장 긴 분]으로 정확히 적어 둬요.
test("틀 전부(준비 · 마무리 · 근력 12 · 프로그램) × 수준 9 × 조합 4 × 14날: 잰 분 = 목표 ±20% · 3분 이상 — 밖인 곳 = TIME_SHORT 그대로", () => {
  assert.deepEqual(timeMisses(K, R, kitMoves), TIME_SHORT);
  // 12/12 탑 결정: 수준 규칙(0~2 = 1세트 · 쉬기 60초까지)은 그대로 — 못 닿는 곳은 첫걸음(수준 0~2)만(화면엔 잰 분).
  for (const row of TIME_SHORT) assert.ok(row[1] <= 2, `TIME_SHORT 수준 ${row[1]}: ${row.join(" ")}`);
});
