// 사이트 근력 탭 · 사전 동작 거르기(21-W1 · REVISION §64-7 · 64-8)의 계산 시험.
// 자료 = 진짜 사전 moves.json 판 2 + routines.json 판 2(tests/support/kit-data.mjs). 화면 부품(React)은 e2e-page-kit-*.mjs 가 봐요.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const K = await import("../lib/kit/index.ts");
const M = await import("../components/kit/model.ts");
const KS = await import("../lib/blocks/kit-store.ts");
const D = await import("../lib/blocks/kit-data.ts");
const { toKitMoves } = await import("../data/moves/kit.ts");
const { FIGURES } = await import("../components/moves/figure/poses.ts");
const { KIT_MOVES, ROUTINES_DOC, KIT_ROUTINES, KIT_ROUTINES_ALL } = await import("./support/kit-data.mjs");

const MOVES = toKitMoves(KIT_MOVES);
const ROUTINES = K.kitRoutinesFrom(ROUTINES_DOC);
const DATE = "2026-12-14";
const key = (setup) => K.setupKey(setup);

test("자료 한 벌: 근력 탭 · 사전 = 따라 하기(21-P2)와 같은 lib/blocks/kit-data(동작 133 · 틀 = kitRoutinesFrom)", () => {
  assert.deepEqual(D.KIT_ROUTINES, KIT_ROUTINES_ALL);
  assert.equal(D.KIT_MOVES.length, 133);
  assert.deepEqual(D.KIT_MOVES.map((move) => move.id), MOVES.map((move) => move.id));
  assert.equal(KIT_ROUTINES.strength.length > 0, true);
});

test("근력 탭: 네 조합 × 부위 6 × 분 4 — 빈 목록 0 · 조합 밖 0 · 꼭 필요한 것 0 · 덤벨 · 폼롤러 0 · 뜀 0 · ★2 까지", () => {
  for (const setup of K.KIT_SETUPS) {
    for (const { value: focus } of M.FOCUS_CHIPS) {
      for (const minutes of M.MINUTE_CHIPS) {
        const where = `${key(setup)} ${focus} ${minutes}분`;
        const list = M.strengthList({ moves: MOVES, routines: ROUTINES, setup, focus, minutes, date: DATE });
        assert.ok(list.items.length >= 3, `${where}: 동작 ${list.items.length}`);
        for (const item of list.items) {
          const move = MOVES.find((m) => m.id === item.move);
          assert.ok(move, `${where}: ${item.move} 사전에 있음`);
          assert.ok(K.inSetup(move, setup), `${where}: ${move.id} 조합 밖`);
          assert.equal(move.need, null, `${where}: ${move.id} 꼭 필요한 것`);
          assert.ok(move.gear === "none" || move.gear === "band", `${where}: ${move.id} ${move.gear}`);
          assert.equal(move.jump, false, `${where}: ${move.id} 뜀(입문)`);
          assert.ok(move.stars <= 2, `${where}: ${move.id} ★${move.stars}(입문 ★2 까지)`);
          assert.equal(move.group, "strength", `${where}: ${move.id} 근력 묶음`);
        }
      }
    }
  }
});

test("근력 탭: 칩을 바꾸면 목록이 바뀜 · 같은 날 · 같은 칩이면 같은 목록 · [↻] 이면 다른 목록", () => {
  const ask = { moves: MOVES, routines: ROUTINES, focus: "full", minutes: 15, date: DATE };
  const ids = (setup, extra = {}) => M.strengthList({ ...ask, setup, ...extra }).items.map((item) => item.move).join(",");
  const lists = K.KIT_SETUPS.map((setup) => ids(setup));
  assert.equal(new Set(lists).size, 4, `네 조합 목록이 서로 다름: ${lists.join(" | ")}`);
  for (const setup of K.KIT_SETUPS) assert.equal(ids(setup), ids(setup), "같은 날 · 같은 칩 = 같은 목록");
  const stand = K.KIT_SETUPS[0];
  assert.notEqual(ids(stand, { reroll: 1 }), ids(stand), "[↻] = 다시 뽑기");
  // 사이트 = lib/kit 그대로(앱과 같은 셈): 사이트 수준 · 최근 기록 없음
  const direct = K.buildStrength({ moves: MOVES, routines: ROUTINES, date: DATE, minutes: 15, setup: stand, focus: "full", level: M.SITE_LEVEL, reroll: 0, recent: [] });
  assert.deepEqual(M.strengthList({ ...ask, setup: stand }), direct);
});

