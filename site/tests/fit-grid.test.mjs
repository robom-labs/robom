// 훈련 고르기 화면(⑱-1 판 Fit) 계산 시험: 표 칸 만들기 · 평소 시간 칸 고르기 · 넣기 저장 · 수준 칩 · 페이스 글.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const F = await import("../lib/fit/index.ts");
const B = await import("../lib/blocks/types.ts");
const S = await import("../lib/blocks/store.ts");
const M = await import("../lib/me-values/index.ts");
const { PROGRAMS } = await import("../data/train-v2/programs.ts");

const memory = () => {
  const map = new Map();
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), map };
};

test("표 칸: 수준 9 × 달리기/걷기 × 6칸 — 범위 안 칸은 모두 훈련(빈칸 0), 칸 분 = 훈련 분", () => {
  let cells = 0;
  for (const level of B.FIT_LEVELS) {
    for (const mode of ["run", "walk"]) {
      for (const speed of mode === "walk" ? ["easy", "brisk", "fast"] : [undefined]) {
        const grid = F.buildGrid({ level, mode, speed });
        assert.equal(grid.length, F.gridKinds(level, mode).length, `${level} ${mode}: 줄 수`);
        for (const row of grid) {
          assert.equal(row.cells.length, B.TIME_CELLS.length);
          for (const cell of row.cells) {
            cells += 1;
            if (!cell.ok) {
              assert.equal(cell.workout, null);
              assert.match(cell.label, /^\d+분(부터|까지)$/, `${level} ${row.kind} ${cell.min}: 흐린 칸 글`);
              continue;
            }
            assert.ok(cell.workout && cell.workout.steps.length >= 3, `${level} ${mode} ${row.kind} ${cell.min}: 빈칸`);
            assert.equal(cell.workout.min, cell.min, `${level} ${row.kind} ${cell.min}: 분`);
            assert.ok(cell.label.length > 0);
          }
        }
      }
    }
  }
  assert.ok(cells > 500);
});

test("표 줄: 입문부터 6종류, 첫걸음은 그 단계 종류만, 걷기는 6종류 · 오늘 플랜 종류에 ★ 하나", () => {
  assert.deepEqual(F.gridKinds(5, "run").map((c) => c.kind), ["easy", "tempo", "interval", "lsd", "recovery", "race"]);
  assert.deepEqual(F.gridKinds(0, "run").map((c) => `${c.mode}:${c.kind}`), ["walk:easy", "walk:brisk", "walk:loosen"]);
  assert.deepEqual(F.gridKinds(1, "run").map((c) => c.kind), ["walkrun", "easy", "loosen"]);
  assert.equal(F.gridKinds(3, "walk").length, 6);
  const grid = F.buildGrid({ level: 5, mode: "run", planKind: "tempo" });
  assert.deepEqual(grid.filter((row) => row.star).map((row) => row.kind), ["tempo"]);
});

test("범위 밖 칸: LSD 60분부터(입문 40분부터) · 회복 40분까지 → 흐린 칸, 누르면 가장 가까운 시간", () => {
  const mid = F.buildGrid({ level: 5, mode: "run" });
  const lsd = mid.find((row) => row.kind === "lsd");
  assert.deepEqual(lsd.cells.map((cell) => cell.ok), [false, false, false, false, true, true]);
  assert.equal(lsd.cells[0].label, "60분부터");
  assert.equal(lsd.cells[0].near, 60);
  const rec = mid.find((row) => row.kind === "recovery");
  assert.deepEqual(rec.cells.map((cell) => cell.ok), [true, true, true, false, false, false]);
  assert.equal(rec.cells[5].label, "40분까지");
  assert.equal(rec.cells[5].near, 40);
  const intro = F.buildGrid({ level: 3, mode: "run" }).find((row) => row.kind === "lsd");
  assert.equal(intro.cells[2].ok, true, "입문 LSD 40분");
  assert.equal(intro.cells[1].near, 40);
  // 범위 밖 칸의 가까운 시간으로 다시 만들면 훈련이 나와요.
  const again = F.gridCell({ level: 5, mode: "run" }, { mode: "run", kind: "lsd" }, lsd.cells[1].near);
  assert.ok(again.ok && again.workout.min === 60);
});

test("걷뛰 비율 칩 · 걷기 빠르기 칩이 칸에 들어가요", () => {
  const ratio = F.buildGrid({ level: 1, mode: "run", ratio: "2:1" }).find((row) => row.kind === "walkrun");
  assert.match(ratio.cells[1].label, /^2:1 × \d+$/);
  const fast = F.buildGrid({ level: 3, mode: "walk", speed: "fast" }).find((row) => row.kind === "easy");
  assert.equal(fast.cells[0].workout.speed, "fast");
});

