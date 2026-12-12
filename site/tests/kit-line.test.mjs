// 블록 줄 ↔ lib/kit 잇기 시험(㉑ 21-P2 · §64-3 다 · 라 · 64-7 · 64-8).
// ① 분 → 틀(routines.json pick) · 근력 앞 제자리 · 대회 날 규칙 그대로 ② 옛 블록 id 가 전부 열림 ③ 시작하는 기기에서 목록(준비 · 마무리 바닥 0 · 칩 바꾸면 근력 목록 바뀜)
// ④ [다른 동작으로] · [쉬운 걸로] 모델 · 남은 세트만 바뀜 ⑤ 네트워크 규칙: 서버로 가는 줄에는 틀 id 만 · 자리 · 도구 · 동작 id · 부위 0.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const F = await import("../lib/fit/index.ts");
const K = await import("../lib/blocks/kit.ts");
const D = await import("../lib/blocks/kit-data.ts");
const St = await import("../lib/blocks/kit-store.ts");
const Seq = await import("../lib/sequence/index.ts");
const Sw = await import("../lib/sequence/swap.ts");
const Sync = await import("../lib/live/sync-v2.ts");
const Up = await import("../lib/records/upload.ts");
const Kit = await import("../lib/kit/index.ts");

const { KIT_DATA, KIT_MOVES, KIT_ROUTINES } = D;
const BY_ID = new Map(KIT_MOVES.map((move) => [move.id, move]));
const DATE = "2026-12-12";
const SETUPS = Kit.KIT_SETUPS;
const ctx = (setup = { floor: false, band: false }, extra = {}) => ({ data: KIT_DATA, setup, date: DATE, level: 4, ...extra });
const runBlock = (id, kind, min, level = 5) => ({ id, kind: "run", title: kind, min, workout: F.fitToTime({ mode: "run", kind, level, min }) });
const line = (blocks, id = "l1") => ({ id, date: DATE, slot: null, blocks, updatedAt: 0 });
const moveOf = (id) => ({ name: BY_ID.get(id)?.name ?? id, sides: !!BY_ID.get(id)?.dose.perSide });
const easyTemplate = (id) => KIT_ROUTINES.easy.find((item) => item.id === id);

// ── ① 분 → 틀 ──

test("분 → 틀: routines.json pick 으로 고른 틀 id(조깅 5 · 5 / 인터벌 · 템포 · 대회 연습 12 · 10 / 긴 달리기 5 · 장거리 뒤 / 걷기 3 · 3)", () => {
  const cases = [
    ["easy", ["warmup-easy-5", "cooldown-stretch-5"]],
    ["recovery", ["warmup-easy-5", "cooldown-stretch-5"]],
    ["interval", ["warmup-interval-12", "cooldown-full-10"]],
    ["tempo", ["warmup-interval-12", "cooldown-full-10"]],
    ["race", ["warmup-interval-12", "cooldown-full-10"]],
    ["lsd", ["warmup-easy-5", "cooldown-long-15"]],
  ];
  for (const [kind, want] of cases) assert.deepEqual(F.routinesFor(runBlock("r", kind, 40)), want, kind);
  const walk = { id: "w", kind: "walk", title: "걷기", min: 30, workout: F.fitToTime({ mode: "walk", kind: "easy", min: 30 }) };
  assert.deepEqual(F.routinesFor(walk), ["warmup-walk-3", "cooldown-walk-3"]);
  // 고른 틀은 모두 lib/kit 틀 묶음에 있고 종류가 맞아요.
  for (const [, [warm, cool]] of cases) {
    assert.equal(easyTemplate(warm)?.kind, "warmup");
    assert.equal(easyTemplate(cool)?.kind, "cooldown");
  }
  assert.equal(F.routinesFor({ kind: "strength" }), null);
});

