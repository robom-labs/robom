// 근력 · 준비 · 마무리 계산(lib/kit, REVISION §64 · 21-P1) 시험.
// 합격선: 64-1 라(오늘만 · 하루 넘김 · 3일 · 되돌리기) · 64-2 바 · 64-3 마의 계산 줄 · 64-10 10(수준 9 × 조합 4 × 초점 8).
// 자료 = 진짜 사전 data/moves/moves.json 판 2(21-D1) + 루틴 틀 routines.json 판 2(21-D2) — tests/support/kit-data.mjs 로 읽어 lib/kit 에 넘겨요.
//   node --experimental-strip-types --test tests/kit*.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { KIT_MOVES: moves, KIT_ROUTINES_ALL, bindKit } = await import("./support/kit-data.mjs");
const KIT = await import("../lib/kit/index.ts");
const K = bindKit(KIT);
const { timeMisses, TIME_SHORT } = await import("./support/kit-time.mjs");

const byId = new Map(moves.map((move) => [move.id, move]));
const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const SN = { floor: false, band: false };
const SB = { floor: false, band: true };
const FN = { floor: true, band: false };
const FB = { floor: true, band: true };
/** "2026-12-12" 에서 n 날 뒤. */
const day = (n) => new Date(Date.UTC(2026, 11, 12 + n)).toISOString().slice(0, 10);
const ids = (routine) => routine.items.map((item) => item.move).join(",");
const within = (seconds, minutes) => Math.abs(seconds / 60 - minutes) <= minutes * K.TIME_SLACK + 1e-9;
/** 칸 · 차례가 같은 자리끼리 짝(직전과 같은 동작인지 볼 때). */
function sameSpots(prev, next) {
  const out = [];
  const places = K.placesOf(next.map((pick) => pick.slot));
  next.forEach((pick, i) => {
    const before = K.previousAt(prev, places[i]);
    if (before) out.push([places[i], before, pick.move]);
  });
  return out;
}

// ── 64-1 자리 · 도구 ──

test("자리 · 도구: 처음엔 서서 · 맨몸 · 시트를 그냥 닫으면 한 번 더 묻고 그 뒤로는 안 물음", () => {
  let state = K.emptySetup();
  assert.deepEqual(K.setupFor(state, day(0)), SN);
  assert.equal(K.shouldAsk(state), true);
  state = K.closeSheet(state);
  assert.equal(K.shouldAsk(state), true, "닫은 뒤 다음 근력 때 한 번 더");
  state = K.closeSheet(state);
  assert.equal(K.shouldAsk(state), false, "두 번 닫으면 안 물음");
  const answered = K.answerSheet(K.emptySetup(), FB);
  assert.equal(K.shouldAsk(answered), false, "두 번 누르면 끝 · 둘째부터 시트 0번");
  assert.deepEqual(K.setupFor(answered, day(0)), FB);
});

test("자리 · 도구: 칩 = 오늘만 · 하루 넘기면 기본으로 · 기본과 같아지면 오늘만 지움", () => {
  let state = K.answerSheet(K.emptySetup(), SN);
  ({ state } = K.toggleToday(state, "floor", day(0)));
  assert.deepEqual(K.setupFor(state, day(0)), FN);
  assert.equal(K.isTodayOnly(state, day(0)), true);
  assert.deepEqual(K.setupFor(state, day(1)), SN, "다음 날은 기본");
  assert.equal(K.rollover(state, day(1)).today, null, "하루 넘김이 오늘만을 버림");
  assert.equal(K.rollover(state, day(0)), state, "같은 날은 그대로");
  ({ state } = K.toggleToday(state, "floor", day(0)));
  assert.equal(state.today, null, "다시 누르면 기본과 같아 오늘만 없음");
  assert.deepEqual(K.setupFor(state, day(0)), SN);
});

test("자리 · 도구: 같은 쪽으로 3일 이어 바꾸면 기본이 바뀌고 [되돌리기] 됨", () => {
  let state = K.answerSheet(K.emptySetup(), SN);
  let promoted = null;
  for (let n = 0; n < 3; n += 1) {
    ({ state, promoted } = K.toggleToday(K.rollover(state, day(n)), "band", day(n)));
    if (n < 2) assert.equal(promoted, null, `${n + 1}일째는 아직`);
  }
  assert.deepEqual(promoted, SN, "셋째 날 기본이 바뀜(되돌릴 값 = 옛 기본)");
  assert.deepEqual({ floor: state.floor, band: state.band }, SB);
  assert.equal(state.today, null);
  assert.deepEqual(K.setupFor(state, day(5)), SB, "그 뒤로는 기본이 밴드");
  const undone = K.undoPromote(state, promoted, day(2));
  assert.deepEqual({ floor: undone.floor, band: undone.band }, SN, "[되돌리기] = 옛 기본");
  assert.deepEqual(K.setupFor(undone, day(2)), SB, "오늘은 바꾼 쌍 그대로(오늘만)");
  assert.deepEqual(K.setupFor(undone, day(3)), SN);
});

test("자리 · 도구: 하루를 건너뛰거나 다른 쌍이면 3일 셈이 이어지지 않음 · [계속 이렇게] · 설정 · 망가진 값", () => {
  let state = K.answerSheet(K.emptySetup(), SN);
  let promoted = null;
  for (const n of [0, 1, 3]) ({ state, promoted } = K.toggleToday(state, "floor", day(n)));
  assert.equal(promoted, null, "0 · 1 · 3일은 이어진 3일이 아님");
  ({ state } = K.toggleToday(state, "band", day(4)));
  ({ state, promoted } = K.chooseToday(state, FN, day(5)));
  assert.equal(promoted, null, "가운데 날이 다른 쌍(바닥 · 밴드)");
  const kept = K.keepToday(state, day(5));
  assert.deepEqual({ floor: kept.floor, band: kept.band }, FN, "[계속 이렇게] = 오늘 쌍이 기본");
  const set = K.setDefault(state, FB);
  assert.deepEqual(K.setupFor(set, day(5)), FB, "설정 › 근력 › 자리 · 도구");
  assert.deepEqual(K.readSetup({ floor: "yes", today: { floor: 1 } }), K.emptySetup());
  assert.deepEqual(K.readSetup(JSON.parse(JSON.stringify(state))), state, "저장 · 읽기 그대로");
});

// ── 씨앗 ──