test("평소 시간 칸: 최근 4주 기록 분의 가운데 값 → 가장 가까운 칸, 기록이 없으면 가입 값(없으면 30)", () => {
  const today = "2026-12-11";
  assert.equal(F.usualMinutes([], today), 30);
  assert.equal(F.usualMinutes([], today, 55), 50, "같으면 짧은 칸");
  assert.equal(F.usualMinutes([], today, 120), 90);
  const runs = [
    { date: "2026-12-10", sec: 41 * 60 },
    { date: "2026-12-05", sec: 38 * 60 },
    { date: "2026-11-20", sec: 62 * 60 },
    { date: "2026-11-01", sec: 95 * 60 }, // 4주 밖
    { date: "2026-12-12", sec: 95 * 60 }, // 내일(틀린 날)
  ];
  assert.equal(F.usualMinutes(runs, today), 40);
  assert.equal(F.usualMinutes([{ date: today, sec: 88 * 60 }, { date: today, sec: 92 * 60 }], today), 90);
  assert.equal(F.snapCell(24), 20);
  assert.equal(F.snapCell(26), 30);
  assert.equal(F.customMin(47), 45);
  assert.equal(F.customMin(3), 15);
  assert.equal(F.customMin(999), 240);
});

test("수준: 고른 수준 → 기록 → 없음 · 칩 글 · 기록 수준이 다르면 그 수준 기준 페이스", () => {
  assert.equal(F.resolveLevel({}), null);
  assert.equal(F.resolveLevel({ race: { km: 10, sec: 55 * 60 } }), 5);
  assert.equal(F.resolveLevel({ race: { km: 10, sec: 55 * 60 }, fitLevel: 1 }), 1);
  assert.deepEqual(F.levelChip(5, {}), { name: "중급", tenK: "55:00" });
  assert.deepEqual(F.levelChip(5, { race: { km: 10, sec: 52 * 60 + 10 } }), { name: "중급", tenK: "52:10" });
  assert.deepEqual(F.levelChip(6, { race: { km: 10, sec: 52 * 60 + 10 } }), { name: "고급", tenK: "45:00" });
  assert.deepEqual(F.levelChip(1, {}), { name: "첫걸음 2 · 걷뛰", tenK: null });
  const me = { race: { km: 10, sec: 52 * 60 + 10 } };
  assert.notDeepEqual(F.pacesFor(5, me), F.levelPaces(5), "내 기록 페이스");
  assert.deepEqual(F.pacesFor(8, me), F.levelPaces(8), "구경은 그 수준 기준");
  // me-values 는 수준을 받아 두고 틀린 값은 버려요.
  assert.equal(M.cleanMe({ fitLevel: 4 }).fitLevel, 4);
  assert.equal(M.cleanMe({ fitLevel: 9 }).fitLevel, undefined);
  assert.equal(M.cleanMe({ fitLevel: "3" }).fitLevel, undefined);
  assert.equal(M.cleanMe({ level: 4 }).fitLevel, undefined, "이름은 fitLevel 하나");
  assert.deepEqual(M.parseMe(JSON.stringify({ fitLevel: 0, weightKg: 52 })), { fitLevel: 0, weightKg: 52 });
});

test("자세히: 구간 줄(번호 · 이름 · 반복 · 시간)과 본운동 페이스 · km/h", () => {
  const workout = F.fitToTime({ mode: "run", kind: "interval", min: 30, level: 5 });
  const rows = F.stepRows(workout);
  assert.equal(rows.length, workout.steps.length);
  assert.deepEqual(rows.map((row) => row.no), rows.map((_, i) => i + 1));
  assert.equal(rows[0].name, "준비");
  assert.equal(rows.at(-1).name, "마무리");
  const main = rows.find((row) => row.main);
  assert.ok(main && main.reps >= 2 && main.rest, "반복 + 사이");
  const pace = F.mainPace(workout);
  assert.ok(pace[0] < pace[1] && pace[1] - pace[0] === 10);
  assert.match(F.paceText(pace, false).value, /^\d:\d\d~\d:\d\d$/);
  assert.equal(F.paceText([300, 300], true).value, "12.0");
  assert.equal(F.paceText([300, 360], true).value, "10.0~12.0", "km/h 는 작은 것부터");
  assert.equal(F.kmh(360), 10);
  // 마일 설정: 5:00/km = 8:03/mi · 12.0km/h = 7.5mph
  assert.deepEqual(F.paceText([300, 330], false, true), { value: "8:03~8:51", unit: "/mi" });
  assert.deepEqual(F.paceText([300, 300], true, true), { value: "7.5", unit: "mph" });
  assert.equal(F.paceText([300, 330], false).unit, "/km");
  const walk = F.fitToTime({ mode: "walk", kind: "brisk", min: 30, speed: "brisk" });
  assert.deepEqual(F.mainPace(walk), [600, 600]);
  assert.equal(F.clockMin(1.5), "1:30");
  assert.equal(F.clockMin(0.5), "30초");
});