test("근력뿐인 줄: 근력 앞에 제자리 준비(warmup-spot-5) · 달린 뒤 근력은 안 넣음", () => {
  const only = F.withSuggestions(line([{ id: "s", kind: "strength", title: "근력", min: 15, routineId: "strength-full-15" }]));
  assert.deepEqual(only.blocks.map((block) => [block.kind, block.routineId]), [["warmup", KIT_ROUTINES.pick.warmup.strength], ["strength", "strength-full-15"]]);
  assert.equal(easyTemplate(only.blocks[0].routineId).spot, true);
  const after = F.withSuggestions(line([runBlock("r", "easy", 30), { id: "s", kind: "strength", title: "근력", min: 10 }]));
  assert.deepEqual(after.blocks.map((block) => block.kind), ["warmup", "run", "cooldown", "strength"]);
});

test("대회 날 규칙 그대로: 완주 날(거리 회차)은 본운동을 두고 준비 · 마무리만 맞춤 · 대회 연습은 12 · 10분 틀", () => {
  const goal = { id: "g", kind: "run", title: "5K 완주", min: 40, workout: F.fitToTime({ mode: "run", kind: "easy", level: 3, min: 40, goalKm: 5 }) };
  const withAround = F.withSuggestions(line([goal]), { auto: true });
  const fitted = F.fitLine(withAround, 50, { now: 1 });
  const main = fitted.blocks.find((block) => block.id === "g");
  assert.equal(main.workout.goalKm, 5);
  assert.deepEqual(F.routinesFor(runBlock("r", "race", 30)), ["warmup-interval-12", "cooldown-full-10"]);
});

test("fitLine: 틀 블록은 분만 바뀌고 사다리 틀이면 그 분의 틀로 · 동작 줄은 여전히 없음", () => {
  const made = F.withSuggestions(line([runBlock("r", "easy", 30)]), { auto: true });
  const long = F.fitLine(made, 60, { now: 1 });
  const warm = long.blocks.find((block) => block.kind === "warmup");
  const want = Kit.warmupTemplateFor({ routines: KIT_ROUTINES, minutes: warm.min });
  assert.equal(warm.routineId, want.id);
  assert.equal(warm.moves, undefined);
  assert.equal(warm.title, F.routineTitle("warmup", want.id));
  // 장거리 뒤 · 제자리 틀은 그대로.
  const lsd = F.fitLine(F.withSuggestions(line([runBlock("r", "lsd", 60)]), { auto: true }), 50, { now: 1 });
  assert.equal(lsd.blocks.find((block) => block.kind === "cooldown").routineId, "cooldown-long-15");
});

// ── ② 옛 블록 ──

const V1_IDS = ["warmup-easy-5", "warmup-dynamic-8", "warmup-interval-12", "warmup-cold-10", "warmup-walk-3", "warmup-race-15", "cooldown-stretch-5", "cooldown-full-10", "cooldown-foam-8", "cooldown-calf-foot-6", "cooldown-hip-8", "cooldown-long-15", "drill-basic-6", "drill-cadence-5", "drill-hill-6", "drill-speed-8", "strength-beginner-10", "strength-core-10", "strength-glute-12", "strength-calf-8", "strength-ankle-8", "strength-knee-12", "strength-full-20", "strength-gear-15"];
// 옛 블록 자리 id 9: 6개는 routines.json aliases, 3개(warmup-walk-3 · cooldown-long-15 · cooldown-walk-3)는 틀 id 그대로.
const OLD_SLOT_IDS = ["warmup-5", "warmup-8", "warmup-12", "warmup-walk-3", "cooldown-5", "cooldown-10", "cooldown-long-15", "cooldown-walk-3", "strength-10"];
const PROGRAM_IDS = ["first", "stretch", "hip", "knee", "calf", "glute"];
const kindOfId = (id) => (id.startsWith("warmup") ? "warmup" : id.startsWith("cooldown") ? "cooldown" : id.startsWith("drill") ? "drill" : id === "stretch" || id === "hip" ? "cooldown" : "strength");