test("씨앗: 같은 글이면 같은 수 · 다른 글이면 다른 수 · 0 이상 1 미만", () => {
  const a = K.seededRandom("2026-12-12|kit");
  const b = K.seededRandom("2026-12-12|kit");
  const c = K.seededRandom("2026-12-13|kit");
  const first = Array.from({ length: 50 }, () => a());
  assert.deepEqual(Array.from({ length: 50 }, () => b()), first);
  assert.notDeepEqual(Array.from({ length: 50 }, () => c()), first);
  assert.ok(first.every((x) => x >= 0 && x < 1));
  // 앱 복사본이 같은지 볼 값(FNV-1a · mulberry32).
  assert.equal(K.hashSeed(""), 0x811c9dc5);
  assert.equal(K.hashSeed("a"), 0xe40c292c);
  assert.equal(K.hashSeed("러닝봄"), K.hashSeed("러닝봄"));
});

// ── 거르기 · 조합 ──

test("거르기: 조합은 포함 관계(바닥 OK ⊃ 서서 · 밴드 ⊃ 맨몸) · 덤벨 · 폼롤러는 늘 밖", () => {
  for (const move of moves) {
    if (K.inSetup(move, SN)) for (const setup of K.KIT_SETUPS) assert.ok(K.inSetup(move, setup), `${move.id} 서서 · 맨몸 → 모든 조합`);
    if (K.inSetup(move, SB)) assert.ok(K.inSetup(move, FB), move.id);
    if (K.inSetup(move, FN)) assert.ok(K.inSetup(move, FB), move.id);
    if (move.gear === "dumbbell" || move.gear === "foam") for (const setup of K.KIT_SETUPS) assert.ok(!K.inSetup(move, setup), move.id);
  }
});

test("거르기(사전 판 2): 네 조합 × 부위 5 = 27 · 39 · 46 · 61(§64-3 가 표)", () => {
  const want = {
    "stand-none": { leg: 6, hip: 4, core: 4, upper: 4, foot: 9 },
    "stand-band": { leg: 8, hip: 9, core: 5, upper: 8, foot: 9 },
    "floor-none": { leg: 8, hip: 11, core: 11, upper: 7, foot: 9 },
    "floor-band": { leg: 10, hip: 18, core: 13, upper: 11, foot: 9 },
  };
  const sums = { "stand-none": 27, "stand-band": 39, "floor-none": 46, "floor-band": 61 };
  for (const setup of K.KIT_SETUPS) {
    const key = K.setupKey(setup);
    const got = K.countByPart(moves, setup);
    assert.deepEqual(got, want[key], key);
    assert.equal(Object.values(got).reduce((sum, n) => sum + n, 0), sums[key], key);
    for (const part of K.KIT_PARTS) assert.ok(got[part] >= 4, `${key} ${part} 4동작 이상`);
  }
});

test("거르기: 자동 문 — 꼭 필요한 것 · 걸 곳 · 덤벨 · 폼롤러 0 · 뜀은 첫걸음 ~ 입문 0 · 근력은 종아리만 초급부터", () => {
  for (const move of moves)
    for (const level of LEVELS) {
      if (move.need || move.gear === "dumbbell" || move.gear === "foam") for (const kind of ["warmup", "cooldown", "strength"]) assert.equal(K.autoOk(move, kind, level), false, move.id);
      if (move.jump && level <= 3) assert.equal(K.autoOk(move, "warmup", level), false, move.id);
      if (move.jump && move.part !== "foot") assert.equal(K.autoOk(move, "strength", level), false, move.id);
      if (move.stars > K.maxStars(level)) assert.equal(K.autoOk(move, "strength", level), false, move.id);
    }
  assert.equal(K.autoOk(byId.get("pogo"), "strength", 3), false);
  assert.equal(K.autoOk(byId.get("pogo"), "strength", 4), true, "pogo 는 초급부터 종아리 칸");
});

test("준비 · 마무리 후보(routines.json 판 2): 준비 32 · 마무리 20 · 전부 서서 · 맨몸 · 꼭 필요한 것 없음", () => {
  assert.equal(K.allCandidates("warmup").length, 32);
  assert.equal(K.allCandidates("cooldown").length, 20);
  for (const kind of ["warmup", "cooldown"])
    for (const id of K.allCandidates(kind)) {
      const move = byId.get(id);
      assert.ok(move, `${kind} 후보 ${id} 가 자료에 있음`);
      assert.ok(K.easyOk(move), `${kind} 후보 ${id} 서서 · 맨몸`);
    }
});

// ── 64-2 준비 · 마무리 ──

const build = (template, input) => (template.kind === "warmup" ? K.buildWarmup : K.buildCooldown)({ moves, template: template.id, minutes: template.minutes, ...input });

test("64-2 바: 준비 7틀 · 마무리 6틀 × 수준 9 × 100번 → 바닥 · 도구 · 꼭 필요한 것 0", () => {
  assert.equal(K.EASY_TEMPLATES.filter((item) => item.kind === "warmup").length, 7);
  assert.equal(K.EASY_TEMPLATES.filter((item) => item.kind === "cooldown").length, 6);
  let count = 0;
  for (const template of K.EASY_TEMPLATES)
    for (const level of LEVELS) {
      let recent = [];
      for (let n = 0; n < 100; n += 1) {
        const routine = build(template, { date: day(n), level, recent });
        for (const item of routine.items) {
          const move = byId.get(item.move);
          assert.ok(move.stance === "stand" && move.gear === "none" && !move.need, `${template.id} ${level} ${item.move}`);
          count += 1;
        }
        recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
      }
    }
  assert.ok(count > 50_000);
});

// 12/12 총괄 결정: 5분 넘는 틀(준비 · 마무리 모두)은 칸마다 후보 4개 이상. 모자란 칸은 까닭이 정해진 칸만:
//   P(온몸 데우기 = 걷기 · 조깅 · 팔 벌려 딛기 3개 · 제자리 틀은 2개 · 중급부터 하이 니 · 잔발 더해 5개) · W(온몸 정리 동작 2개) ·
//   D(첫걸음 ~ 입문은 A 마치만) · S(가속 1개) · 고정 칸 ·
//   마무리 G(자료 방 21-D2 결정: 서서 하는 엉덩이 늘이기가 사전에 3개뿐 — routines.test 의 SHORT 표와 같음).

