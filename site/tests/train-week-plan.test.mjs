// 훈련 화면 계산: 기록 줄 · 오늘 여섯 훈련 · 2주 달력(담기 · 빼기 · 옮기기 · 채우기 · 지난주 그대로) · 폰의 오늘 한 줄.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { emptyDays } = await import("../lib/blocks/store.ts");
const { addDaysIso, weekSunday } = await import("../lib/dates.ts");
const { flatten } = await import("../lib/plan-engine/steps.ts");
const { paceOf } = await import("../lib/plan-engine/paces.ts");
const { qualityFor } = await import("../lib/plan-engine/sessions.ts");
const { gymItem } = await import("../lib/train-week/gym.ts");
const { menuOf } = await import("../lib/train-week/menu.ts");
const { makeProgram, programDay, programGym, programGymBlockId, programRun } = await import("../lib/train-week/program.ts");
const { abilityOf, parseSettings, recordView, RUN_STEPS, START } = await import("../lib/train-week/settings.ts");
const { todayLine, todayPick, todayView } = await import("../lib/train-week/today.ts");
const { clearDay, copyLastWeek, dayCell, fillWeek, lastDay, moveDay, partsOf, putGym, putRun, takeBlock, weekOf, weekPlan } = await import("../lib/train-week/week.ts");

const TODAY = "2026-12-22"; // 화요일
const STAND = { floor: false, band: false };
const FLOOR = { floor: true, band: false };
const NOW = 1_797_000_000_000;
const me52 = { race: { km: 10, sec: 52 * 60 } };
const rec = (min10k, patch = {}) => abilityOf({ ...START, ...patch }, { race: { km: 10, sec: min10k * 60 } });
const mins = (run, patch = {}) => abilityOf({ ...START, mode: "min", run, ...patch }, {});
const seconds = (item, ability) => flatten(item.steps, paceOf(ability.paces)).reduce((sum, step) => sum + step.sec, 0);
const input = (days, ability = rec(52), today = TODAY) => ({ days, today, ability, gymMin: 10 });

test("기록 줄: 분까지만, 목표 · 남은 분 · 중간 목표", () => {
  const view = recordView({ ...START, goals: { "10k": 48 } }, { race: { km: 10, sec: 52 * 60 + 31 } });
  assert.deepEqual([view.nowText, view.goalText, view.gapText, view.mid], ["52분", "48분", "4분 남음", null]);
  const far = recordView({ ...START, goals: { "10k": 42 } }, me52);
  assert.equal(far.mid, 50);
  assert.equal(recordView({ ...START, goals: { "10k": null } }, me52).goal, null);
  assert.equal(recordView({ ...START, dist: "half" }, { race: { km: 21.0975, sec: 115 * 60 } }).nowText, "1시간 55분");
});

test("처음 온 사람은 펼친 줄 · 기본 값, 지금보다 느린 목표는 안 보여요", () => {
  const view = recordView(START, {});
  assert.equal(view.fresh, true);
  assert.equal(view.nowText, "52분");
  assert.equal(recordView({ ...START, goals: { "10k": 55 } }, me52).goal, null);
  assert.equal(recordView({ ...START, set: true }, {}).fresh, false);
});

test("설정 글자가 깨져도 틀린 칸만 처음 값", () => {
  assert.deepEqual(parseSettings("{"), START);
  const value = parseSettings(JSON.stringify({ v: 1, mode: "min", run: 7, warm: 10, perWeek: 99, pick: { date: "x", side: "mine" } }));
  assert.deepEqual([value.mode, value.run, value.warm, value.perWeek, value.pick], ["min", START.run, 10, START.perWeek, null]);
});