test("옛 블록이 열림: 옛 자리 id 9 · 옛 루틴 id 24 · 프로그램 id 6 → 시작하면 동작 줄이 생김(네 조합)", () => {
  const ids = [...OLD_SLOT_IDS, ...V1_IDS, ...PROGRAM_IDS];
  assert.equal(ids.length, 39);
  for (const setup of SETUPS) {
    for (const id of ids) {
      const block = { id: `b-${id}`, kind: kindOfId(id), title: "옛 블록", min: 10, routineId: id };
      const started = K.startLine(line([block]), ctx(setup));
      const moves = started.line.blocks[0].moves ?? [];
      // 밴드 15분은 밴드가 없으면 틀이 안 보여요(§64-3 다) — 그때만 빈 줄(블록은 시간만으로 열림).
      if (K.templateIdOf(id, KIT_DATA) === "strength-gear-15" && !setup.band) {
        assert.equal(moves.length, 0, id);
        continue;
      }
      assert.ok(moves.length > 0, `${id} · ${Kit.setupKey(setup)}`);
      for (const ref of moves) assert.ok(BY_ID.has(ref.moveId), `${id}: 모르는 동작 ${ref.moveId}`);
    }
  }
  assert.equal(K.templateIdOf("cooldown-foam-8", KIT_DATA), "release-foam-8");
  assert.equal(K.templateIdOf("strength-10", KIT_DATA), "strength-beginner-10");
  assert.equal(K.templateIdOf("knee", KIT_DATA), "knee:0A");
  assert.equal(K.templateIdOf("stretch", KIT_DATA), "program-stretch");
});

test("동작 줄이 이미 있는 옛 블록 · 내 루틴은 그대로 열림(목록을 새로 만들지 않음)", () => {
  const old = { id: "o", kind: "strength", title: "근력", min: 15, routineId: "strength-10", moves: [{ moveId: "squat", reps: 15, sets: 2, restSec: 30 }] };
  const started = K.startLine(line([old]), ctx());
  assert.deepEqual(started.line.blocks[0], old);
  assert.equal(started.built.length, 0);
});

// ── ③ 시작하는 기기에서 목록 ──

test("준비 · 마무리에 바닥 · 도구 · 꼭 필요한 것 0(네 조합 · 수준 9 · 근력 앞 제자리는 길 동작도 0)", () => {
  for (const setup of SETUPS) {
    for (const level of Kit.KIT_LEVELS) {
      const made = F.withSuggestions(line([runBlock("r", "interval", 30), { id: "s", kind: "strength", title: "근력", min: 15 }]), { auto: true });
      const spot = F.withSuggestions(line([{ id: "s2", kind: "strength", title: "근력", min: 15 }], "l2"), { auto: true });
      for (const each of [made, spot]) {
        const started = K.startLine(each, ctx(setup, { level }));
        for (const block of started.built.filter((item) => item.kind === "warmup" || item.kind === "cooldown")) {
          assert.ok(block.items.length > 0);
          for (const item of block.items) {
            const move = BY_ID.get(item.move);
            assert.ok(Kit.easyOk(move), `${block.template} ${item.move}`);
            if (block.template === KIT_ROUTINES.pick.warmup.strength) assert.notEqual(move.space, "lane", item.move);
          }
        }
      }
    }
  }
});

test("근력 목록은 오늘 조합 안 · 칩을 바꾸면 목록이 바뀜 · 같은 날 같은 블록은 다시 열어도 같은 목록 · 보이는 분 = 잰 분", () => {
  const base = line([{ id: "s", kind: "strength", title: "근력", min: 15, routineId: "strength-full-15" }]);
  const lists = new Set();
  for (const setup of SETUPS) {
    const started = K.startLine(base, ctx(setup));
    const built = started.built.find((item) => item.kind === "strength");
    for (const item of built.items) assert.ok(Kit.inSetup(BY_ID.get(item.move), setup), item.move);
    assert.equal(started.line.blocks[0].min, built.minutes);
    assert.equal(built.minutes, Kit.shownMinutes(Kit.totalSeconds(built.items, BY_ID)));
    assert.deepEqual(K.startLine(base, ctx(setup)).built, started.built);
    lists.add(built.items.map((item) => item.move).join());
  }
  assert.ok(lists.size >= 3, `네 조합 목록 ${lists.size}가지`);
  // 넘겨받은 줄은 그대로(블록 줄 저장에는 동작이 안 들어감).
  assert.equal(base.blocks[0].moves, undefined);
});