test("64-2 라: 5분 넘는 틀은 칸마다 후보 4개 이상(걷기 분 칸 · W · D · S · 고정 칸만 예외)", () => {
  for (const template of K.EASY_TEMPLATES) {
    if (template.minutes < 5) continue;
    const fillAt = template.slots.findIndex((slot) => slot.fill);
    for (const level of LEVELS)
      template.slots.forEach((spec, i) => {
        if (spec.fixed || i === fillAt || spec.slot === "W" || spec.slot === "S") return;
        if (template.kind === "cooldown" && spec.slot === "G") return assert.equal(K.easySlotPool(template, i, level, moves).length, 3);
        if (spec.slot === "P" && level <= 4) return;
        if (spec.slot === "D" && level <= 3) return;
        const pool = K.easySlotPool(template, i, level, moves);
        assert.ok(pool.length >= 4, `${template.id} ${level} ${spec.slot}#${i}: 후보 ${pool.length}`);
      });
  }
});

test("64-2 바: 모든 틀 14번 이어 뽑기 → 연달아 같은 목록 0 · 다른 목록 10개 이상(3분 틀은 7개) · 칸마다 직전과 같은 동작 0", () => {
  for (const template of K.EASY_TEMPLATES)
    for (const level of LEVELS)
      for (const start of [0, 30, 60]) {
        let recent = [];
        const seen = new Set();
        let prev = null;
        for (let n = 0; n < 14; n += 1) {
          const routine = build(template, { date: day(start + n), level, recent });
          const picks = K.picksOf(routine.items);
          if (prev) {
            assert.notEqual(ids(routine), prev.map((pick) => pick.move).join(","), `${template.id} ${level} ${start + n}일째`);
            for (const [place, before, now] of sameSpots(prev, picks)) {
              const at = template.slots.findIndex((slot, i) => slot.slot === place.slot && template.slots.slice(0, i).filter((other) => other.slot === place.slot).length === place.nth);
              if (K.easySlotPool(template, at, level, moves).length >= 2) assert.notEqual(now, before, `${template.id} ${level} ${place.slot}#${place.nth} ${start + n}일째`);
            }
          }
          seen.add(ids(routine));
          prev = picks;
          recent = [picks, ...recent].slice(0, 2);
        }
        const bound = template.minutes >= 5 ? 10 : 7;
        assert.ok(seen.size >= bound, `${template.id} ${level} ${start}: 다른 목록 ${seen.size} < ${bound}`);
      }
});

test("64-2 바: 틀마다 잰 분 = 목표 분 ±20%(수준 9 × 날 5) · 사이 분 3~20분도", () => {
  for (const template of K.EASY_TEMPLATES)
    for (const level of LEVELS)
      for (let n = 0; n < 5; n += 1) {
        const routine = build(template, { date: day(n), level });
        assert.ok(within(routine.seconds, template.minutes), `${template.id} ${level}: ${(routine.seconds / 60).toFixed(1)}분`);
      }
  for (let minutes = 3; minutes <= 20; minutes += 1)
    for (const level of [0, 4, 8])
      for (const next of ["run", "walk", "strength"]) {
        const warm = K.buildWarmup({ moves, date: day(minutes), minutes, level, next });
        const cool = K.buildCooldown({ moves, date: day(minutes), minutes, level, next });
        assert.ok(within(warm.seconds, minutes), `준비 ${minutes}분 ${level} ${next}: ${(warm.seconds / 60).toFixed(1)}`);
        assert.ok(within(cool.seconds, minutes), `마무리 ${minutes}분 ${level} ${next}: ${(cool.seconds / 60).toFixed(1)}`);
        assert.ok(warm.items.length >= 3 && cool.items.length >= 3);
      }
});

test("64-2 바: 5분 틀 = 부위 4곳 이상 · 10분 틀 = 5곳(칸 표의 부위 · 온몸 칸 P · W 를 한 곳으로 셈)", () => {
  for (const template of K.EASY_TEMPLATES.filter((item) => item.minutes === 5 || item.minutes === 10))
    for (const level of LEVELS)
      for (let n = 0; n < 10; n += 1) {
        const parts = new Set(build(template, { date: day(n), level }).items.flatMap((item) => K.SLOT_PARTS[item.slot]));
        assert.ok(parts.size >= (template.minutes === 5 ? 4 : 5), `${template.id} ${level}: ${[...parts]}`);
      }
});

test("64-2 바: 근력만 있는 줄의 준비 = 제자리 틀 · 길 동작 0", () => {
  for (const level of LEVELS)
    for (let n = 0; n < 100; n += 1) {
      const routine = K.buildWarmup({ moves, date: day(n), minutes: 3 + (n % 15), level, next: "strength" });
      assert.equal(routine.template, K.routines.pick.warmup.strength);
      for (const item of routine.items) assert.notEqual(byId.get(item.move).space, "lane", `${level} ${item.move}`);
    }
});

test("64-2 라: 수준 — 첫걸음 ~ 입문 뜀 0 · 드릴은 A 마치만 · 가속 없음 · 늘이기 20초 / 초급부터 30초 · 잔발 · 하이 니는 중급부터 P 칸", () => {
  for (const template of K.EASY_TEMPLATES)
    for (const level of LEVELS)
      for (let n = 0; n < 20; n += 1) {
        const routine = build(template, { date: day(n), level });
        for (const item of routine.items) {
          const move = byId.get(item.move);
          if (level <= 3) {
            assert.ok(!move.jump, `${template.id} ${level} 뜀 ${item.move}`);
            if (item.slot === "D") assert.equal(item.move, "a-march");
            assert.notEqual(item.slot, "S");
            assert.ok(move.stars <= 2, `${item.move} ★${move.stars}`);
          }
          if (move.group === "stretch" && move.dose.unit === "sec" && move.part !== "whole") assert.equal(item.sec, level <= 3 ? 20 : 30, `${item.move} ${level}`);
          if (item.slot === "P" && level < 5) assert.ok(!["high-knees", "fast-feet"].includes(item.move), `${level} P ${item.move}`);
        }
      }
});

test("64-2 라: 같은 날 · 같은 블록 = 같은 목록 · [↻] = 다른 목록 · 다른 블록(소금) = 따로", () => {
  for (const template of K.EASY_TEMPLATES)
    for (const level of [2, 5]) {
      const a = build(template, { date: day(0), level });
      assert.equal(ids(build(template, { date: day(0), level })), ids(a));
      let before = a;
      for (let reroll = 1; reroll <= 5; reroll += 1) {
        const again = build(template, { date: day(0), level, reroll });
        assert.notEqual(ids(again), ids(before), `${template.id} ${level} [↻] ${reroll}`);
        before = again;
      }
    }
  const one = K.buildWarmup({ moves, date: day(0), minutes: 8, level: 4, salt: "a" });
  const other = K.buildWarmup({ moves, date: day(0), minutes: 8, level: 4, salt: "b" });
  assert.equal(one.template, other.template);
});