test("오늘 시간 20~120분: 여섯 훈련, 구간을 더하면 적힌 분(± 30초), 잠긴 것은 필요한 분", () => {
  for (const ability of [rec(38), rec(45), rec(52), rec(65), rec(80), mins(1), mins(3), mins(10), mins(20), mins(30), mins(60)]) {
    for (let min = 20; min <= 120; min += 10) {
      const menu = menuOf(ability, min);
      assert.ok(menu.length >= 5 && menu.length <= 6, `${ability.cls} ${min}: ${menu.length}`);
      assert.equal(new Set(menu.map((item) => item.key)).size, menu.length, `${min} 같은 훈련 없음: ${menu.map((item) => item.name)}`);
      for (const item of menu) {
        assert.ok(Math.abs(seconds(item, ability) - item.min * 60) <= 31, `${item.name} ${min}분: ${seconds(item, ability) / 60}`);
        assert.ok(item.steps.every((step) => step.min === undefined || step.min > 0), `${item.name} 음수 구간`);
        assert.ok(item.lock ? item.lock === item.min && item.lock > min : item.min <= min, `${item.name} 잠금`);
        assert.ok(!/걷뛰|지속주|LSD|회복런|입문|초급/.test(item.name));
      }
    }
  }
});

// 시간을 길게 골라도 본 훈련 · 워밍업 · 쿨다운은 한도까지(QA U3: 워밍업 62분 · 대회 페이스 2km × 5 · 1km 인터벌 × 10).
const TIMES = [30, 45, 60, 80, 90, 120, 180];
const WHO = [
  // 이름 · 실력 · 한도 { 인터벌 km · 템포런 분 · 대회 페이스 km } · 120분을 골랐을 때(템포런 · 인터벌 · 대회 페이스)
  ["10K 45분", rec(45), { iv: 5, tp: 40, rp: 6 }, ["20분 템포런 × 2|73", "1km 인터벌 × 5|63", "대회 페이스 1km × 5|59"]],
  ["10K 52분", rec(52), { iv: 4, tp: 35, rp: 6 }, ["17분 템포런 × 2|67", "800m 인터벌 × 5|59", "대회 페이스 1km × 4|55"]],
  ["10K 70분", rec(70), { iv: 2, tp: 25, rp: 6 }, ["12분 템포런 × 2|57", "400m 인터벌 × 5|51", "대회 페이스 1km × 2|45"]],
  ["기록 없음(처음 값 52분)", abilityOf(START, {}), { iv: 4, tp: 35, rp: 6 }, ["17분 템포런 × 2|67", "800m 인터벌 × 5|59", "대회 페이스 1km × 4|55"]],
  ["기록 없음(한 번에 30분)", mins(30), { iv: 2, tp: 25, rp: 6 }, ["12분 템포런 × 2|57", "2분 인터벌 × 6|52", "대회 페이스 15분|45"]],
  ["기록 없음(한 번에 10분)", mins(10), null, null],
  ["기록 없음(한 번에 1분)", mins(1), null, null],
];
const MAIN = { iv: "interval", tp: "tempo", rp: "race" };
/** 본 훈련만 더한 값(사이 천천히 빼고). */
const mainOf = (item, ability) => flatten(item.steps, paceOf(ability.paces)).filter((step) => step.kind === MAIN[item.tag] && !step.rest);