test("손님 기본 = 서서만 · 맨몸 · 칩 낱말은 넷뿐", () => {
  const guest = K.setupFor(K.readSetup(null), DATE);
  assert.deepEqual(guest, { floor: false, band: false });
  assert.equal(M.placeWord(guest), "서서만");
  assert.equal(M.toolWord(guest), "맨몸");
  assert.equal(M.placeWord({ floor: true, band: false }), "바닥 OK");
  assert.equal(M.toolWord({ floor: false, band: true }), "밴드");
  assert.deepEqual([...Object.values(M.PLACE_WORD), ...Object.values(M.TOOL_WORD)], ["서서만", "바닥 OK", "맨몸", "밴드"]);
  assert.equal(M.KIT_SETUP_KEY, "robom:strength:setup:v1", "앱과 같은 저장 칸 이름(§64-8)");
});

test("한 줄 기준 글 · 근육 지도 빛", () => {
  assert.equal(M.itemDose({ reps: 10, sets: 3 }), "3 × 10회");
  assert.equal(M.itemDose({ sec: 30, sets: 1 }), "1 × 30초");
  assert.equal(M.itemDose({ m: 20, sets: 2 }), "2 × 20m");
  const muscles = { a: ["quads", "gmax"], b: ["gmax", "core", "hams"], c: [] };
  assert.deepEqual(M.musclesOfList(["a", "b", "c", "x"], (id) => muscles[id]), ["quads", "gmax", "core"]);
});

test("사전 거르기: 내 조합 미리 고름 = lib/kit inSetup 과 같은 동작 · [전체] = 133 · 뜀 없음", () => {
  assert.equal(MOVES.length, 133);
  for (const setup of K.KIT_SETUPS) {
    const mine = M.mySetupFilter(setup);
    for (const move of MOVES) assert.equal(M.matchDict(move, mine), K.inSetup(move, setup), `${key(setup)} ${move.id}`);
    assert.equal(M.isAllFilter(mine), false);
  }
  assert.equal(M.isAllFilter(M.ALL_FILTER), true);
  assert.equal(MOVES.filter((move) => M.matchDict(move, M.ALL_FILTER)).length, 133);
  const noJump = MOVES.filter((move) => M.matchDict(move, { ...M.ALL_FILTER, noJump: true }));
  assert.ok(noJump.length < 133 && noJump.every((move) => !move.jump), "뜀 없음");
  // 줄 안은 "또는", 줄끼리는 "그리고"
  const f = { ...M.ALL_FILTER, gear: ["band", "dumbbell"], part: ["hip"] };
  for (const move of MOVES) assert.equal(M.matchDict(move, f), (move.gear === "band" || move.gear === "dumbbell") && move.part === "hip", move.id);
  assert.deepEqual(M.toggleIn(["a", "b"], "a"), ["b"]);
  assert.deepEqual(M.toggleIn(["b"], "a"), ["b", "a"]);
});