test("64-2 나 · 라: 틀 고르기 — 근력뿐 = 제자리 · 걷기 = 3분 · 그 분 이하 가장 긴 틀 · 긴 달리기 뒤 = 장거리 뒤 · 옛 id 그대로 열림", () => {
  assert.equal(K.warmupTemplateFor({ minutes: 12, next: "strength" }).id, "warmup-spot-5");
  assert.equal(K.warmupTemplateFor({ minutes: 3, next: "walk" }).id, "warmup-walk-3");
  assert.equal(K.warmupTemplateFor({ minutes: 12, next: "walk" }).id, "warmup-dynamic-8", "걷기 앞은 드릴 · 가속 틀 없음");
  assert.equal(K.warmupTemplateFor({ minutes: 4, next: "run" }).id, "warmup-easy-5", "걷기 칸 없는 3분 틀 대신 5분 틀을 줄여 맞춤");
  assert.equal(K.warmupTemplateFor({ minutes: 7, next: "run" }).id, "warmup-easy-5");
  assert.equal(K.warmupTemplateFor({ minutes: 60, next: "run" }).id, "warmup-interval-12");
  assert.equal(K.warmupTemplateFor({ minutes: 15, next: "run", run: "race" }).id, "warmup-race-15");
  assert.equal(K.cooldownTemplateFor({ minutes: 9, next: "run" }).id, "cooldown-stretch-5");
  assert.equal(K.cooldownTemplateFor({ minutes: 9, next: "run", run: "long" }).id, "cooldown-long-15");
  // 옛 루틴 id: 준비 6 · 마무리 5 는 같은 id 의 틀, 폼롤러 8분은 풀어 주기(자동 아님).
  for (const id of ["warmup-easy-5", "warmup-dynamic-8", "warmup-interval-12", "warmup-cold-10", "warmup-walk-3", "warmup-race-15", "cooldown-stretch-5", "cooldown-full-10", "cooldown-calf-foot-6", "cooldown-hip-8", "cooldown-long-15"])
    assert.ok(K.easyTemplateById(id), id);
  assert.equal(K.easyTemplateById("cooldown-foam-8"), undefined);
  for (const id of ["strength-beginner-10", "strength-core-10", "strength-glute-12", "strength-calf-8", "strength-ankle-8", "strength-knee-12", "strength-full-20", "strength-gear-15"]) assert.ok(K.STRENGTH_ROUTINES[id], id);
});

test("64-2 나 · 라: 5℃ 아래면 추운 날 틀을 흐리게 제안 · 근력만 있는 날 · 추운 날 틀이면 안 함 · 인터벌 뒤 종아리 · 엉덩이 칸 먼저", () => {
  assert.equal(K.buildWarmup({ moves, date: day(0), minutes: 5, level: 4, tempC: 4.9 }).suggest, "warmup-cold-10");
  assert.equal(K.buildWarmup({ moves, date: day(0), minutes: 5, level: 4, tempC: 5 }).suggest, null);
  assert.equal(K.buildWarmup({ moves, date: day(0), minutes: 5, level: 4 }).suggest, null);
  assert.equal(K.buildWarmup({ moves, date: day(0), minutes: 5, level: 4, tempC: -3, next: "strength" }).suggest, null);
  assert.equal(K.buildWarmup({ moves, date: day(0), minutes: 10, level: 4, tempC: -3, template: "warmup-cold-10" }).suggest, null);
  const slots = K.buildCooldown({ moves, date: day(0), minutes: 10, level: 4, run: "interval" }).items.map((item) => item.slot).join("");
  assert.equal(slots, "WCCKGQMNU");
});

// ── 64-3 근력 ──

// 근력 틀 = routines.json 의 근력 8(초점 · 분). 다리 · 상체 초점은 자료에 틀이 없어 온몸 틀을 써요(보고에 적음).
const FOCUS_MINUTES = K.FOCUS_MINUTES;
const KIT_FOCUSES = ["full", "leg", "hip", "core", "upper", "foot", "knee", "ankle"];

test("64-3 마: 네 조합 × 근력 틀 전부(초점 8 · 분 · 밴드 15분 · 옛 루틴 8) × 100번 → 조합 밖 0 · 꼭 필요한 것 0 · 덤벨 0", () => {
  const runs = [...FOCUS_MINUTES, ...Object.values(K.STRENGTH_ROUTINES)];
  for (const setup of K.KIT_SETUPS)
    for (const { focus, minutes } of runs) {
      let recent = [];
      for (let n = 0; n < 100; n += 1) {
        const routine = K.buildStrength({ moves, date: day(n), minutes, setup, focus, level: n % 9, recent });
        if (focus === "band" && !setup.band) {
          assert.equal(routine.items.length, 0, "밴드 15분은 밴드일 때만");
          continue;
        }
        for (const item of routine.items) {
          const move = byId.get(item.move);
          assert.ok(K.inSetup(move, setup), `${K.setupKey(setup)} ${focus} ${item.move} 조합 밖`);
          assert.ok(!move.need && move.gear !== "dumbbell" && move.gear !== "foam", `${item.move}`);
          assert.equal(move.group, "strength");
        }
        recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
      }
    }
});

test("64-10 10: 수준 9 × 조합 4 × 초점 8 → 빈 루틴 0 · 첫걸음 ~ 입문 뜀 0 · ★3 이상 0", () => {
  for (const level of LEVELS)
    for (const setup of K.KIT_SETUPS)
      for (const focus of KIT_FOCUSES)
        for (const minutes of focus === "full" ? [10, 15, 20, 30] : FOCUS_MINUTES.filter((item) => item.focus === focus).map((item) => item.minutes).concat(FOCUS_MINUTES.some((item) => item.focus === focus) ? [] : [10])) {
          const routine = K.buildStrength({ moves, date: day(level), minutes, setup, focus, level });
          assert.ok(routine.items.length >= 3, `${level} ${K.setupKey(setup)} ${focus} ${minutes}: ${routine.items.length}`);
          if (level <= 3)
            for (const item of routine.items) {
              const move = byId.get(item.move);
              assert.ok(!move.jump && move.stars <= 2, `${level} ${focus} ${item.move}`);
              // 12/12 탑 결정: 모자라면 첫걸음(0~2)은 1세트 그대로 · 입문(3)은 2세트까지.
              assert.ok(item.sets <= (level <= 2 ? 1 : 2), `${level} ${focus} ${item.move} ${item.sets}세트`);
            }
          if (level === 4) for (const item of routine.items) assert.ok(byId.get(item.move).stars <= 3);
        }
});