test("오늘 시간 30~180분 × 기록: 본 훈련 · 워밍업 · 쿨다운이 한도 안, 남는 시간은 안 채움", () => {
  for (const [name, ability, limit, longest] of WHO) {
    const before = new Map();
    for (const min of TIMES) {
      const menu = menuOf(ability, min);
      assert.ok(menu.length >= 5 && menu.length <= 6, `${name} ${min}: ${menu.length}`);
      menu.forEach((item, index) => {
        const at = `${name} · ${min}분 · ${item.name}`;
        assert.ok(Math.abs(seconds(item, ability) - item.min * 60) <= 31, `${at}: 구간을 더하면 적힌 분`);
        assert.ok(item.lock ? item.min === item.lock : item.min <= min, `${at}: 고른 시간 안`);
        for (const step of item.steps) {
          if (["warmup", "cooldown"].includes(step.kind) || (step.kind === "walk" && item.tag !== "wk")) assert.ok(step.min > 0 && step.min <= 15, `${at}: ${step.kind} ${step.min}분`);
        }
        if (item.tag === "jog") assert.ok(item.min <= (limit ? 60 : 180), `${at}: 60분을 넘기면 롱런`);
        if (item.tag === "ls" && limit) assert.equal(item.min, Math.max(60, min), `${at}: 롱런 는 고른 만큼`);
        if (MAIN[item.tag] && limit) {
          const main = mainOf(item, ability);
          const total = main.reduce((sum, step) => sum + (item.tag === "tp" ? step.sec / 60 : step.m / 1000), 0);
          assert.ok(total <= limit[item.tag] + 0.01, `${at}: 본 훈련 ${total}`);
          if (item.tag === "iv") assert.ok(main.every((step) => step.sec <= 300), `${at}: 한 번에 5분까지`);
        }
        // 시간을 늘렸는데 훈련이 도로 짧아지지 않아요(같은 줄끼리, 내림 1분).
        const key = `${item.tag}${item.tag === "wr" ? index : ""}`;
        if (!item.lock) { assert.ok(item.min >= (before.get(key) ?? 0) - 1, `${at}: ${before.get(key)}분보다 짧음`); before.set(key, item.min); }
      });
      if (longest && min >= 120) assert.deepEqual(["tp", "iv", "rp"].map((tag) => menu.find((item) => item.tag === tag)?.key), longest, `${name} ${min}`);
    }
  }
});

test("대회 페이스: 5K 는 3km, 하프 · 풀코스도 대회 거리의 절반 아래", () => {
  for (const [dist, km, min, most] of [["5k", 5, 25, 3], ["10k", 10, 52, 6], ["half", 21.0975, 115, 9.5], ["full", 42.195, 240, 10]]) for (const goal of [undefined, null]) {
    const ability = abilityOf({ ...START, dist, goals: goal === null ? { [dist]: null } : {} }, { race: { km, sec: min * 60 } });
    for (const time of TIMES) {
      const item = menuOf(ability, time).find((each) => each.tag === "rp");
      const total = mainOf(item, ability).reduce((sum, step) => sum + step.m / 1000, 0);
      assert.ok(total >= 1 - 0.01 && total <= most + 0.01, `${dist} ${time}분 ${item.name}: ${total}km`);
    }
  }
});

test("한도는 플랜 엔진이 그 수준에 주는 가장 긴 강훈련과 같아요", () => {
  for (const [level, min10k] of [75, 65, 55, 45, 40, 35].entries()) {
    const ability = rec(min10k);
    const made = (slot, order) => qualityFor(slot, 0, { km: 10, level, paces: ability.paces, order, hills: false, goalPace: true, budget: 20 });
    const menu = menuOf(ability, 180);
    const tempo = Math.max(...[0, 2, 4].map((order) => made("tempo", order).steps.find((step) => step.kind === "tempo").min));
    const mine = mainOf(menu.find((item) => item.tag === "tp"), ability).reduce((sum, step) => sum + step.sec / 60, 0);
    assert.ok(mine <= tempo && mine >= Math.min(40, tempo) - 1, `${min10k}분 템포런 ${mine} / 플랜 ${tempo}`);
    const step = made("speed", 0).steps.find((each) => each.kind === "interval");
    const km = mainOf(menu.find((item) => item.tag === "iv"), ability).reduce((sum, each) => sum + each.m / 1000, 0);
    assert.ok(Math.abs(km - (step.m * step.reps) / 1000) <= 0.81, `${min10k}분 인터벌 ${km} / 플랜 ${(step.m * step.reps) / 1000}`);
  }
});

test("페이스 · 거리는 기록으로 맞출 때만", () => {
  assert.ok(menuOf(rec(52), 40).every((item) => item.km !== null && item.pace));
  assert.ok(menuOf(mins(10), 40).every((item) => item.km === null && !item.pace && item.rows.every((row) => !row.pace)));
});

