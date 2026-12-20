// 폰에 담긴 오늘: 내 훈련표 러닝 또는 프로그램 러닝 하나 + 내 근력 여러 개(프로그램 쪽이면 프로그램 근력도).
// 준비 운동 · 마무리는 설정(분)이고 타이머 줄을 만들 때만 붙어요. 달리기 전 몸풀기를 담은 날은 그것이 준비 운동을 대신해요.
import { addDaysIso, dayNumber, SUNDAY_FIRST, sundayIndex } from "../dates";
import { readDays, type Days } from "../blocks/store";
import { todaySetup } from "../blocks/kit-store";
import type { Block, BlockLine } from "../blocks/types";
import type { KitSetup } from "../kit/types";
import { readMe } from "../me-values";
import { programBlockId } from "../plan-day/adapter";
import { readPlan, type StoredPlan } from "../plan-store/store";
import { gymBlock, gymInSetup, gymOfBlock, type GymMin } from "./gym";
import { runBlock } from "./item";
import { menuOf } from "./menu";
import { programDay, programGym, programGymBlockId, programOn, type ProgramDay } from "./program";
import { abilityOf, readSettings, type Ability, type Settings } from "./settings";
import type { RunItem, Side, TodayView } from "./types";
import { doneOn, itemOfBlock, NO_MARKS, partsOf, type DoneMarks, type ProgramCell } from "./week";

export const TODAY_LINE = "today-";
export const todayLineId = (date: string) => `${TODAY_LINE}${date}`;

export type TodayInput = { days: Pick<Days, "lines">; stored: StoredPlan | null; settings: Settings; ability: Ability; date: string; /** 설정 › 근력의 자리 · 도구 */ setup: KitSetup; marks?: DoneMarks };

const NONE: ProgramDay = { run: null, gym: null };
/** 그날 프로그램 훈련(등록 안 함 · 쉬는 날이면 빈 값, 오늘 뺀 것은 빼고). */
export function programToday({ stored, settings, date, setup }: Pick<TodayInput, "stored" | "settings" | "date" | "setup">): ProgramDay {
  if (!stored || !programOn(stored, date)) return NONE;
  const day = programDay(stored, date, programGym(settings.programGym, setup));
  return { run: settings.skip === date ? null : day.run, gym: settings.skipGym === date ? null : day.gym };
}

/** 폰에 든 훈련이 어디 것인지: 내 러닝과 프로그램이 둘 다 있으면 오늘 고른 쪽(처음은 내 훈련표). 내 근력은 어느 쪽이든 그대로 있어요. */
export function todayPick(input: TodayInput) {
  const { days, stored, settings, ability, date, setup } = input;
  const parts = partsOf(days, date);
  const mine = parts.runs[0] ?? null;
  const program = programToday(input);
  const own = parts.gyms.map((gym) => gymInSetup(gym, setup));
  // 같은 루틴을 내가 이미 담았으면 한 번만.
  const extra = program.gym && !own.some((gym) => gymOfBlock(gym, 10)?.id === program.gym?.id) ? program.gym : null;
  const has = !!program.run || !!extra;
  const canSwitch = !!mine && has;
  const picked: Side = settings.pick?.date === date ? settings.pick.side : "mine";
  const side: Side = canSwitch ? picked : !mine && has ? "program" : "mine";
  const theirs = side === "program" && stored ? stored.id : null;
  const run = theirs !== null ? program.run : mine ? itemOfBlock(mine, ability) : null;
  const block: Block | null = theirs !== null ? (program.run ? { ...runBlock(program.run), id: programBlockId(theirs, date) } : null) : mine;
  const gyms = theirs !== null && extra ? [...own, { ...gymBlock(extra), id: programGymBlockId(theirs, date) }] : own;
  // 달리기 전 근력(몸풀기)은 러닝 앞에서 준비 운동을 대신해요.
  const pre = gyms.filter((gym) => gymOfBlock(gym, 10)?.group === "pre");
  return { parts, side, canSwitch, run, block, gyms, pre };
}