test("64-3 마: 같은 초점 · 같은 분 8번 이어 뽑기 → 연달아 같은 목록 0 · 칸마다 직전과 같은 동작 0", () => {
  for (const setup of K.KIT_SETUPS)
    for (const { focus, minutes } of FOCUS_MINUTES) {
      if (focus === "band" && !setup.band) continue;
      for (const level of [0, 4, 7]) {
        let recent = [];
        let prev = null;
        for (let n = 0; n < 8; n += 1) {
          const routine = K.buildStrength({ moves, date: day(n * 3), minutes, setup, focus, level, recent });
          const picks = K.picksOf(routine.items);
          if (prev) {
            assert.notEqual(ids(routine), prev.map((pick) => pick.move).join(","), `${K.setupKey(setup)} ${focus} ${minutes} ${level} ${n}`);
            const table = K.strengthTableFor(focus, minutes, setup);
            for (const [place, before, now] of sameSpots(prev, picks)) {
              // 칸의 첫 줄만(첫걸음 ~ 입문이 모자라 더한 같은 칸 둘째 줄은 칸 뽑기가 아님).
              if (place.nth > 0) continue;
              const part = table.slots.find((slot) => slot.slot === place.slot).part;
              const pool = moves.filter((move) => K.strengthOk(move, setup, level) && move.part === part);
              if (pool.length >= table.slots.filter((slot) => slot.part === part).length + 1)
                assert.notEqual(now, before, `${K.setupKey(setup)} ${focus} ${minutes} ${level} ${place.slot} ${n}`);
            }
          }
          prev = picks;
          recent = [picks, ...recent].slice(0, 2);
        }
      }
    }
});

test("64-3 나 · 마: 밴드 조합이면 밴드 동작 1/3 이상(종아리 · 발목 빼고 · 서서 코어는 밴드 동작이 1개뿐이라 그 1개 · 첫 뽑기만)", () => {
  for (const setup of [SB, FB])
    for (const { focus, minutes } of FOCUS_MINUTES) {
      if (focus === "foot" || focus === "ankle") continue;
      for (const level of [0, 4, 7]) {
        let recent = [];
        const table = K.strengthTableFor(focus, minutes, setup);
        const parts = new Set(table.slots.map((slot) => slot.part));
        const avail = moves.filter((move) => K.strengthOk(move, setup, level) && move.gear === "band" && parts.has(move.part)).length;
        const times = avail < 2 ? 1 : 8;
        for (let n = 0; n < times; n += 1) {
          const routine = K.buildStrength({ moves, date: day(n), minutes, setup, focus, level, recent });
          const bands = routine.items.filter((item) => byId.get(item.move).gear === "band").length;
          // 밴드 15분: 칸마다 밴드(칸 수만큼 · 첫걸음 ~ 입문이 모자라 더한 줄은 밴드가 남을 때만) · 그 밖: 줄 수의 1/3.
          const want = focus === "band" ? Math.min(table.slots.length, avail) : Math.min(Math.ceil(routine.items.length / 3), avail);
          assert.ok(bands >= want, `${K.setupKey(setup)} ${focus} ${minutes} ${level}: 밴드 ${bands}/${routine.items.length} · 있는 밴드 ${avail}`);
          recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
        }
      }
    }
});

test("64-3 나: 꼴 번갈아 — 다리 칸이 앉기 · 런지 ↔ 접기 · 엉덩이 칸이 옆 ↔ 뒤로 바뀜 · 바닥 OK 면 코어는 바닥 먼저", () => {
  for (const setup of K.KIT_SETUPS) {
    let recent = [];
    let prev = null;
    for (let n = 0; n < 6; n += 1) {
      const routine = K.buildStrength({ moves, date: day(n), minutes: 10, setup, focus: "full", level: 6, recent });
      const find = (slot) => byId.get(routine.items.find((item) => item.slot === slot).move);
      // 무리 번호로 봐요(다리 · 코어가 세 무리가 되어 0 · 1 로 접으면 접기 → 모으기를 못 가림).
      // 칸 이름은 routines.json 그대로(엉덩이 칸 = "glute").
      const now = { leg: K.groupOf("leg", find("leg").pattern), hip: K.groupOf("hip", find("glute").pattern) };
      if (prev) {
        assert.notEqual(now.leg, prev.leg, `${K.setupKey(setup)} 다리 ${n}`);
        assert.notEqual(now.hip, prev.hip, `${K.setupKey(setup)} 엉덩이 ${n}`);
      }
      if (setup.floor) assert.equal(find("core").stance, "floor", `${K.setupKey(setup)} 코어 바닥 먼저`);
      prev = now;
      recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
    }
  }
});

// 12/12 탑 결정: 다리 무리에 모으기(adduct) · 코어 무리에 뒤로 밀기(extend)를 더해 차례대로 돌려요.
// 21-D1(#246 48d560f0)이 누워 안쪽 다리 들기(side-lying-adductor)를 adduct 로 고쳐서, 아래 시험은 진짜 사전을 그대로 써요.
test("21-D1: 누워 안쪽 다리 들기는 진짜 사전에서 모으기(adduct)", () => {
  assert.equal(moves.find((move) => move.id === "side-lying-adductor").pattern, "adduct");
});

test("64-3 나: 무리 돌려 쓰기 — 다음 무리 · 동작 없는 무리 건너뜀 · 처음은 동전(flip 은 다음)", () => {
  assert.deepEqual(K.ALTERNATE.leg, [["squat", "lunge"], ["hinge"], ["adduct"]]);
  assert.deepEqual(K.ALTERNATE.core, [["front-hold"], ["side-hold", "rotate"], ["extend"]]);
  assert.equal(K.groupOf("leg", "adduct"), 2);
  assert.equal(K.groupOf("core", "extend"), 2);
  assert.equal(K.groupOf("leg", "abduct"), -1);
  const all = [0, 1, 2];
  assert.deepEqual([0, 1, 2].map((last) => K.nextGroup(all, last, 0, false)), [1, 2, 0]);
  assert.deepEqual([0, 1].map((last) => K.nextGroup([0, 1], last, 0, false)), [1, 0], "무리 둘이면 예전처럼 번갈아");
  assert.equal(K.nextGroup([0, 2], 0, 0, false), 2, "가운데 무리에 동작이 없으면 건너뜀");
  assert.equal(K.nextGroup([0, 1], 2, 0, false), 0, "직전 무리가 오늘 없으면 처음으로");
  assert.equal(K.nextGroup(all, -1, 1, false), 1);
  assert.equal(K.nextGroup(all, -1, 1, true), 2);
  assert.equal(K.nextGroup([], -1, 0, false), -1);
});