test("담기: 하루 러닝 하나(있으면 바뀜), 근력은 여럿 · 같은 루틴 한 번", () => {
  const ability = rec(52);
  const [easy, tempo] = menuOf(ability, 40);
  let days = putRun(emptyDays(), TODAY, easy, TODAY, NOW);
  days = putRun(days, TODAY, tempo, TODAY, NOW);
  days = putGym(putGym(putGym(days, TODAY, gymItem("coreA", 10), NOW), TODAY, gymItem("coreA", 10), NOW), TODAY, gymItem("leg", 10), NOW);
  const cell = dayCell(TODAY, input(days));
  assert.equal(cell.run.item.name, tempo.name);
  assert.equal(cell.run.item.key, tempo.key);
  assert.equal(cell.extra.length, 0);
  assert.deepEqual(cell.gyms.map((gym) => gym.id), ["coreA", "leg"]);
  assert.equal(cell.min, 40 + cell.gyms.reduce((sum, gym) => sum + gym.min, 0));
});

test("옮기기: 오늘 이후끼리는 자리를 바꾸고, 지난날 것은 가져오기만", () => {
  const ability = rec(52);
  const [easy, tempo] = menuOf(ability, 40);
  const tomorrow = addDaysIso(TODAY, 1);
  const past = addDaysIso(TODAY, -1);
  let days = putRun(putRun(emptyDays(), TODAY, easy, TODAY, NOW), tomorrow, tempo, TODAY, NOW);
  const id = partsOf(days, tomorrow).runs[0].id;
  const swapped = putRun(days, TODAY, tempo, TODAY, NOW, { date: tomorrow, blockId: id });
  assert.equal(dayCell(TODAY, input(swapped)).run.item.name, tempo.name);
  assert.equal(dayCell(tomorrow, input(swapped)).run.item.name, easy.name);
  days = putRun(emptyDays(), past, tempo, TODAY, NOW);
  const moved = moveDay(putRun(days, TODAY, easy, TODAY, NOW), past, TODAY, TODAY, NOW);
  assert.equal(dayCell(TODAY, input(moved)).run.item.name, tempo.name);
  assert.equal(dayCell(past, input(moved)).empty, true);
});

test("빼기 · 비우기 뒤에는 빈 줄이 남지 않고 한 번에 되돌릴 값이 남아요", () => {
  const item = menuOf(rec(52), 30)[0];
  const days = putRun(emptyDays(), TODAY, item, TODAY, NOW);
  const out = takeBlock(days, { date: TODAY, blockId: partsOf(days, TODAY).runs[0].id }, NOW + 1);
  assert.equal(out.lines.length, 0);
  assert.equal(out.gone.length, 1);
  assert.deepEqual(out.undo.lines, days.lines);
  assert.equal(clearDay(days, TODAY, NOW).lines.length, 0);
  assert.equal(clearDay(out, TODAY, NOW), out);
});

test("프로그램에서 저절로 들어갔던 옛 블록은 보이지도 지워지지도 않아요", () => {
  const old = { id: "pg-1", kind: "run", title: "이지 30분", min: 30, workout: { mode: "run", kind: "easy", min: 30, steps: [{ kind: "easy", min: 30, effort: 1 }], source: "program" }, program: { id: "p", week: 1, index: 0 } };
  const warm = { id: "w1", kind: "warmup", title: "준비", min: 5 };
  const days = { ...emptyDays(), lines: [{ id: "l1", date: TODAY, slot: null, blocks: [warm, old], updatedAt: 1 }] };
  assert.equal(dayCell(TODAY, input(days)).empty, true);
  const next = putRun(days, TODAY, menuOf(rec(52), 30)[0], TODAY, NOW);
  assert.ok(next.lines[0].blocks.some((block) => block.id === "pg-1"));
  assert.ok(next.lines[0].blocks.every((block) => block.kind !== "warmup"));
});