test("사전 묶음 5: 모든 동작이 하나에 · 마무리 = 서서 · 맨몸 늘이기 · 풀어 주기 = 바닥 늘이기 · 폼롤러", () => {
  const counts = {};
  for (const move of MOVES) {
    const group = M.dictGroupOf(move);
    counts[group] = (counts[group] ?? 0) + 1;
    if (group === "cooldown") assert.ok(move.stance === "stand" && move.gear === "none", `${move.id} 마무리`);
  }
  assert.deepEqual(Object.keys(counts).sort(), M.DICT_GROUPS.map((group) => group.value).sort());
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), 133);
  // 자동 마무리 후보(routines.json)는 전부 사전 "마무리" 묶음에 보여요
  for (const id of K.allCandidates(ROUTINES, "cooldown")) {
    const move = MOVES.find((m) => m.id === id);
    if (move.group === "stretch") assert.equal(M.dictGroupOf(move), "cooldown", id);
  }
});

test("카드 아이콘: 자리 · 도구 늘 · 짚어도 됨 = aid · 꼭 필요한 것 = need · 꼭 필요한 것이 없으면 벽 · 기둥 0", () => {
  const needKinds = Object.keys(M.NEED_WORD);
  for (const move of MOVES) {
    const icons = M.cardIcons(move);
    const kinds = icons.map((icon) => icon.kind);
    assert.equal(kinds[0], move.stance, move.id);
    assert.equal(kinds[1], move.gear, move.id);
    assert.equal(kinds.includes("aid"), move.aid, `${move.id} 짚어도 됨`);
    assert.deepEqual(kinds.filter((kind) => needKinds.includes(kind)), move.need ? [move.need] : [], `${move.id} 꼭 필요한 것`);
    for (const icon of icons) assert.ok(icon.label.length > 0 && !/[.!?]|요$/.test(icon.label), `${move.id}: 낱말만 (${icon.label})`);
  }
});

test("그림: 꼭 필요한 것이 없는 동작은 벽 · 기둥을 그리지 않음(12/12 결정)", () => {
  for (const move of MOVES) {
    const figure = FIGURES[move.id];
    assert.ok(figure, `${move.id} 그림`);
    const wall = /"kind":"(wall|post)"/.test(JSON.stringify(figure));
    if (!move.need) assert.equal(wall, false, `${move.id}: need 없음 → 벽 · 기둥 0`);
  }
});