test("64-3 나: 다리 앉기 · 런지 → 접기 → 모으기 · 코어 앞 → 옆 · 돌리기 → 뒤로 밀기(바닥 · 맨몸 온몸 10분은 정확히 차례대로)", () => {
  for (const level of [4, 6, 8]) {
    const byFixed = new Map(moves.map((move) => [move.id, move]));
    let recent = [];
    let prev = null;
    for (let n = 0; n < 9; n += 1) {
      const routine = K.buildStrength({ moves: moves, date: day(n), minutes: 10, setup: FN, focus: "full", level, recent });
      const find = (slot) => byFixed.get(routine.items.find((item) => item.slot === slot).move);
      const now = { leg: K.groupOf("leg", find("leg").pattern), core: K.groupOf("core", find("core").pattern) };
      if (prev) {
        assert.equal(now.leg, (prev.leg + 1) % 3, `다리 ${level} ${n}일째`);
        assert.equal(now.core, (prev.core + 1) % 3, `코어 ${level} ${n}일째`);
      }
      prev = now;
      recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
    }
  }
  // 서서만이면 모으기 · 뒤로 밀기 동작이 없어 두 무리 번갈아(예전 그대로).
  for (const setup of [SN, SB])
    for (const focus of ["full", "core", "leg"]) {
      let recent = [];
      for (let n = 0; n < 6; n += 1) {
        const routine = K.buildStrength({ moves: moves, date: day(n), minutes: 10, setup, focus, level: 6, recent });
        for (const item of routine.items) assert.notEqual(moves.find((move) => move.id === item.move).pattern, "adduct", `${K.setupKey(setup)} ${focus}`);
        recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
      }
    }
});

test("64-3 나: 모으기 동작은 바닥 다리 칸에서 3일에 한 번 이상(사본 · 21-D1 고침 전까지)", () => {
  // routines.json 에 다리 초점 틀이 없어 다리 칸이 번갈아 도는 온몸 10 · 20분으로 봐요(바닥 · 밴드 온몸 10분은 다리 칸이 밴드 칸이라 뺌).
  for (const [setup, minutes] of [[FN, 10], [FN, 20], [FB, 20]])
    for (const focus of ["full"])
      for (const level of [4, 6, 8]) {
        let recent = [];
        const days = [];
        for (let n = 0; n < 9; n += 1) {
          const routine = K.buildStrength({ moves: moves, date: day(n), minutes, setup, focus, level, recent });
          days.push(routine.items.some((item) => item.move === "side-lying-adductor"));
          recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
        }
        for (let n = 0; n + 3 <= days.length; n += 1) assert.ok(days.slice(n, n + 3).some(Boolean), `${K.setupKey(setup)} ${focus} ${level} ${n}~${n + 2}일째`);
      }
});

test("64-3 나: 바닥 OK 면 코어 칸이 번갈아 도는 루틴(코어 10분 · 온몸 10분)에 뒤로 밀기 동작이 3일에 한 번 이상(진짜 자료)", () => {
  // 온몸 20분의 코어 칸은 꼴이 정해져 있어(앞 · 옆) 뒤로 밀기가 안 들어가요 · 온몸 30분 틀은 routines.json 에 없음.
  for (const setup of [FN, FB])
    for (const [focus, minutes] of [["core", 10], ["full", 10]])
      for (const level of LEVELS) {
        let recent = [];
        const days = [];
        for (let n = 0; n < 9; n += 1) {
          const routine = K.buildStrength({ moves, date: day(n), minutes, setup, focus, level, recent });
          days.push(routine.items.some((item) => byId.get(item.move).part === "core" && byId.get(item.move).pattern === "extend"));
          recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
        }
        for (let n = 0; n + 3 <= days.length; n += 1) assert.ok(days.slice(n, n + 3).some(Boolean), `${K.setupKey(setup)} ${focus} ${minutes} ${level} ${n}~${n + 2}일째`);
      }
});

test("64-3 라: [다른 동작으로] 모으기는 모으기 먼저 · 벌리기는 같은 부위 다른 동작 뒤", () => {
  // 사본(21-D1 고침 전까지): 진짜 바닥 다리 후보 + 꼴 순위만 보려고 누워 안쪽 다리 들기를 복사한 두 줄(모으기 · 벌리기).
  const base = moves.find((move) => move.id === "side-lying-adductor");
  const mini = [...moves, { ...base, id: "zz-adduct-copy" }, { ...base, id: "aa-abduct-copy", pattern: "abduct" }];
  const list = K.swapCandidates("side-lying-adductor", { moves: mini, setup: FN, level: 8, kind: "strength" }, 99);
  assert.equal(list[0], "zz-adduct-copy", "같은 모으기가 맨 앞(id 가 뒤라도)");
  assert.equal(list.at(-1), "aa-abduct-copy", "벌리기는 다른 다리 동작 모두 뒤");
  assert.ok(list.length > 3);
  // 기본 3개에는 벌리기가 안 들어가요(다리 바닥 후보가 넉넉).
  assert.ok(!K.swapCandidates("side-lying-adductor", { moves: mini, setup: FN, level: 8, kind: "strength" }).includes("aa-abduct-copy"));
  // 진짜 사본 그대로: 벌리기 꼴 동작이 다른 다리 동작보다 앞에 없음.
  const real = K.swapCandidates("side-lying-adductor", { moves: moves, setup: FB, level: 8, kind: "strength" }, 99);
  const pats = real.map((id) => moves.find((move) => move.id === id).pattern);
  const firstAbduct = pats.indexOf("abduct");
  if (firstAbduct >= 0) assert.ok(pats.slice(firstAbduct).every((pattern) => pattern === "abduct"));
});