test("채우기: 주 2~6번, 하체 근력 다음 날은 힘든 날이 아니고 지난날은 안 건드려요", () => {
  for (const ability of [rec(45), rec(52), rec(70), mins(2), mins(10), mins(30), mins(60)]) {
    for (let perWeek = 2; perWeek <= 6; perWeek += 1) {
      const plan = weekPlan({ ...ability, perWeek }, 10);
      assert.equal(plan.filter((day) => day.run).length, perWeek);
      assert.equal(plan.filter((day) => day.gym).length, 2, `주 ${perWeek}번 근력`);
      plan.forEach((day, index) => { if (day.gym?.legs && plan[index + 1]?.run) assert.ok(!["iv", "ls", "tp", "rp", "hl"].includes(plan[index + 1].run.tag), `주 ${perWeek}번 ${index}`); });
      assert.ok(plan.every((day) => !day.run || day.run.lock === 0 || day.run.lock === day.run.min));
    }
  }
  const sunday = weekSunday(TODAY);
  const days = fillWeek(emptyDays(), sunday, rec(52), 10, TODAY, NOW);
  assert.ok(days.lines.every((line) => line.date >= TODAY && line.date <= addDaysIso(sunday, 6)));
  const next = fillWeek(emptyDays(), addDaysIso(sunday, 7), rec(52), 10, TODAY, NOW);
  const week = weekOf(addDaysIso(sunday, 7), input(next));
  assert.equal(week.title, "다음 주");
  assert.equal(week.canFill, false);
  assert.match(week.sum, /^러닝 3 · 근력 2 · /);
  assert.ok(week.cells.every((cell) => !cell.warn || !/인터벌|롱런/.test(cell.warn)));
});