test("최근 목록(기기): 같은 날 · 같은 블록 것은 빼고 봐서 다시 열어도 같은 목록 · 다른 날은 최근을 피함", () => {
  const store = memoryStore();
  const base = line([{ id: "s", kind: "strength", title: "근력", min: 15, routineId: "strength-full-15" }]);
  const run = (date) => {
    const made = K.startLine(base, ctx(undefined, { date, recent: (kind, salt) => St.readRecent(kind, date, salt, store) }));
    for (const block of made.built) St.rememberRecent(block.kind, date, block.blockId, Kit.picksOf(block.items), store);
    return made.built[0].items.map((item) => item.move);
  };
  const first = run("2026-12-12");
  assert.deepEqual(run("2026-12-12"), first);
  const next = run("2026-12-13");
  assert.notDeepEqual(next, first);
  assert.ok(!store.raw().includes("floor") && !store.raw().includes("band"), "최근 목록에는 자리 · 도구 없음");
});

test("자리 · 도구 기기 저장: 앱과 같은 이름 · 손님 기본 서서만 · 맨몸 · 칩 = 오늘만 · 다음 날 기본으로", () => {
  assert.equal(St.SETUP_STORAGE_KEY, "robom:strength:setup:v1");
  const store = memoryStore();
  assert.deepEqual(St.todaySetup(DATE, store), { floor: false, band: false, today: false });
  St.toggleKitChip("floor", DATE, store);
  assert.deepEqual(St.todaySetup(DATE, store), { floor: true, band: false, today: true });
  assert.deepEqual(St.todaySetup("2026-12-13", store), { floor: false, band: false, today: false });
});

// ── ④ 바꾸기 ──

test("[다른 동작으로]: 3개까지 · 같은 부위 · 오늘 조합 안 · 이 블록에 없는 것 / [쉬운 걸로]: 늘 무언가(절반까지) / 드릴은 버튼 없음", () => {
  for (const setup of SETUPS) {
    const started = K.startLine(line([{ id: "s", kind: "strength", title: "근력", min: 20, routineId: "strength-full-20" }]), ctx(setup));
    const ids = started.built[0].items.map((item) => item.move);
    for (const id of ids) {
      const value = started.built[0].items.find((item) => item.move === id);
      const got = K.moveChoices(id, "strength", ctx(setup), ids.filter((other) => other !== id), value.reps ?? value.sec);
      assert.ok(got.swap.length <= 3);
      for (const other of got.swap) {
        const move = BY_ID.get(other);
        assert.equal(move.part, BY_ID.get(id).part);
        assert.ok(Kit.inSetup(move, setup) && !ids.includes(other));
      }
      assert.ok(got.easier, `${id} 쉬운 걸로`);
      if (got.easier.kind === "move") assert.ok(Kit.inSetup(BY_ID.get(got.easier.move), setup));
    }
  }
  assert.deepEqual(K.moveChoices("a-skip", "drill", ctx()), { swap: [], easier: null });
  // 절반으로 더 줄일 수 없으면 버튼 숨김(죽은 버튼 0).
  const tiny = K.moveChoices("plank", "strength", ctx({ floor: true, band: false }, { level: 0 }), [], 5);
  assert.ok(tiny.easier === null || tiny.easier.kind === "move" || tiny.easier.value < 5);
});

