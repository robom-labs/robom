// 내 플랜 달력(2주): 날짜별 블록 줄(robom:days:v1)을 칸으로 읽고, 담기 · 빼기 · 옮기기 · 비우기 · 채우기 · 지난주 그대로.
// 모두 순수 함수이고 한 번에 한 번씩 되돌릴 수 있어요. 프로그램에서 저절로 들어갔던 옛 블록(program 딱지)은 건드리지도 보이지도 않아요.
import { SUNDAY_FIRST, addDaysIso, daysUntil, sundayIndex, weekSunday } from "../dates";
import { dayLines, GONE_KEEP, type Days, type EditKind } from "../blocks/store";
import type { Block, BlockLine } from "../blocks/types";
import type { KitSetup } from "../kit/types";
import { gymBlock, gymItem, gymOfBlock, type GymMin } from "./gym";
import { runBlock, runItem, TAGS, tagOfWorkout } from "./item";
import { LIBRARY, nameOfSteps } from "./library";
import { menuOf } from "./menu";
import { kindOf, type DeviceRun } from "../records/quick";
import { minutesText, type Ability, type Show } from "./settings";
import type { CellGym, CellRun, DayCell, GymItem, RunItem, WeekView } from "./types";

const newId = (head: string) => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${head}-${Math.random().toString(36).slice(2, 12)}`);
const LIB = new Map(LIBRARY.map((item) => [item.id, item]));

// ── 읽기 ──
const mineBlocks = (days: Pick<Days, "lines">, date: string) => dayLines(days, date).flatMap((line) => line.blocks).filter((block) => !block.suggested && !block.program);
const isRun = (block: Block) => (block.kind === "run" || block.kind === "walk") && !!block.workout;
const isGym = (block: Block) => block.kind === "strength" || block.kind === "drill";

/** 달력 · 폰의 러닝 블록 → 화면 모양. 옛 이름으로 담긴 것은 새 이름으로 보여요. */
export function itemOfBlock(block: Block, ability: Ability): RunItem | null {
  const { workout } = block;
  if (!workout) return null;
  const known = workout.source === "named" && workout.ref ? LIB.get(workout.ref) : undefined;
  const keep = workout.source === "custom" || !!known;
  const made = keep ? null : nameOfSteps(workout.steps, workout.kind);
  return runItem({
    ability, steps: workout.steps, min: block.min, source: workout.source, ref: workout.ref,
    tag: known?.tag ?? made?.tag ?? tagOfWorkout(workout, block.title),
    name: known?.name ?? made?.name ?? block.title,
  });
}

export type DayParts = { runs: Block[]; gyms: Block[] };
export const partsOf = (days: Pick<Days, "lines">, date: string): DayParts => {
  const blocks = mineBlocks(days, date);
  return { runs: blocks.filter(isRun), gyms: blocks.filter(isGym) };
};

/** 한 날이 끝났는지 보는 값: 기록이 있는 날 · 오늘 끝낸 블록. */
export type DoneMarks = { runDates: ReadonlySet<string>; gymDates: ReadonlySet<string>; blockIds: ReadonlySet<string>; /** 그날 기록을 더한 한 줄 */ logs?: ReadonlyMap<string, string> };
export const NO_MARKS: DoneMarks = { runDates: new Set(), gymDates: new Set(), blockIds: new Set() };

const MILE_KM = 1.609344;
/** 날마다 기록을 더한 한 줄: "5km · 33분" · 근력만 있으면 "근력 20분". 짠 것 없이 달린 날의 칸에 적어요. */
export function logLines(runs: readonly Pick<DeviceRun, "date" | "km" | "sec" | "kind">[], show?: Show): Map<string, string> {
  const days = new Map<string, { km: number; sec: number; gym: number }>();
  for (const run of runs) {
    const day = days.get(run.date) ?? { km: 0, sec: 0, gym: 0 };
    if (kindOf(run) === "strength") day.gym += run.sec;
    else { day.km += run.km; day.sec += run.sec; }
    days.set(run.date, day);
  }
  return new Map([...days].map(([date, { km, sec, gym }]) => {
    const far = Math.round((show?.unit === "mile" ? km / MILE_KM : km) * 10) / 10;
    const run = [far > 0 ? `${far}${show?.unit === "mile" ? "mi" : "km"}` : "", sec >= 30 ? minutesText(sec / 60) : ""].filter(Boolean).join(" · ");
    return [date, run || (gym >= 30 ? `근력 ${minutesText(gym / 60)}` : "")];
  }));
}

export const doneOn = (parts: DayParts, date: string, marks: DoneMarks) => {
  const { runs, gyms } = parts;
  if (runs.length) return marks.runDates.has(date) || runs.some((block) => marks.blockIds.has(block.id));
  if (gyms.length) return marks.gymDates.has(date) || gyms.some((block) => marks.blockIds.has(block.id));
  return marks.runDates.has(date) || marks.gymDates.has(date);
};

const HARD_NEXT = new Set(["iv", "ls", "hl"]);
/** 담을 수 있는 마지막 날(다음 주 토요일). */
export const lastDay = (today: string) => addDaysIso(weekSunday(today), 13);
export const canEditDay = (date: string, today: string) => date >= today && date <= lastDay(today);

export type ProgramCell = { name: string; min: number; on?: boolean; runs?: number; gyms?: number };
export type CellInput = {
  days: Pick<Days, "lines">; today: string; ability: Ability; gymMin: GymMin; marks?: DoneMarks;
  /** 등록한 프로그램의 그날 훈련. on = 폰에 담기는 날(내 러닝이 없거나 오늘 프로그램 쪽을 고름), runs · gyms = 그때 세는 수 */
  programOf?: (date: string) => ProgramCell | null;
};

export function dayCell(date: string, input: CellInput): DayCell {
  const { days, today, ability, gymMin, marks = NO_MARKS, programOf } = input;
  const parts = partsOf(days, date);
  const runs = parts.runs.map((block): CellRun | null => { const item = itemOfBlock(block, ability); return item && { blockId: block.id, item }; }).filter((run): run is CellRun => !!run);
  const gyms = parts.gyms.map((block): CellGym => { const item = gymOfBlock(block, gymMin); return { blockId: block.id, id: item?.id ?? null, name: item?.name ?? block.title, min: block.min }; });
  const isPast = date < today;
  const done = doneOn(parts, date, marks);
  const day = sundayIndex(date);
  const empty = !runs.length && !gyms.length;
  let warn = "";
  if (!isPast && parts.gyms.some((block) => gymOfBlock(block, gymMin)?.legs)) {
    const next = partsOf(days, addDaysIso(date, 1)).runs[0];
    const item = next ? itemOfBlock(next, ability) : null;
    if (item && HARD_NEXT.has(item.tag)) warn = `내일 ${item.tagName}`;
  }
  const program = programOf?.(date) ?? null;
  const gymMins = gyms.reduce((sum, gym) => sum + gym.min, 0);
  return {
    date, day, dayName: SUNDAY_FIRST[day], dayNum: Number(date.slice(8)), isToday: date === today, isPast, canEdit: canEditDay(date, today),
    state: done ? "done" : isPast ? (empty ? "rest" : "missed") : "open",
    run: runs[0] ?? null, extra: runs.slice(1), gyms,
    min: gymMins + (program?.on ? program.min : runs.reduce((sum, run) => sum + run.item.min, 0)),
    log: empty && done ? marks.logs?.get(date) ?? "" : "",
    empty, warn, program: program && { name: program.name, min: program.min },
  };
}

const dot = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`;
export function weekOf(sunday: string, input: CellInput): WeekView {
  const { today } = input;
  const cells = Array.from({ length: 7 }, (_, index) => dayCell(addDaysIso(sunday, index), input));
  const apart = Math.round(daysUntil(sunday, weekSunday(today)) / 7);
  // 프로그램이 폰에 담기는 날은 그 훈련으로 세요(칸 합계와 같은 값).
  const programs = cells.map((cell) => { const program = input.programOf?.(cell.date); return program?.on ? program : null; });
  const runs = cells.reduce((sum, cell, index) => sum + (programs[index] ? programs[index].runs ?? 0 : (cell.run ? 1 : 0) + cell.extra.length), 0);
  const gyms = cells.reduce((sum, cell, index) => sum + cell.gyms.length + (programs[index]?.gyms ?? 0), 0);
  const min = cells.reduce((sum, cell) => sum + cell.min, 0);
  const open = cells.filter((cell) => cell.canEdit);
  const before = Array.from({ length: 7 }, (_, index) => partsOf(input.days, addDaysIso(sunday, index - 7)));
  return {
    sunday, cells,
    title: apart === 0 ? "이번 주" : apart === 1 ? "다음 주" : apart === -1 ? "지난주" : `${dot(sunday)} 주`,
    range: `${dot(sunday)} ~ ${dot(addDaysIso(sunday, 6))}`,
    sum: [runs ? `러닝 ${runs}` : "", gyms ? `근력 ${gyms}` : "", runs || gyms ? minutesText(min) : ""].filter(Boolean).join(" · "),
    canFill: open.length > 0 && open.every((cell) => cell.empty),
    canCopy: before.some((parts) => parts.runs.length || parts.gyms.length),
    copyName: apart === 1 ? "이번 주 그대로" : "지난주 그대로",
  };
}