/** 달력 칸의 프로그램 한 줄. 폰에 담기는 날(on)은 칸 합계도 폰과 같은 값이 되게 그 분과 수를 같이 줘요. */
export function programCell(input: TodayInput): ProgramCell | null {
  const { run, gym } = programToday(input);
  if (!run && !gym) return null;
  const pick = todayPick(input);
  const on = pick.side === "program";
  const added = on && pick.gyms.length > pick.parts.gyms.length;
  return {
    name: [run?.name, gym?.name].filter(Boolean).join(", "), on,
    min: (run?.min ?? 0) + (gym && (!on || added) ? gym.min : 0), runs: run ? 1 : 0, gyms: added ? 1 : 0,
  };
}

const label = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일 ${SUNDAY_FIRST[sundayIndex(date)]}`;
const HEAVY = new Set(["tp", "iv", "ls", "rp", "hl", "bu"]);

/** 빈 폰에 권하는 훈련 하나: 어제나 내일이 힘든 날이면 가벼운 것, 아니면 오늘 시간의 첫 훈련. */
function suggestion({ days, settings, ability, date }: TodayInput): RunItem | null {
  const menu = menuOf(ability, settings.runMin);
  const heavy = [-1, 1].some((by) => { const block = partsOf(days, addDaysIso(date, by)).runs[0]; const item = block ? itemOfBlock(block, ability) : null; return !!item && HEAVY.has(item.tag); });
  return (heavy ? menu.find((item) => item.tag === "rc" || item.tag === "wk") : null) ?? menu[0] ?? null;
}

export function todayView(input: TodayInput, startPath: string): TodayView {
  const { settings, date, marks = NO_MARKS, stored } = input;
  const { parts, side, canSwitch, run, block, gyms: blocks, pre } = todayPick(input);
  const gyms = blocks.map((gym) => { const item = gymOfBlock(gym, settings.gymMin as GymMin, input.setup); return { blockId: gym.id, id: item?.id ?? null, name: item?.name ?? gym.title, min: gym.min, item }; });
  const mainMin = (run?.min ?? 0) + gyms.reduce((sum, gym) => sum + gym.min, 0);
  const empty = !run && !gyms.length;
  const warmMin = pre.length ? 0 : settings.warm;
  const warm = settings.care ? warmMin : 0;
  const cool = settings.care ? settings.cool : 0;
  const done = !empty && (side !== "program" ? doneOn(parts, date, marks)
    : block ? marks.runDates.has(date) || marks.blockIds.has(block.id) || stored?.marks[date]?.state === "done"
    : marks.gymDates.has(date) || blocks.some((gym) => marks.blockIds.has(gym.id)));
  return {
    date, label: label(date), side, canSwitch, run, gyms, done,
    care: { show: !!run, on: settings.care, warm: warmMin, cool: settings.cool, pre: pre.length > 0 },
    mainMin, totalMin: mainMin + (run ? warm + cool : 0), empty,
    startHref: empty ? "" : `${startPath}?run=${todayLineId(date)}`,
    suggest: empty ? suggestion(input) : null,
  };
}

/** 타이머가 읽는 한 줄: 준비 운동(달리기 전 몸풀기를 담았으면 그것) → 러닝 → 근력 → 마무리. 저장하지 않고 시작할 때 만들어요. */
export function todayLine(input: TodayInput): BlockLine | null {
  const { settings, date } = input;
  const { block, gyms, pre } = todayPick(input);
  if (!block && !gyms.length) return null;
  const care = (kind: "warmup" | "cooldown", title: string, min: number): Block[] => (block && settings.care && min > 0 ? [{ id: `${kind}-${date}`, kind, title, min }] : []);
  const blocks = [
    ...(pre.length ? pre : care("warmup", "준비 운동", settings.warm)),
    ...(block ? [block] : []),
    ...gyms.filter((gym) => !pre.includes(gym)),
    ...care("cooldown", "마무리", settings.cool),
  ];
  return { id: todayLineId(date), date, slot: null, blocks, updatedAt: dayNumber(date) * 86_400_000 };
}

/** 이 기기에 담긴 그날 줄(?run=today-<날짜> · 오늘 화면 · 앱). 담긴 것이 없으면 null. */
export function composeToday(date: string): BlockLine | null {
  const settings = readSettings();
  return todayLine({ days: readDays(), stored: readPlan(), settings, ability: abilityOf(settings, readMe()), date, setup: todaySetup(date) });
}