test("따라 하기에서 바꾸기: 지금 동작의 남은 세트만 바뀌고 · 끝낸 동작 · 뒤 동작은 그대로", () => {
  const made = K.startLine(line([{ id: "s", kind: "strength", title: "근력", min: 15, routineId: "strength-full-15" }]), ctx());
  let state = Seq.newSequence(made.line, { day: DATE, now: 0, moveOf });
  state = Seq.step(state, { type: "start", now: 0 }).state;
  // 첫 동작을 다 하고 둘째 동작으로.
  const firstGroup = state.blocks[0].phases.filter((phase) => phase.group === 0).length;
  for (let i = 0; i < firstGroup; i += 1) state = Seq.step(state, { type: "skipPhase", now: 1000 }).state;
  const before = state.blocks[0].phases;
  const now = Sw.currentMove(state);
  assert.equal(before[state.phase].group, 1);
  const choices = K.moveChoices(now.moveId, "strength", ctx(), now.others, now.reps ?? now.sec);
  assert.ok(choices.swap.length > 0);
  const result = Sw.replaceMove(state, K.changeOf({ kind: "swap", move: choices.swap[0] }, now, KIT_DATA), 2000, moveOf);
  const after = result.state.blocks[0].phases;
  assert.equal(result.state.status, "block");
  assert.equal(after[result.state.phase].moveId, choices.swap[0]);
  assert.deepEqual(after.filter((phase) => phase.group === 0), before.filter((phase) => phase.group === 0));
  assert.deepEqual(after.filter((phase) => phase.group > 1), before.filter((phase) => phase.group > 1));
  assert.equal(after.filter((phase) => phase.group === 1 && phase.type === "work" && phase.side !== "right").length, before.filter((phase) => phase.group === 1 && phase.type === "work" && phase.side !== "right").length);
  assert.ok(result.cues.some((cue) => cue.type === "phase"));
  // 쉬운 걸로 · 절반: 줄이기 전 값을 was 로.
  const half = Sw.replaceMove(result.state, { moveId: choices.swap[0], reps: 3, was: 6 }, 2500, moveOf);
  assert.equal(half.state.blocks[0].phases[half.state.phase].was, 6);
  // 블록이 가는 중이 아니면 바꾸지 않음.
  const ready = Seq.newSequence(made.line, { day: DATE, now: 0, moveOf });
  assert.equal(Sw.replaceMove(ready, { moveId: "squat", reps: 5 }, 0, moveOf).state, ready);
});

test("편집기 서랍: 근력 = 조합 안 먼저 · [전체]로 나머지 / 준비 · 마무리 = 서서 · 맨몸만 · 마무리에 풀어 주기 탭 / 내 루틴 [맞추기]", () => {
  for (const setup of SETUPS) {
    const strength = K.drawerModel("strength", "moves", setup, KIT_MOVES);
    assert.ok(strength.inside.length > 0 && strength.inside.every((move) => Kit.inSetup(move, setup) && !move.need));
    assert.ok(strength.outside.every((move) => !Kit.inSetup(move, setup) || move.need));
  }
  for (const kind of ["warmup", "cooldown"]) {
    const model = K.drawerModel(kind, "moves", { floor: true, band: true }, KIT_MOVES);
    assert.ok(model.inside.length > 0 && model.inside.every(Kit.easyOk));
    assert.equal(model.outside.length, 0);
  }
  assert.deepEqual(K.drawerModel("cooldown", "moves", { floor: false, band: false }, KIT_MOVES).tabs, ["moves", "release"]);
  const release = K.drawerModel("cooldown", "release", { floor: false, band: false }, KIT_MOVES);
  assert.ok(release.inside.length > 0 && release.inside.every((move) => !Kit.easyOk(move)));
  const mine = [{ moveId: "bridge", reps: 12, sets: 2, restSec: 30 }, { moveId: "squat", reps: 12, sets: 2, restSec: 30 }];
  const stand = { floor: false, band: false };
  assert.deepEqual(K.mineOutside(mine, stand, KIT_DATA), ["bridge"]);
  const fitted = K.fitMine(mine, stand, 4, KIT_DATA);
  assert.equal(fitted.moves[1].moveId, "squat");
  assert.ok(Kit.inSetup(BY_ID.get(fitted.moves[0].moveId), stand));
  assert.equal(K.mineOutside(fitted.moves, stand, KIT_DATA).length, 0);
});

// ── ⑤ 네트워크 규칙(§64-8) ──

const MOVE_IDS = KIT_MOVES.map((move) => move.id);
const SETUP_WORDS = /"(floor|band|stance|gear|part|setup|need|moves|moveId|picks)"\s*:/;
/** 글 안에 동작 id 가 낱말로 들었는지(틀 id 는 동작 id 와 겹치지 않음 — 아래에서 확인). */
const leakedMoves = (text) => MOVE_IDS.filter((id) => text.includes(`"${id}"`));

test("틀 id 와 동작 id 는 겹치지 않음(틀 id 만 실어도 동작 id 가 새지 않음)", () => {
  const templates = [...KIT_ROUTINES.easy, ...KIT_ROUTINES.strength].map((item) => item.id);
  for (const id of templates) assert.ok(!MOVE_IDS.includes(id), id);
});