test("넣기: 그날 블록 줄에 진짜 저장 — 달리기 + 앞뒤 흐린 준비 · 마무리, 새로 읽어도 남음, 되돌리기 한 번", () => {
  const store = memory();
  const date = "2026-12-11";
  const workout = F.fitToTime({ mode: "run", kind: "tempo", min: 40, level: 5 });
  const edit = F.addWorkoutToDay(S.emptyDays(), workout, date, 1000);
  assert.ok(edit.ok);
  assert.ok(S.writeDays(edit.days, store));
  const back = S.readDays(store);
  const lines = S.dayLines(back, date);
  assert.equal(lines.length, 1);
  const kinds = lines[0].blocks.map((block) => `${block.kind}${block.suggested ? "?" : ""}`);
  assert.deepEqual(kinds, ["warmup?", "run", "cooldown?"]);
  const run = lines[0].blocks[1];
  assert.equal(run.title, "템포런 40분");
  assert.equal(run.workout.source, "fit");
  assert.deepEqual(run.workout.steps, workout.steps);
  assert.equal(B.lineMinutes(lines[0]), 40, "제안 블록은 분 셈 밖");
  // 같은 날 하나 더: 같은 줄 끝에, 되돌리기는 넣기 전 한 번.
  const walk = F.fitToTime({ mode: "walk", kind: "loosen", min: 20, speed: "easy" });
  const two = F.addWorkoutToDay(back, walk, date, 2000, { auto: true });
  assert.ok(two.ok);
  const again = S.dayLines(two.days, date)[0].blocks.map((block) => `${block.kind}${block.suggested ? "?" : ""}`);
  assert.deepEqual(again, ["warmup?", "run", "cooldown?", "warmup", "walk", "cooldown"]);
  assert.deepEqual(S.undoDays(two.days).lines, back.lines);
  // 근력 10분 더하기 · 프로그램 블록 넣기.
  const gym = F.addStrengthToDay(two.days, date, 3000);
  assert.ok(gym.ok);
  assert.equal(S.dayLines(gym.days, date)[0].blocks.at(-1).routineId, "strength-10");
  const program = PROGRAMS.find((item) => item.id === "first-run-8");
  const block = F.programBlock(program, 2, 1, 0, "", null);
  const put = F.addWorkoutToDay(S.emptyDays(), block, "2026-12-12", 4000);
  assert.ok(put.ok);
  const placed = S.dayLines(put.days, "2026-12-12")[0].blocks.find((item) => item.kind === "run");
  assert.deepEqual(placed.program, { id: "first-run-8", week: 1, index: 0 });
  assert.ok(placed.id.length > 0);
});

test("쉬운 화면 프로그램 · 날짜 칩", () => {
  assert.deepEqual(F.programsFor(0, PROGRAMS).map((p) => p.level), [0, 0, 0]);
  assert.ok(F.programsFor(1, PROGRAMS).every((p) => Math.abs(p.level - 1) <= 1));
  assert.ok(F.programsFor(2, PROGRAMS, "walk").every((p) => p.groups.includes("walk")));
  assert.deepEqual(F.dayChoices("2026-12-31"), ["2026-12-31", "2027-01-01", "2027-01-02"]);
});

test("표 칸 글 · 줄 머리 이름: 종류 말은 줄 머리에 있으니 칸에서는 빼고, 긴 이름은 두 덩이", () => {
  assert.equal(F.tableLabel("이지 12분"), "12분");
  assert.equal(F.tableLabel("목표 페이스 1km"), "1km");
  assert.equal(F.tableLabel("롱런 40분"), "40분");
  assert.equal(F.tableLabel("400m × 7"), "400m×7");
  assert.equal(F.tableLabel("8분 × 3"), "8분×3");
  assert.equal(F.tableLabel("60분부터"), "60분부터");
  assert.equal(F.tableLabel("1:2 × 4"), "1:2×4");
  assert.deepEqual(F.nameLines("오르막 · 계단 걷기"), ["오르막 · 계단", "걷기"]);
  assert.deepEqual(F.nameLines("LSD"), ["LSD"]);
  // 표에 나오는 모든 칸 글이 짧아요(PC 좁은 칸 · 1024 에서 한 줄, 숫자 글꼴 기준 "1.2km×27" 이 가장 긴 꼴): 8글자 · 한글 4자까지.
  const mins = Array.from({ length: 46 }, (_, i) => 15 + i * 5); // 직접 15 ~ 240분
  for (const mode of ["run", "walk"]) for (const level of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    for (const row of F.buildGrid({ level, mode, mins })) for (const cell of row.cells) {
      const text = F.tableLabel(cell.label);
      assert.ok(text.length <= 8 && (text.match(/[가-힣]/g) ?? []).length <= 4, `${mode} ${level} ${row.kind}: ${text}`);
    }
  }
});