test("화면 파일: 자리 · 도구를 주소 · 요청에 넣지 않음 · 색은 토큰만 · 문장 0", () => {
  const dir = new URL("../components/kit/", import.meta.url);
  for (const name of readdirSync(dir)) {
    const source = readFileSync(new URL(name, dir), "utf8");
    if (/\.(ts|tsx)$/.test(name)) {
      assert.doesNotMatch(source, /\bfetch\(|XMLHttpRequest|sendBeacon|searchParams|location\.search|navigator\.sendBeacon/, `${name}: 네트워크 · 주소 0`);
      assert.doesNotMatch(source.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""), /#[0-9a-fA-F]{3,8}\b(?!["\w-])|rgba?\(/, `${name}: 날 색 0`);
    }
  }
  const store = readFileSync(new URL("store.ts", dir), "utf8");
  assert.match(store, /localStorage\.setItem\(KIT_SETUP_KEY/, "기기 안 한 칸");
  // 두 칸(자리 · 도구 · 최근 3일)은 기기 저장 말고는 어디로도: 키 이름이 나오는 파일은 저장 · 시험 · 방침 · 로그아웃뿐.
  for (const name of readdirSync(dir).filter((file) => /\.(ts|tsx)$/.test(file))) {
    const source = readFileSync(new URL(name, dir), "utf8");
    if (/RECENT_STORAGE_KEY|KIT_SETUP_KEY/.test(source)) assert.ok(["model.ts", "store.ts"].includes(name), `${name}: 키를 쓰는 곳`);
    assert.doesNotMatch(source, /robom:strength:recent/, `${name}: 최근 목록은 robom:kit:recent:v1 하나`);
  }
  for (const name of ["StrengthTab.tsx", "DictMoves.tsx", "SetupTiles.tsx", "SetupChips.tsx"]) {
    const source = readFileSync(new URL(name, dir), "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /심박|칼로리|kcal|bpm/i, `${name}: 심박 · 칼로리 0`);
    assert.doesNotMatch(source, />[^<{]*[가-힣][^<{]*(요|니다|세요)[.!]?\s*</, `${name}: 설명 문장 0`);
  }
});

test("근력만 하는 날의 준비 · 마무리(따라 하기와 같은 startLine): 바닥 동작 0 · 도구 0 · 꼭 필요한 것 0 · 준비는 제자리 · 네 조합 × 14일 × 분 4", () => {
  for (const setup of K.KIT_SETUPS) {
    for (let day = 1; day <= 14; day += 1) {
      const date = `2026-12-${String(day).padStart(2, "0")}`;
      for (const minutes of M.MINUTE_CHIPS) {
        const where = `${key(setup)} ${date} ${minutes}분`;
        const made = M.strengthDay({ data: D.KIT_DATA, moves: MOVES, routines: ROUTINES, setup, focus: "full", minutes, date });
        assert.deepEqual(made.built.map((block) => block.kind), ["warmup", "strength", "cooldown"], `${where}: 블록 줄`);
        assert.deepEqual(made.line.blocks.map((block) => block.kind), ["warmup", "strength", "cooldown"]);
        const [warmup, strength, cooldown] = made.built;
        assert.equal(warmup.template, ROUTINES.pick.warmup.strength, `${where}: 제자리 틀`);
        assert.deepEqual(strength.items, made.routine.items, `${where}: 근력 = 탭 목록 그대로`);
        assert.deepEqual(made.line.blocks[1].moves.map((ref) => ref.moveId), made.routine.items.map((item) => item.move));
        assert.ok(warmup.items.length >= 3 && cooldown.items.length >= 2, `${where}: 빈 블록`);
        for (const [kind, block] of [["준비", warmup], ["마무리", cooldown]]) {
          for (const item of block.items) {
            const move = MOVES.find((m) => m.id === item.move);
            assert.equal(move.stance, "stand", `${where} ${kind}: ${move.id} 바닥 동작`);
            assert.ok(K.easyOk(move), `${where} ${kind}: ${move.id} 서서 · 맨몸 · 꼭 필요한 것 없음`);
            if (kind === "준비") assert.notEqual(move.space, "lane", `${where} 준비: ${move.id} 길 동작`);
          }
        }
      }
    }
  }
});

class MemoryStorage {
  #map = new Map();
  getItem(key) { return this.#map.has(key) ? this.#map.get(key) : null; }
  setItem(key, value) { this.#map.set(key, String(value)); }
  removeItem(key) { this.#map.delete(key); }
}

test("최근 목록 빼기(따라 하기와 같은 robom:kit:recent:v1 · 근력 블록 kit-strength): 칸 · 동작 id 만 · 같은 날은 같은 목록 · 다음 날은 최근 2개를 뒤로 · 종류마다 4번", () => {
  assert.equal(KS.RECENT_STORAGE_KEY, "robom:kit:recent:v1");
  const store = new MemoryStorage();
  const SALT = "kit-strength";
  const ask = { moves: MOVES, routines: ROUTINES, setup: K.KIT_SETUPS[0], focus: "full", minutes: 15 };
  const first = M.strengthList({ ...ask, date: "2026-12-10", recent: KS.readRecent("strength", "2026-12-10", SALT, store) });
  KS.rememberRecent("strength", "2026-12-10", SALT, K.picksOf(first.items), store);
  const doc = JSON.parse(store.getItem(KS.RECENT_STORAGE_KEY));
  assert.deepEqual(Object.keys(doc.strength[0]).sort(), ["date", "picks", "salt"]);
  for (const pick of doc.strength[0].picks) assert.deepEqual(Object.keys(pick).sort(), ["move", "slot"], "칸 · 동작 id 만");
  assert.deepEqual([doc.warmup, doc.cooldown], [[], []], "근력 탭은 근력 종류에만");
  // 같은 날 · 같은 블록: 넘기는 최근 목록 0 → 다시 열어도 같은 목록
  assert.deepEqual(KS.readRecent("strength", "2026-12-10", SALT, store), []);
  assert.deepEqual(M.strengthList({ ...ask, date: "2026-12-10", recent: KS.readRecent("strength", "2026-12-10", SALT, store) }), first);
  // 다음 날: 들어감 → lib/kit 그대로(최근 2개에 나온 동작은 뒤로)
  const recent = KS.readRecent("strength", "2026-12-11", SALT, store);
  assert.equal(recent.length, 1, "최근 1개");
  const next = M.strengthList({ ...ask, date: "2026-12-11", recent });
  assert.deepEqual(next, K.buildStrength({ moves: MOVES, routines: ROUTINES, date: "2026-12-11", minutes: 15, setup: ask.setup, focus: "full", level: M.SITE_LEVEL, reroll: 0, recent }), "lib/kit 그대로");
  assert.notDeepEqual(next, M.strengthList({ ...ask, date: "2026-12-11" }), "최근 목록이 있으면 다른 목록");
  // 같은 날 · 같은 블록은 바꿔 씀 · 종류마다 4번까지 · 틀린 글은 무시
  KS.rememberRecent("strength", "2026-12-11", SALT, [{ slot: "A", move: "squat" }], store);
  KS.rememberRecent("strength", "2026-12-11", SALT, [{ slot: "A", move: "lunge" }], store);
  assert.equal(JSON.parse(store.getItem(KS.RECENT_STORAGE_KEY)).strength.length, 2);
  for (const day of ["12", "13", "14", "15"]) KS.rememberRecent("strength", `2026-12-${day}`, SALT, [{ slot: "A", move: "squat" }], store);
  assert.equal(JSON.parse(store.getItem(KS.RECENT_STORAGE_KEY)).strength.length, KS.RECENT_KEEP, "종류마다 4번");
  store.setItem(KS.RECENT_STORAGE_KEY, "{나쁜 글");
  assert.deepEqual(KS.readRecent("strength", "2026-12-16", SALT, store), []);
  // 화면이 쓰는 블록 id 가 같은지
  const storeSource = readFileSync(new URL("../components/kit/store.ts", import.meta.url), "utf8");
  assert.match(storeSource, /STRENGTH_SALT = "kit-strength"/);
  assert.match(storeSource, /rememberRecent\("strength", date, STRENGTH_SALT, picks\)/);
});

test("메뉴: 위 메뉴 \"근력\" = /train/#strength(헬스 탭 #gym 은 근력 탭 맨 아래 [헬스 기록])", () => {
  const nav = readFileSync(new URL("../components/shell/nav.tsx", import.meta.url), "utf8");
  assert.match(nav, /\{ key: "gym", label: "근력", href: "\/train\/#strength" \}/);
  assert.doesNotMatch(nav, /href: "\/train\/#gym"/);
  // 훈련 화면 다섯째 판: 훈련 아래 = 내 플랜 · 러닝 · 근력 · 프로그램(식단은 자료만 남기고 메뉴에서 뺌).
  const subs = nav.slice(nav.indexOf('item("train", "훈련"'), nav.indexOf('item("log"'));
  assert.deepEqual([...subs.matchAll(/label: "([^"]+)", href: "([^"]+)"/g)].map((m) => [m[1], m[2]]), [["내 플랜", "/plan/"], ["러닝", "/train/"], ["근력", "/train/#strength"], ["프로그램", "/train/#program"]]);
  const tab = readFileSync(new URL("../components/kit/StrengthTab.tsx", import.meta.url), "utf8");
  assert.match(tab, /<a className="kt-gym" href="\/train\/#gym">헬스 기록<\/a>/);
  assert.match(tab, /kit=\{\{ setup: running\.setup, level \}\}/, "따라 하기 = 21-P2 화면([다른 동작으로] · [쉬운 걸로]) · 수준 = 회원 수준(손님 3)");
});