// ── 고치기(순수) ──
/** 하루의 차례: 달리기 전 근력 → 러닝 → 나머지 근력. */
const inOrder = ({ runs, gyms }: DayParts): Block[] => {
  const first = gyms.filter((block) => gymOfBlock(block, 10)?.group === "pre");
  return [...first, ...runs, ...gyms.filter((block) => !first.includes(block))];
};
type DayEdit = { date: string; parts: DayParts };

/** 여러 날을 한 번에 고쳐요(되돌리기 한 번). 준비 운동 · 마무리 옛 블록은 고친 날에서 빠져요(타이머가 알아서 해요). */
function apply(days: Days, edits: readonly DayEdit[], what: EditKind, now: number): Days {
  let lines = days.lines;
  const gone: { id: string; at: number }[] = [];
  for (const { date, parts } of edits) {
    const blocks = inOrder(parts);
    const day = dayLines({ lines }, date);
    const home = day.find((line) => line.blocks.some((block) => !block.program)) ?? day[0];
    const next: BlockLine[] = [];
    for (const line of day) {
      const kept = line.blocks.filter((block) => block.program);
      const all = line === home ? [...kept, ...blocks] : kept;
      if (all.length) next.push({ ...line, blocks: all, updatedAt: now });
      else gone.push({ id: line.id, at: now });
    }
    if (!home && blocks.length) next.push({ id: newId("l"), date, slot: null, blocks, updatedAt: now });
    lines = [...lines.filter((line) => line.date !== date), ...next];
  }
  return { ...days, lines, gone: [...days.gone, ...gone].slice(-GONE_KEEP), undo: { lines: days.lines, gone: days.gone, at: now, what } };
}

