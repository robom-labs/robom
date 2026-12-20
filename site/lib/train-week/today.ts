// 폰에 담긴 오늘: 내 훈련표 러닝 또는 프로그램 러닝 하나 + 내 근력 여러 개. 준비 운동 · 마무리는 설정(분)이고 타이머 줄을 만들 때만 붙어요.
import { addDaysIso, dayNumber, SUNDAY_FIRST, sundayIndex } from "../dates";
import { readDays, type Days } from "../blocks/store";
import type { Block, BlockLine } from "../blocks/types";
import { readMe } from "../me-values";
import { programBlockId } from "../plan-day/adapter";
import { readPlan, type StoredPlan } from "../plan-store/store";
import { gymOfBlock, type GymMin } from "./gym";
import { runBlock } from "./item";
import { menuOf } from "./menu";
import { programOn, programRun } from "./program";
import { abilityOf, readSettings, type Ability, type Settings } from "./settings";
import type { RunItem, Side, TodayView } from "./types";
import { doneOn, itemOfBlock, NO_MARKS, partsOf, type DoneMarks } from "./week";

export const TODAY_LINE = "today-";
export const todayLineId = (date: string) => `${TODAY_LINE}${date}`;

export type TodayInput = { days: Pick<Days, "lines">; stored: StoredPlan | null; settings: Settings; ability: Ability; date: string; marks?: DoneMarks };

/** 그날 프로그램 러닝(등록 안 함 · 쉬는 날 · 오늘 뺐으면 null). */
export function programToday({ stored, settings, date }: Pick<TodayInput, "stored" | "settings" | "date">): RunItem | null {
  if (!stored || settings.skip === date || !programOn(stored, date)) return null;
  return programRun(stored, date);
}

/** 폰에 든 러닝이 어디 것인지: 둘 다 있으면 오늘 고른 쪽(처음은 내 훈련표). */
export function todayPick(input: TodayInput) {
  const { days, stored, settings, ability, date } = input;
  const parts = partsOf(days, date);
  const mine = parts.runs[0] ?? null;
  const program = programToday(input);
  const canSwitch = !!mine && !!program;
  const picked: Side = settings.pick?.date === date ? settings.pick.side : "mine";
  const side: Side = canSwitch ? picked : !mine && program ? "program" : "mine";
  const run = side === "program" ? program : mine ? itemOfBlock(mine, ability) : null;
  const block: Block | null = side === "program" ? (program && stored ? { ...runBlock(program), id: programBlockId(stored.id, date) } : null) : mine;
  return { parts, side, canSwitch, run, block };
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
  const { parts, side, canSwitch, run, block } = todayPick(input);
  const gyms = parts.gyms.map((gym) => { const item = gymOfBlock(gym, settings.gymMin as GymMin); return { blockId: gym.id, id: item?.id ?? null, name: item?.name ?? gym.title, min: gym.min, item }; });
  const mainMin = (run?.min ?? 0) + gyms.reduce((sum, gym) => sum + gym.min, 0);
  const empty = !run && !gyms.length;
  const warm = settings.care ? settings.warm : 0;
  const cool = settings.care ? settings.cool : 0;
  const done = !empty && (side === "program" ? marks.runDates.has(date) || (!!block && marks.blockIds.has(block.id)) || stored?.marks[date]?.state === "done" : doneOn(parts, date, marks));
  return {
    date, label: label(date), side, canSwitch, run, gyms, done,
    care: { show: !!run, on: settings.care, warm: settings.warm, cool: settings.cool },
    mainMin, totalMin: mainMin + (run ? warm + cool : 0), empty,
    startHref: empty ? "" : `${startPath}?run=${todayLineId(date)}`,
    suggest: empty ? suggestion(input) : null,
  };
}

/** 타이머가 읽는 한 줄: 준비 운동 → 달리기 전 근력 → 러닝 → 근력 → 마무리. 저장하지 않고 시작할 때 만들어요. */
export function todayLine(input: TodayInput): BlockLine | null {
  const { settings, date } = input;
  const { parts, block } = todayPick(input);
  if (!block && !parts.gyms.length) return null;
  const pre = parts.gyms.filter((gym) => gymOfBlock(gym, settings.gymMin as GymMin)?.group === "pre");
  const care = (kind: "warmup" | "cooldown", title: string, min: number): Block[] => (block && settings.care && min > 0 ? [{ id: `${kind}-${date}`, kind, title, min }] : []);
  const blocks = [
    ...care("warmup", "준비 운동", settings.warm),
    ...pre,
    ...(block ? [block] : []),
    ...parts.gyms.filter((gym) => !pre.includes(gym)),
    ...care("cooldown", "마무리", settings.cool),
  ];
  return { id: todayLineId(date), date, slot: null, blocks, updatedAt: dayNumber(date) * 86_400_000 };
}

/** 이 기기에 담긴 그날 줄(?run=today-<날짜> · 오늘 화면 · 앱). 담긴 것이 없으면 null. */
export function composeToday(date: string): BlockLine | null {
  const settings = readSettings();
  return todayLine({ days: readDays(), stored: readPlan(), settings, ability: abilityOf(settings, readMe()), date });
}