test("서버로 가는 블록 줄 = 틀 id 만: 자리 · 도구 · 동작 id · 부위 0(sync_put_lines 로 보내는 값 그대로 검사)", async () => {
  const lines = [
    F.withSuggestions(line([runBlock("r", "interval", 30), { id: "s", kind: "strength", title: "근력", min: 15, routineId: "strength-full-15" }]), { auto: true }),
    F.withSuggestions(line([{ id: "s2", kind: "strength", title: "근력", min: 10, routineId: F.quickPick({ min: 60, level: 5, feel: "hard" }).addStrength.routineId }], "l2"), { auto: true }),
  ].map((item) => F.fitLine(item, 50, { now: 5 }));
  // 시작하는 기기에서 만든 목록(진행 상태)이 있어도 줄에는 안 들어가요.
  const snapshot = JSON.stringify(lines);
  for (const item of lines) K.startLine(item, ctx({ floor: true, band: true }));
  assert.equal(JSON.stringify(lines), snapshot);
  for (const item of lines) for (const block of item.blocks) if (block.kind !== "run") assert.deepEqual(Object.keys(block).filter((key) => !["id", "kind", "title", "min", "routineId", "suggested"].includes(key)), [], block.id);
  const calls = [];
  const db = { rpc: async (fn, args) => (calls.push({ fn, args }), { data: { results: [] }, error: null }) };
  const sent = await Sync.putLines(db, lines.map((item) => ({ ...item, updatedAt: 5 })), DATE);
  assert.equal(sent.ok, true);
  const body = JSON.stringify(calls);
  assert.equal(calls.length, 1);
  assert.deepEqual(leakedMoves(body), []);
  assert.ok(!SETUP_WORDS.test(body), body.match(SETUP_WORDS)?.[0]);
  assert.ok(body.includes("strength-full-15") && body.includes(KIT_ROUTINES.pick.warmup.strength));
});

test("끝난 운동 기록 올리기(log_run)에도 동작 id · 자리 · 도구 0 — 블록 결과는 다섯 칸뿐", async () => {
  const made = K.startLine(F.withSuggestions(line([runBlock("r", "easy", 20), { id: "s", kind: "strength", title: "근력", min: 10 }]), { auto: true }), ctx({ floor: true, band: true }));
  let state = Seq.newSequence(made.line, { day: DATE, now: 0, moveOf });
  state = Seq.step(state, { type: "start", now: 0 }).state;
  for (let i = 0; i < 400 && state.status !== "done"; i += 1) state = Seq.step(state, { type: state.status === "gap" ? "go" : "skipPhase", now: 1000 + i * 60_000 }).state;
  const summary = Seq.summarize(state);
  const results = summary.blocks.map((block) => ({ id: block.id, kind: block.kind, planned_sec: block.sec, actual_sec: block.sec, done: true }));
  const run = { id: "w-1", date: DATE, km: 3, sec: 1800, from: "timer", at: 1, startAt: Date.parse(`${DATE}T00:00:00Z`), workout: { id: summary.id, title: summary.title, blocks: summary.blocks } };
  const input = Up.appRunInput(run, "00000000-0000-8000-8000-000000000000", results, Date.parse(`${DATE}T12:00:00Z`));
  assert.ok(input);
  const body = JSON.stringify(input);
  assert.deepEqual(leakedMoves(body), []);
  assert.ok(!SETUP_WORDS.test(body));
});

test("lib/kit · 잇기 · 칩 · 바꾸기 파일에는 네트워크 호출 0(fetch · rpc · supabase)", () => {
  const files = ["lib/kit/index.ts", "lib/kit/setup.ts", "lib/kit/swap.ts", "lib/blocks/kit.ts", "lib/blocks/kit-data.ts", "lib/blocks/kit-store.ts", "lib/sequence/swap.ts", "components/kit/KitChips.tsx", "components/kit/KitPreview.tsx", "components/kit/KitDrawer.tsx", "components/sequence/KitActions.tsx"];
  for (const file of files) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.ok(!/\bfetch\(|\.rpc\(|supabase|XMLHttpRequest|sendBeacon/.test(text), file);
  }
});

function memoryStore() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), raw: () => [...data.values()].join("\n") };
}