test("64-3 나: 같은 입력 = 같은 목록 · 동작 순서가 달라도 같음 · [↻] = 다른 목록", () => {
  const input = { date: day(0), minutes: 20, setup: FB, focus: "full", level: 5 };
  const a = K.buildStrength({ moves, ...input });
  assert.equal(ids(K.buildStrength({ moves, ...input })), ids(a));
  assert.equal(ids(K.buildStrength({ moves: [...moves].reverse(), ...input })), ids(a), "앱 · 사이트 동작 순서가 달라도");
  assert.notEqual(ids(K.buildStrength({ moves, ...input, reroll: 1 })), ids(a), "[↻]");
});

test("12/12 분 맞추기: 틀 전부 × 수준 9 × 조합 4 × 14날 → 목표 ±20% · 3분 이상 · 못 닿는 곳 = TIME_SHORT 정확히(모두 첫걸음 = 수준 0~2)", () => {
  const misses = timeMisses(KIT, KIT_ROUTINES_ALL, moves);
  assert.deepEqual(misses, TIME_SHORT);
  for (const row of TIME_SHORT) assert.ok(row[1] <= 2, `입문부터는 늘 ±20% 안: ${row.join(" ")}`);
});

test("12/12 보이는 분 = 잰 분: 반올림(초 ÷ 60 · 0.5 올림) · 가장 적어도 1분 · 빈 목록 0분", () => {
  assert.deepEqual([0, 1, 29, 30, 89, 90, 410, 450, 1799].map(KIT.shownMinutes), [0, 1, 1, 1, 1, 2, 7, 8, 30]);
});

test("12/12 보이는 분 = 잰 분: 틀 전부(프로그램 포함) × 수준 9 × 조합 4 — 결과 minutes = shownMinutes(seconds) · target = 바란 분", () => {
  const R = KIT_ROUTINES_ALL;
  let count = 0;
  const check = (out, target, where) => {
    assert.equal(out.minutes, KIT.shownMinutes(out.seconds), where);
    assert.equal(out.target, target, where);
    assert.ok(out.items.length && out.minutes >= 3, `${where}: ${out.minutes}분`);
    count += 1;
  };
  for (const template of R.easy)
    for (const level of LEVELS) {
      const build = template.kind === "warmup" ? KIT.buildWarmup : KIT.buildCooldown;
      // 준비 · 마무리는 조합과 상관없이 서서 · 맨몸(조합 4 = 같은 목록).
      check(build({ moves, routines: R, date: day(level), template: template.id, minutes: template.minutes, level }), template.minutes, `${template.id} ${level}`);
    }
  for (const template of R.strength)
    for (const setup of K.KIT_SETUPS)
      for (const level of LEVELS) {
        const out = KIT.buildStrength({ moves, routines: R, date: day(level), template: template.id, focus: template.focus, minutes: template.minutes, setup, level });
        if (template.band && !setup.band) {
          assert.deepEqual([out.items.length, out.minutes, out.seconds], [0, 0, 0], `${template.id} 밴드 없음`);
          continue;
        }
        check(out, template.minutes, `${template.id} ${K.setupKey(setup)} ${level}`);
      }
  assert.ok(count > 1000, `본 수 ${count}`);
});

// ⑱-1 탑 결정: 블록은 가장 짧아도 3분. 60날 이어 뽑기 — 41날째(2027-01-22) 걷기 전 3분이 수준 4 ~ 8에서 170초였던 날을 잡아요.
test("⑱-1 블록은 가장 짧아도 3분: 틀 전부(프로그램 포함) × 수준 9 × 조합 4 × 60날 이어 뽑기 → 잰 시간 3분 이상 · 보이는 분 3 이상", () => {
  const R = KIT_ROUTINES_ALL;
  let count = 0;
  const chain = (where, build) => {
    let recent = [];
    for (let n = 0; n < 60; n += 1) {
      const out = build({ date: day(n), recent });
      assert.ok(out.items.length, `${where} ${day(n)}: 빈 목록`);
      assert.ok(out.seconds >= 180 && out.minutes >= 3, `${where} ${day(n)}: ${out.seconds}초 · ${out.minutes}분`);
      recent = [KIT.picksOf(out.items), ...recent].slice(0, 2);
      count += 1;
    }
  };
  for (const template of R.easy)
    for (const level of LEVELS) {
      const build = template.kind === "warmup" ? KIT.buildWarmup : KIT.buildCooldown;
      chain(`${template.id} ${level}`, (input) => build({ moves, routines: R, template: template.id, minutes: template.minutes, level, ...input }));
    }
  for (const template of R.strength)
    for (const setup of K.KIT_SETUPS) {
      if (template.band && !setup.band) continue;
      for (const level of LEVELS)
        chain(`${template.id} ${K.setupKey(setup)} ${level}`, (input) => KIT.buildStrength({ moves, routines: R, template: template.id, focus: template.focus, minutes: template.minutes, setup, level, ...input }));
    }
  // 3분보다 짧게 달라고 해도 블록은 3분(걷기 · 달리기 · 근력 앞 준비 · 마무리 1 ~ 2분).
  for (const next of ["walk", "run", "strength"])
    for (const minutes of [1, 2])
      for (const level of LEVELS) {
        chain(`준비 ${next} ${minutes}분 ${level}`, (input) => KIT.buildWarmup({ moves, routines: R, minutes, level, next, ...input }));
        chain(`마무리 ${next} ${minutes}분 ${level}`, (input) => KIT.buildCooldown({ moves, routines: R, minutes, level, next, ...input }));
      }
  assert.ok(count > 50000, `본 수 ${count}`);
});

test("12/12 분 맞추기 순서(첫걸음 ~ 입문): 같은 칸 다음 후보 → 쉬기 60초까지 → 세트(첫걸음 1 · 입문 2) · 위 선은 안 넘김", () => {
  const byMove = new Map(moves.map((move) => [move.id, move]));
  // 값을 크게 잡아 3분 아래 선(lowLine)보다 길게.
  const item = (slot, move, value) => ({ slot, move, [byMove.get(move).dose.unit]: value, sets: 1 });
  const base = [item("leg", "squat", 40), item("core", "plank", 120)];
  const extras = [{ slot: "leg", item: item("leg", "lunge", 20) }];
  const short = KIT.totalSeconds(base, byMove);
  // 1) 한 줄을 더해 아래 선에 닿으면 거기서 멈춤.
  const one = KIT.growLow(base, (KIT.totalSeconds([...base, extras[0].item], byMove) - 1) / 0.8, byMove, { maxSets: 2, maxRest: 60, extras });
  assert.deepEqual(one.map((row) => row.move), ["squat", "lunge", "plank"]);
  assert.ok(one.every((row) => !row.restSec && row.sets === 1));
  // 2) 더한 뒤에도 모자라면 쉬기(15초씩 · 60초까지) → 3) 세트.
  const far = KIT.growLow(base, short * 10, byMove, { maxSets: 1, maxRest: 60, extras });
  assert.ok(far.every((row) => row.restSec === 60 && row.sets === 1), "첫걸음: 쉬기 60초 · 1세트 그대로(4단계 = 그 시간 그대로)");
  const two = KIT.growLow(base, short * 10, byMove, { maxSets: 2, maxRest: 60, extras });
  assert.ok(two.every((row) => row.restSec === 60 && row.sets === 2), "입문: 2세트까지");
  assert.equal(KIT.lowMaxSets(0), 1);
  assert.equal(KIT.lowMaxSets(2), 1);
  assert.equal(KIT.lowMaxSets(3), 2);
});