test("지난주 그대로: 새 블록으로 옮겨 적고, 다음 주 토요일까지만 담겨요", () => {
  const sunday = weekSunday(TODAY);
  const nextSunday = addDaysIso(sunday, 7);
  const days = fillWeek(emptyDays(), sunday, rec(52), 10, sunday, NOW);
  assert.equal(weekOf(nextSunday, input(days)).canCopy, true);
  const copied = copyLastWeek(days, nextSunday, TODAY, NOW);
  assert.equal(partsOf(copied, nextSunday).runs.length, partsOf(days, sunday).runs.length);
  const ids = copied.lines.flatMap((line) => line.blocks.map((block) => block.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(lastDay(TODAY), addDaysIso(nextSunday, 6));
  assert.equal(dayCell(addDaysIso(nextSunday, 7), input(copied)).canEdit, false);
});

test("내일 인터벌 알림 · 완료 · 안 함", () => {
  const ability = rec(52);
  const interval = menuOf(ability, 50)[2];
  let days = putGym(emptyDays(), TODAY, gymItem("leg", 10), NOW);
  days = putRun(days, addDaysIso(TODAY, 1), interval, TODAY, NOW);
  assert.equal(dayCell(TODAY, input(days)).warn, "내일 인터벌");
  const past = addDaysIso(TODAY, -1);
  days = putRun(days, past, interval, TODAY, NOW);
  assert.equal(dayCell(past, input(days)).state, "missed");
  assert.equal(dayCell(past, { ...input(days), marks: { runDates: new Set([past]), gymDates: new Set(), blockIds: new Set() } }).state, "done");
});

const program = () => { const made = makeProgram({ dist: "10k", nowSec: 52 * 60, goalSec: 48 * 60, runMin: 60, perWeek: 6, period: { kind: "weeks", weeks: 8 }, today: TODAY }); assert.ok(made.ok); return made.stored; };

test("폰: 둘 다 있으면 내 훈련표가 먼저, 고르면 러닝만 바뀌고 근력은 그대로", () => {
  const stored = program();
  const day = [0, 1, 2, 3, 4].map((by) => addDaysIso(TODAY, by)).find((date) => programRun(stored, date));
  const ability = rec(52);
  const days = putGym(putRun(emptyDays(), day, menuOf(ability, 30)[0], day, NOW), day, gymItem("coreA", 10), NOW);
  const base = { days, stored, settings: START, ability, date: day, setup: STAND };
  assert.equal(todayPick(base).canSwitch, true);
  assert.equal(todayPick(base).side, "mine");
  const other = todayView({ ...base, settings: { ...START, pick: { date: day, side: "program" } } }, "/plan/");
  assert.equal(other.side, "program");
  assert.equal(other.run.key, programRun(stored, day).key);
  assert.deepEqual(other.gyms.map((gym) => gym.id), ["coreA"]);
  assert.equal(todayPick({ ...base, settings: { ...START, pick: { date: addDaysIso(day, -1), side: "program" } } }).side, "mine");
  assert.equal(todayPick({ ...base, settings: { ...START, skip: day } }).canSwitch, false);
});

test("폰 시간 = 본 운동 + 준비 운동 + 마무리, 타이머 줄도 같은 차례 · 같은 분", () => {
  const ability = rec(52);
  const days = putGym(putRun(emptyDays(), TODAY, menuOf(ability, 40)[1], TODAY, NOW), TODAY, gymItem("coreA", 10), NOW);
  const base = { days, stored: null, settings: START, ability, date: TODAY, setup: STAND };
  const view = todayView(base, "/plan/");
  assert.equal(view.totalMin, view.mainMin + 10);
  assert.deepEqual(view.care, { show: true, on: true, warm: 5, cool: 5, pre: false });
  assert.equal(view.startHref, `/plan/?run=today-${TODAY}`);
  const line = todayLine(base);
  assert.deepEqual(line.blocks.map((block) => block.kind), ["warmup", "run", "strength", "cooldown"]);
  assert.equal(line.blocks.reduce((sum, block) => sum + block.min, 0), view.totalMin);
  const off = { ...base, settings: { ...START, care: false } };
  assert.equal(todayView(off, "/plan/").totalMin, view.mainMin);
  assert.ok(todayLine(off).blocks.every((block) => block.kind !== "warmup" && block.kind !== "cooldown"));
});

test("달리기 전 몸풀기를 담은 날: 몸풀기가 준비 운동 자리를 대신해 한 번만, 빼면 준비 운동이 돌아옴", () => {
  const ability = rec(52);
  const plain = putGym(putRun(emptyDays(), TODAY, menuOf(ability, 40)[1], TODAY, NOW), TODAY, gymItem("coreA", 10), NOW);
  const base = { days: putGym(plain, TODAY, gymItem("wake", 10), NOW), stored: null, settings: START, ability, date: TODAY, setup: STAND };
  const view = todayView(base, "/plan/");
  const line = todayLine(base);
  assert.deepEqual(line.blocks.map((block) => block.title), ["달리기 전 몸풀기", view.run.name, "코어", "마무리"]);
  assert.equal(line.blocks.filter((block) => block.kind === "warmup").length, 0);
  assert.deepEqual(view.care, { show: true, on: true, warm: 0, cool: 5, pre: true });
  assert.equal(view.totalMin, view.mainMin + 5);
  assert.equal(line.blocks.reduce((sum, block) => sum + block.min, 0), view.totalMin);
  // 준비 운동 5분이 몸풀기 5분으로 바뀐 것이라 전체 분은 담기 전과 같아요.
  const before = todayView({ ...base, days: plain }, "/plan/");
  assert.equal(before.totalMin, view.totalMin);
  assert.equal(before.care.warm, 5);
});

/** 러닝 + 근력 · 근력만 있는 날을 프로그램에서 찾아요. */
const week = (stored, want) => Array.from({ length: 14 }, (_, by) => addDaysIso(TODAY, by)).find((date) => { const day = programDay(stored, date, programGym(true, STAND)); return !!day.run === want.run && !!day.gym === want.gym; });

test("프로그램 근력: 달력 줄 · 폰 · 타이머가 프로그램 탭과 같은 값, 끄면 모두에서 빠짐", () => {
  const stored = program();
  const ability = rec(52);
  const both = week(stored, { run: true, gym: true });
  assert.ok(both, "러닝과 근력이 같이 있는 날");
  const { run, gym } = programDay(stored, both, programGym(true, STAND));
  const base = { days: emptyDays(), stored, settings: START, ability, date: both, setup: STAND };
  const view = todayView(base, "/plan/");
  assert.equal(view.side, "program");
  assert.equal(view.run.key, run.key);
  assert.deepEqual(view.gyms.map((item) => [item.blockId, item.id, item.min]), [[programGymBlockId(stored.id, both), gym.id, gym.min]]);
  assert.deepEqual(view.gyms[0].item, gym);
  const line = todayLine(base);
  assert.deepEqual(line.blocks.map((block) => block.kind), ["warmup", "run", "strength", "cooldown"]);
  assert.deepEqual(line.blocks[2].moves, gym.refs.map((ref) => ({ ...ref })));
  assert.equal(line.blocks.reduce((sum, block) => sum + block.min, 0), view.totalMin);
  // 달력에는 흐린 한 줄만, 칸에 담기지는 않아요.
  const programOf = (date) => { const day = programDay(stored, date, programGym(true, STAND)); return { name: [day.run?.name, day.gym?.name].filter(Boolean).join(", "), min: 0 }; };
  const cell = dayCell(both, { ...input(emptyDays()), programOf });
  assert.equal(cell.program.name, `${run.name}, ${gym.name}`);
  assert.equal(cell.empty, true);
  // '근력 같이' 를 끄면
  const off = { ...base, settings: { ...START, programGym: false } };
  assert.equal(todayView(off, "/plan/").gyms.length, 0);
  assert.deepEqual(todayLine(off).blocks.map((block) => block.kind), ["warmup", "run", "cooldown"]);
});

test("프로그램 근력만 있는 날: 빈 폰이 아니고 시작할 수 있고, 끝내면 완료", () => {
  const stored = program();
  const only = week(stored, { run: false, gym: true });
  assert.ok(only, "근력만 있는 날");
  const base = { days: emptyDays(), stored, settings: START, ability: rec(52), date: only, setup: STAND };
  const view = todayView(base, "/plan/");
  assert.equal(view.empty, false);
  assert.equal(view.run, null);
  assert.equal(view.gyms[0].id, "leg");
  assert.equal(view.totalMin, view.gyms[0].min);
  assert.equal(view.done, false);
  assert.equal(view.startHref, `/plan/?run=today-${only}`);
  const line = todayLine(base);
  assert.deepEqual(line.blocks.map((block) => block.id), [programGymBlockId(stored.id, only)]);
  const marks = { runDates: new Set(), gymDates: new Set(), blockIds: new Set([line.blocks[0].id]) };
  assert.equal(todayView({ ...base, marks }, "/plan/").done, true);
  // 오늘 근력을 빼면 빈 폰
  const out = { ...base, settings: { ...START, skipGym: only } };
  assert.equal(todayView(out, "/plan/").empty, true);
  assert.equal(todayLine(out), null);
});

test("프로그램 근력: 내 훈련표를 고른 날에는 안 섞임 · 같은 루틴을 담았으면 한 번만 · 러닝과 근력은 따로 빠짐", () => {
  const stored = program();
  const ability = rec(52);
  const date = week(stored, { run: true, gym: true });
  const { gym } = programDay(stored, date, programGym(true, STAND));
  const mine = putRun(emptyDays(), date, menuOf(ability, 30)[0], date, NOW);
  const base = { days: mine, stored, settings: START, ability, date, setup: STAND };
  const view = (patch) => todayView({ ...base, ...patch }, "/plan/");
  assert.equal(view({}).side, "mine");
  assert.equal(view({}).gyms.length, 0);
  assert.deepEqual(todayLine(base).blocks.map((block) => block.kind), ["warmup", "run", "cooldown"]);
  const theirs = { pick: { date, side: "program" } };
  assert.deepEqual(view({ settings: { ...START, ...theirs } }).gyms.map((item) => item.id), [gym.id]);
  // 내가 담은 같은 루틴이 있으면 내 것 하나만
  const same = view({ days: putGym(mine, date, gymItem(gym.id, 20), NOW), settings: { ...START, ...theirs } });
  assert.equal(same.gyms.length, 1);
  assert.equal(same.gyms[0].min, 20);
  // 하나씩 빼기
  const noRun = view({ days: emptyDays(), settings: { ...START, skip: date } });
  assert.equal(noRun.run, null);
  assert.deepEqual(noRun.gyms.map((item) => item.id), [gym.id]);
  const noGym = view({ days: emptyDays(), settings: { ...START, skipGym: date } });
  assert.ok(noGym.run);
  assert.equal(noGym.gyms.length, 0);
  assert.equal(view({ settings: { ...START, skip: date, skipGym: date } }).canSwitch, false);
  assert.equal(parseSettings(JSON.stringify({ ...START, skipGym: date })).skipGym, date);
  assert.equal(parseSettings(JSON.stringify({ ...START, skipGym: 3 })).skipGym, null);
});

test("담아 둔 근력도 지금 자리 · 도구로: 폰과 타이머가 같고 저장된 것은 그대로", () => {
  const ability = rec(52);
  const days = putGym(emptyDays(), TODAY, gymItem("coreA", 15, FLOOR), NOW);
  const saved = JSON.stringify(days);
  const base = { days, stored: null, settings: START, ability, date: TODAY, setup: STAND };
  const ids = (item) => item.refs.map((ref) => ref.moveId);
  assert.deepEqual(todayView(base, "/plan/").gyms[0].item, { ...gymItem("coreA", 15, STAND) });
  assert.deepEqual(todayLine(base).blocks[0].moves.map((ref) => ref.moveId), ids(gymItem("coreA", 15, STAND)));
  assert.deepEqual(todayLine({ ...base, setup: FLOOR }).blocks[0].moves.map((ref) => ref.moveId), ids(gymItem("coreA", 15, FLOOR)));
  assert.equal(JSON.stringify(days), saved);
});

test("빈 폰: 권하는 훈련 하나, 어제 힘들었으면 가벼운 것", () => {
  const ability = rec(52);
  const base = { days: emptyDays(), stored: null, settings: START, ability, date: TODAY, setup: STAND };
  const view = todayView(base, "/plan/");
  assert.equal(view.empty, true);
  assert.equal(view.startHref, "");
  assert.equal(view.suggest.tag, "jog");
  assert.equal(todayLine(base), null);
  const hard = putRun(emptyDays(), addDaysIso(TODAY, -1), menuOf(ability, 50)[2], TODAY, NOW);
  assert.equal(todayView({ ...base, days: hard }, "/plan/").suggest.tag, "rc");
});

test("한 번에 N분 눈금은 커지는 차례", () => {
  assert.ok(RUN_STEPS.every((step, index) => index === 0 || step > RUN_STEPS[index - 1]));
});

test("설정에서 마일 · 시속을 고르면 거리와 페이스 글이 그 단위로 나온다(저장하는 구간은 그대로)", () => {
  const me = { race: { km: 10, sec: 52 * 60 } };
  const km = menuOf(abilityOf(START, me), 30)[0];
  const mile = menuOf(abilityOf(START, me, { unit: "mile", pace: "per" }), 30)[0];
  const speed = menuOf(abilityOf(START, me, { unit: "km", pace: "speed" }), 30)[0];
  assert.match(km.pace, /^\d+:\d\d~\d+:\d\d\/km$/);
  assert.match(mile.pace, /^\d+:\d\d~\d+:\d\d\/mi$/);
  assert.match(speed.pace, /^\d+\.\d~\d+\.\dkm\/h$/);
  assert.equal(mile.dist.unit, "mi");
  assert.ok(Math.abs(mile.dist.value * 1.609 - km.dist.value) < 0.1);
  assert.deepEqual(mile.steps, km.steps);
  assert.equal(mile.key, km.key);
});