const withId = (block: Omit<Block, "id">): Block => ({ ...block, id: newId("b") });
export const blockOfRun = (item: RunItem): Block => withId(runBlock(item));
export const blockOfGym = (item: GymItem): Block => ({ ...gymBlock(item), id: newId("b") });

type From = { date: string; blockId: string };
/** 러닝 담기: 그날 러닝은 하나(있으면 바뀜). from 이 있으면 옮기기 — 오늘 이후끼리는 서로 자리를 바꿔요. */
export function putRun(days: Days, date: string, item: RunItem, today: string, now: number, from?: From): Days {
  const to = partsOf(days, date);
  if (from && from.date !== date) {
    const src = partsOf(days, from.date);
    const moving = src.runs.find((block) => block.id === from.blockId);
    if (!moving) return days;
    const back = from.date >= today ? to.runs.slice(0, 1) : [];
    return apply(days, [
      { date: from.date, parts: { ...src, runs: [...back, ...src.runs.filter((block) => block !== moving)] } },
      { date, parts: { ...to, runs: [moving, ...to.runs.slice(1)] } },
    ], "move", now);
  }
  if (from) return days;
  return apply(days, [{ date, parts: { ...to, runs: [blockOfRun(item), ...to.runs.slice(1)] } }], "insert", now);
}

/** 근력 담기: 하루에 여러 개, 같은 루틴은 한 번만. */
export function putGym(days: Days, date: string, item: GymItem, now: number, from?: From): Days {
  const to = partsOf(days, date);
  const has = to.gyms.some((block) => gymOfBlock(block, 10)?.id === item.id);
  if (from) {
    if (from.date === date) return days;
    const src = partsOf(days, from.date);
    const moving = src.gyms.find((block) => block.id === from.blockId);
    if (!moving) return days;
    return apply(days, [
      { date: from.date, parts: { ...src, gyms: src.gyms.filter((block) => block !== moving) } },
      { date, parts: has ? to : { ...to, gyms: [...to.gyms, moving] } },
    ], "move", now);
  }
  return has ? days : apply(days, [{ date, parts: { ...to, gyms: [...to.gyms, blockOfGym(item)] } }], "insert", now);
}

export function takeBlock(days: Days, { date, blockId }: From, now: number): Days {
  const parts = partsOf(days, date);
  if (![...parts.runs, ...parts.gyms].some((block) => block.id === blockId)) return days;
  const keep = (block: Block) => block.id !== blockId;
  return apply(days, [{ date, parts: { runs: parts.runs.filter(keep), gyms: parts.gyms.filter(keep) } }], "remove", now);
}