// ── 64-3 라 바꾸기 ──

test("64-3 마: [다른 동작으로] — 모든 (동작 × 되는 조합)에서 후보 2개 이상(부위 후보 4 이상이면 3개) · 같은 부위 · 조합 안", () => {
  for (const level of [3, 8])
    for (const setup of K.KIT_SETUPS)
      for (const move of moves.filter((item) => K.strengthOk(item, setup, level))) {
        const list = K.swapCandidates(move.id, { moves, setup, level, kind: "strength" });
        const pool = moves.filter((item) => K.strengthOk(item, setup, level) && item.part === move.part).length;
        assert.ok(list.length >= Math.min(pool - 1, 3) && list.length >= 2, `${level} ${K.setupKey(setup)} ${move.id}: ${list.length}/${pool}`);
        if (pool >= 4) assert.equal(list.length, 3, `${move.id} 3개`);
        for (const id of list) {
          const other = byId.get(id);
          assert.equal(other.part, move.part);
          assert.ok(K.inSetup(other, setup) && K.autoOk(other, "strength", level), `${move.id} → ${id}`);
          assert.notEqual(id, move.id);
        }
      }
  // 같은 꼴 먼저 · 이 루틴에 있는 동작은 뺌.
  assert.equal(byId.get(K.swapCandidates("band-walk", { moves, setup: FB, level: 8, kind: "strength" })[0]).pattern, "abduct");
  assert.ok(!K.swapCandidates("squat", { moves, setup: SN, level: 8, kind: "strength", exclude: ["lunge"] }).includes("lunge"));
});

test("64-3 마: [다른 동작으로] 준비 · 마무리 — 서서 · 맨몸 · 같은 칸 먼저", () => {
  for (const kind of ["warmup", "cooldown"])
    for (const id of K.allCandidates(kind)) {
      const list = K.swapCandidates(id, { moves, setup: FB, level: 5, kind });
      for (const other of list) assert.ok(K.easyOk(byId.get(other)), `${kind} ${id} → ${other}`);
    }
  assert.equal(K.swapCandidates("calf-stretch", { moves, setup: FB, level: 5, kind: "cooldown", slot: "C" })[0], "soleus-stretch");
});

test("64-3 마: [쉬운 걸로] 죽은 버튼 0 — 조합 안 쉬운 동작 · 한 단계 더 · 없으면 횟수(초) 절반", () => {
  for (const level of LEVELS)
    for (const setup of K.KIT_SETUPS)
      for (const move of moves) {
        const kind = move.group === "strength" ? "strength" : move.group === "stretch" ? "cooldown" : "warmup";
        const out = K.easierOf(move.id, { moves, setup, level, kind });
        if (out.kind === "move") {
          const other = byId.get(out.move);
          assert.notEqual(out.move, move.id);
          assert.ok(kind === "strength" ? K.strengthOk(other, setup, level) : K.easyOk(other), `${move.id} → ${out.move}`);
        } else {
          assert.equal(out.move, move.id);
          assert.ok(out.value > 0 && (out.value < move.dose.value || move.dose.value <= 1), `${move.id} 절반 ${out.value}`);
        }
      }
  assert.deepEqual(K.easierOf("single-calf-raise", { moves, setup: SN, level: 4, kind: "strength" }), { kind: "move", move: "calf-raise" });
  // 옆으로 누워 다리 들기 → 클램쉘(밴드)은 바닥 · 맨몸 밖 → 클램쉘의 쉬운 것은 글뿐 → 절반.
  assert.deepEqual(K.easierOf("side-leg-raise", { moves, setup: FN, level: 4, kind: "strength" }, 15), { kind: "half", move: "side-leg-raise", unit: "reps", value: 8 });
  assert.deepEqual(K.easierOf("side-leg-raise", { moves, setup: FB, level: 4, kind: "strength" }), { kind: "move", move: "clamshell" });
  assert.deepEqual(K.easierOf("plank", { moves, setup: FN, level: 4, kind: "strength" }, 30), { kind: "half", move: "plank", unit: "sec", value: 15 });
});

test("64-3 다: 내 루틴 [맞추기] — 조합 밖만 같은 부위 · 같은 묶음 조합 안 동작으로 · 안 쪽은 그대로", () => {
  const mine = [
    { move: "squat", reps: 15, sets: 3 },
    { move: "bridge", reps: 12, sets: 2 },
    { move: "plank", sec: 40, sets: 2 },
    { move: "clamshell", reps: 15, sets: 2, restSec: 30 },
    { move: "hamstring-stretch", sec: 30, sets: 1 },
    { move: "roll-calf", sec: 45, sets: 1 },
  ];
  assert.deepEqual(K.outsideSetup(mine, moves, SN), ["bridge", "plank", "clamshell", "hamstring-stretch", "roll-calf"]);
  assert.deepEqual(K.outsideSetup(mine, moves, FB), ["roll-calf"]);
  const { items, changed } = K.fitToSetup(mine, moves, SN, 4);
  assert.deepEqual(items[0], mine[0], "조합 안 동작은 그대로");
  assert.equal(changed.length, 5);
  for (const item of items) assert.ok(K.inSetup(byId.get(item.move), SN), item.move);
  for (const { from, to } of changed) assert.equal(byId.get(to).part, byId.get(from).part, `${from} → ${to}`);
  assert.equal(new Set(items.map((item) => item.move)).size, items.length, "겹침 없음");
  assert.equal(items[3].restSec, 30, "쉬기 · 세트는 그대로");
  assert.equal(K.fitToSetup(mine, moves, FB, 4).changed.length, 1);
});