/** 하루를 통째로 옮기기: 오늘 이후끼리는 바꾸고, 지난날 것은 가져오기만. */
export function moveDay(days: Days, from: string, to: string, today: string, now: number): Days {
  if (from === to) return days;
  const a = partsOf(days, from);
  const b = partsOf(days, to);
  if (!a.runs.length && !a.gyms.length) return days;
  return apply(days, [{ date: to, parts: a }, { date: from, parts: from < today ? { runs: [], gyms: [] } : b }], "move", now);
}
export function clearDay(days: Days, date: string, now: number): Days {
  const parts = partsOf(days, date);
  return parts.runs.length || parts.gyms.length ? apply(days, [{ date, parts: { runs: [], gyms: [] } }], "remove", now) : days;
}

const fresh = (block: Block): Block => {
  const copy: Block = { ...block, id: newId("b"), ...(block.moves ? { moves: block.moves.map((move) => ({ ...move })) } : {}) };
  delete copy.program;
  return copy;
};
/** [지난주 그대로](다음 주 줄은 [이번 주 그대로]): 오늘부터 그 주 토요일까지만 채워요. */
export function copyLastWeek(days: Days, sunday: string, today: string, now: number): Days {
  const edits = Array.from({ length: 7 }, (_, index) => addDaysIso(sunday, index)).filter((date) => canEditDay(date, today)).map((date) => {
    const src = partsOf(days, addDaysIso(date, -7));
    return { date, parts: { runs: src.runs.map(fresh), gyms: src.gyms.map(fresh) } };
  });
  return edits.length ? apply(days, edits, "copy-week", now) : days;
}

// ── 내 기록에 맞게 채우기 ──
const RUN_DAYS: Record<number, readonly number[]> = { 2: [0, 3], 3: [0, 3, 6], 4: [0, 2, 4, 6], 5: [0, 1, 3, 4, 6], 6: [0, 1, 2, 4, 5, 6] };
const WALKRUN_DAYS = [0, 2, 4, 6, 1, 3];
type DayPick = { index: number; min: number };

/** 주 N번 러닝 + 근력 두 번. 힘든 날 앞에는 하체 근력을 두지 않아요. */
export function weekPlan(ability: Ability, gymMin: GymMin, setup?: KitSetup): { run: RunItem | null; gym: GymItem | null }[] {
  const n = Math.max(2, Math.min(6, ability.perWeek));
  const picks: (DayPick | null)[] = Array(7).fill(null);
  if (ability.cls < 3) WALKRUN_DAYS.slice(0, n).forEach((day) => { picks[day] = { index: 0, min: 30 }; });
  else {
    const run = RUN_DAYS[n];
    const base = ability.rec ? 40 : 30;
    run.forEach((day) => { picks[day] = { index: 0, min: base }; });
    picks[0] = { index: 0, min: 30 };
    if (n >= 3) picks[run[n - 1]] = ability.rec ? { index: 3, min: 70 } : { index: ability.run >= 50 ? 3 : 0, min: ability.run >= 50 ? 60 : ability.run + 10 };
    const mid = run[Math.floor((n - 1) / 2)];
    if (mid !== 0) picks[mid] = { index: 1, min: 40 };
    else picks[run[n - 1]] = { index: 1, min: 40 };
    if (n >= 5) { picks[run[n - 2]] = { index: 4, min: 30 }; picks[run[1]] = { index: 2, min: 50 }; }
  }
  const runs = picks.map((pick) => (pick ? menuOf(ability, pick.min)[pick.index] : null));
  const gyms: (GymItem | null)[] = Array(7).fill(null);
  gyms[0] = gymItem("coreA", gymMin, setup);
  let left = 1;
  for (let day = 1; day < 7 && left > 0; day += 1) {
    const next = runs[day + 1];
    if (runs[day] || (next && TAGS[next.tag].effortN + (next.tag === "ls" ? 1 : 0) >= 2)) continue;
    gyms[day] = gymItem("leg", gymMin, setup);
    left -= 1;
  }
  for (let day = 1; day < 7 && left > 0; day += 1) if ((picks[day]?.index === 0 || picks[day]?.index === 4) && !gyms[day]) { gyms[day] = gymItem("coreA", gymMin, setup); left -= 1; }
  return runs.map((run, day) => ({ run, gym: gyms[day] }));
}

export function fillWeek(days: Days, sunday: string, ability: Ability, gymMin: GymMin, today: string, now: number, setup?: KitSetup): Days {
  const plan = weekPlan(ability, gymMin, setup);
  const edits = plan.map(({ run, gym }, index) => ({ date: addDaysIso(sunday, index), parts: { runs: run ? [blockOfRun(run)] : [], gyms: gym ? [blockOfGym(gym)] : [] } })).filter(({ date }) => canEditDay(date, today));
  return edits.length ? apply(days, edits, "copy-week", now) : days;
}
