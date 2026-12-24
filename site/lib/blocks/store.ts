// 날짜별 블록 줄 기기 저장(⑱-16 · ⑱-18): 손님도 회원도 먼저 이 기기에 둬요. 계정 맞추기는 mergeLines 로 같은 모양을 합쳐요.
// 고치는 함수는 모두 순수 함수(새 값을 돌려줌). 저장 · 알림은 writeDays · subscribeDays 만 해요.
import { addDaysIso, dayNumber, weekSunday } from "../dates";
import { dedupe, foldInto, mergeLine, outdatedProgram, programAt, revive, stampLines, twin, without } from "./stamp";
import { BLOCK_KINDS, type Block, type BlockLine } from "./types";

export const DAYS_STORAGE_KEY = "robom:days:v1";
export const DAYS_EVENT = "robom:days";
/** 하루에 블록 줄은 2개까지(아침 · 저녁). */
export const LINES_PER_DAY = 2;
/** 지운 줄 표시는 이만큼만 기억(맞추기에서 되살아나지 않게). */
export const GONE_KEEP = 300;

/** "내 하루 저장"으로 남긴 줄(서랍 "내 루틴"). */
export type SavedDay = { id: string; name: string; blocks: Block[]; savedAt: number };

export type Days = {
  v: 1;
  lines: BlockLine[];
  /** 지운 줄 id · 지운 때(ms) — 두 기기 맞추기에서 지운 줄이 되살아나지 않게. */
  gone: { id: string; at: number }[];
  mine: SavedDay[];
  /** 바로 전 상태 하나(되돌리기). 5초 창은 화면이 셈. */
  undo: { lines: BlockLine[]; gone: Days["gone"]; at: number; what: EditKind } | null;
};

export type EditKind = "insert" | "remove" | "reorder" | "move" | "copy" | "copy-week" | "use-saved" | "accept" | "sync";
export type EditFail = "no-block" | "no-line" | "day-full" | "slot-taken" | "program-week" | "empty-week" | "no-saved" | "same";
export type Edit = { ok: true; days: Days } | { ok: false; reason: EditFail };

/** 놓을 곳: 날짜(+ 시간대) 또는 줄 id, 줄 안 자리(없으면 끝). */
export type Target = { date: string; slot?: "am" | "pm" | null; lineId?: string; index?: number };

export const emptyDays = (): Days => ({ v: 1, lines: [], gone: [], mine: [], undo: null });

const newId = (head: string) => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${head}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`);
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const SLOT_ORDER = { am: 0, null: 1, pm: 2 } as const;
const slotRank = (slot: BlockLine["slot"]) => SLOT_ORDER[slot ?? "null"];

// ── 보기 ──

/** 그날 줄(아침 → 시간대 없음 → 저녁). */
export const dayLines = (days: Pick<Days, "lines">, date: string) => days.lines.filter((line) => line.date === date).sort((a, b) => slotRank(a.slot) - slotRank(b.slot) || a.updatedAt - b.updatedAt);

/** 그 날이 든 주(일 ~ 토) 7날. */
export const weekDates = (date: string) => {
  const sunday = weekSunday(date);
  return Array.from({ length: 7 }, (_, index) => addDaysIso(sunday, index));
};

const blockMin = (blocks: readonly Block[]) => blocks.filter((block) => !block.suggested).reduce((sum, block) => sum + block.min, 0);

/** 주 보기: 7칸(날짜 · 줄 · 하루 분) + 주 합계 분. */
export function weekView(days: Pick<Days, "lines">, date: string) {
  const cells = weekDates(date).map((day) => {
    const lines = dayLines(days, day);
    return { date: day, lines, min: lines.reduce((sum, line) => sum + blockMin(line.blocks), 0) };
  });
  return { sunday: cells[0].date, days: cells, min: cells.reduce((sum, cell) => sum + cell.min, 0) };
}

/** 블록 하나 찾기: 줄 · 자리. */
export function findBlock(days: Pick<Days, "lines">, blockId: string) {
  for (const line of days.lines) {
    const index = line.blocks.findIndex((block) => block.id === blockId);
    if (index >= 0) return { line, index, block: line.blocks[index] };
  }
  return null;
}

// ── 고치기(순수) ──

const fail = (reason: EditFail): Edit => ({ ok: false, reason });
const blockIds = (lines: readonly BlockLine[]) => new Set(lines.flatMap((line) => line.blocks.map((block) => block.id)));
const freshBlock = (block: Block, taken: Set<string>): Block => {
  const copy: Block = { ...block, ...(block.moves ? { moves: block.moves.map((move) => ({ ...move })) } : {}), ...(block.workout ? { workout: { ...block.workout, steps: block.workout.steps.map((step) => ({ ...step, ...(step.rest ? { rest: { ...step.rest } } : {}) })) } } : {}) };
  if (!copy.id || taken.has(copy.id)) copy.id = newId("b");
  taken.add(copy.id);
  return copy;
};
/** 복사본: 새 id · 프로그램 딱지 없음(프로그램을 두 벌로 만들지 않게) · 제안 아님. */
const cloneBlock = (block: Block, taken: Set<string>): Block => {
  const copy = freshBlock({ ...block, id: "" }, taken);
  delete copy.program;
  delete copy.suggested;
  return copy;
};

/** 줄들을 바꾼 새 Days(되돌리기에 바로 전 줄을 남김). 빈 줄은 지우고 지운 표시를 남겨요. */
function commit(days: Days, lines: BlockLine[], what: EditKind, now: number): Days {
  const kept = stampLines(days.lines, lines, now).filter((line) => line.blocks.length > 0);
  const dropped = lines.filter((line) => line.blocks.length === 0).map((line) => ({ id: line.id, at: now }));
  const removed = days.lines.filter((line) => !lines.some((item) => item.id === line.id)).map((line) => ({ id: line.id, at: now }));
  const gone = [...days.gone, ...dropped, ...removed].slice(-GONE_KEEP);
  return { ...days, lines: kept, gone, undo: { lines: days.lines, gone: days.gone, at: now, what } };
}

/** 놓을 줄 고르기(없으면 만듦). 하루 2줄을 넘기면 null. */
function targetLine(lines: BlockLine[], target: Target, now: number): { lines: BlockLine[]; lineId: string } | { fail: EditFail } {
  if (target.lineId) {
    const line = lines.find((item) => item.id === target.lineId);
    return line ? { lines, lineId: line.id } : { fail: "no-line" };
  }
  const day = dayLines({ lines }, target.date);
  const wanted = target.slot;
  const same = wanted === undefined ? day[0] : day.find((line) => line.slot === wanted);
  if (same) return { lines, lineId: same.id };
  if (day.length >= LINES_PER_DAY) return { fail: "day-full" };
  let slot: BlockLine["slot"] = wanted ?? null;
  let next = lines;
  if (day.length === 1) {
    // 두 번째 줄: 아침 · 저녁으로 나눠요.
    const other = day[0];
    if (slot === null) slot = other.slot === "am" ? "pm" : other.slot === "pm" ? "am" : "pm";
    if (other.slot === null || other.slot === slot) next = lines.map((line) => (line.id === other.id ? { ...line, slot: slot === "am" ? "pm" : "am", updatedAt: now } : line));
  }
  const line: BlockLine = { id: newId("l"), date: target.date, slot, blocks: [], updatedAt: now };
  return { lines: [...next, line], lineId: line.id };
}

const putAt = <T,>(list: readonly T[], index: number | undefined, items: readonly T[]) => {
  const at = index === undefined ? list.length : Math.max(0, Math.min(list.length, Math.floor(index)));
  return [...list.slice(0, at), ...items, ...list.slice(at)];
};

/** 블록 넣기(서랍 → 날짜 칸 · 폰 미리보기 · ＋). id 가 없거나 겹치면 새 id. */
export function insertBlock(days: Days, block: Omit<Block, "id"> & { id?: string }, target: Target, now: number): Edit {
  return insertBlocks(days, [block as Block], target, now, "insert");
}

function insertBlocks(days: Days, blocks: readonly Block[], target: Target, now: number, what: EditKind, fresh = freshBlock): Edit {
  if (!isDate(target.date) && !target.lineId) return fail("no-line");
  const picked = targetLine(days.lines, target, now);
  if ("fail" in picked) return fail(picked.fail);
  const taken = blockIds(picked.lines);
  const added = blocks.map((block) => fresh(block, taken));
  const lines = picked.lines.map((line) => (line.id === picked.lineId ? { ...line, blocks: putAt(line.blocks, target.index, added), updatedAt: now } : line));
  return { ok: true, days: commit(days, lines, what, now) };
}

/** 블록 빼기(폰 밀기 · PC ×). 줄이 비면 줄도 지워요. */
export function removeBlock(days: Days, blockId: string, now: number): Edit {
  const found = findBlock(days, blockId);
  if (!found) return fail("no-block");
  const lines = days.lines.map((line) => (line.id === found.line.id ? { ...line, blocks: line.blocks.filter((block) => block.id !== blockId), updatedAt: now } : line));
  return { ok: true, days: commit(days, lines, "remove", now) };
}

/** 줄 안 순서 바꾸기(from → to 자리). */
export function reorderBlock(days: Days, lineId: string, from: number, to: number, now: number): Edit {
  const line = days.lines.find((item) => item.id === lineId);
  if (!line || from < 0 || from >= line.blocks.length) return fail("no-block");
  const at = Math.max(0, Math.min(line.blocks.length - 1, Math.floor(to)));
  if (at === from) return fail("same");
  const blocks = [...line.blocks];
  const [moved] = blocks.splice(from, 1);
  blocks.splice(at, 0, moved);
  return { ok: true, days: commit(days, days.lines.map((item) => (item.id === lineId ? { ...item, blocks, updatedAt: now } : item)), "reorder", now) };
}

/** 옮기기: 줄 안 · 다른 줄 · 다른 날. 프로그램 블록은 같은 주 안에서만(⑱-18). index 는 놓을 줄에서 뺀 뒤의 자리. */
export function moveBlock(days: Days, blockId: string, target: Target, now: number): Edit {
  const found = findBlock(days, blockId);
  if (!found) return fail("no-block");
  const toDate = target.lineId ? days.lines.find((line) => line.id === target.lineId)?.date : target.date;
  if (!toDate) return fail("no-line");
  if (found.block.program && weekSunday(toDate) !== weekSunday(found.line.date)) return fail("program-week");
  const without = days.lines.map((line) => (line.id === found.line.id ? { ...line, blocks: line.blocks.filter((block) => block.id !== blockId), updatedAt: now } : line));
  // 옮겨 가는 줄 고르기에서는 방금 빈 줄도 자리로 쳐요(같은 줄 안 옮기기).
  const picked = targetLine(without, { ...target, date: toDate }, now);
  if ("fail" in picked) return fail(picked.fail);
  const lines = picked.lines.map((line) => (line.id === picked.lineId ? { ...line, blocks: putAt(line.blocks, target.index, [found.block]), updatedAt: now } : line));
  return { ok: true, days: commit(days, lines, "move", now) };
}

/** 복사(Alt 끌기 · ⋯ 복사): 새 id, 프로그램 딱지는 떼요. */
export function copyBlock(days: Days, blockId: string, target: Target, now: number): Edit {
  const found = findBlock(days, blockId);
  if (!found) return fail("no-block");
  return insertBlocks(days, [found.block], target, now, "copy", cloneBlock);
}

/** 흐린 제안 블록을 넣기(한 번 누름). */
export function acceptSuggested(days: Days, blockId: string, now: number): Edit {
  const found = findBlock(days, blockId);
  if (!found || !found.block.suggested) return fail("no-block");
  const lines = days.lines.map((line) => (line.id === found.line.id ? { ...line, blocks: line.blocks.map((block) => (block.id === blockId ? { ...block, suggested: false } : block)), updatedAt: now } : line));
  return { ok: true, days: commit(days, lines, "accept", now) };
}

/**
 * "지난주처럼": from 이 든 주를 to 가 든 주에 통째로 복사. 받는 주의 내 블록은 바뀌고,
 * 프로그램 블록은 받는 주 것을 그대로 두고 보내는 주 것은 옮기지 않아요(프로그램이 안 깨지게).
 */
export function copyWeek(days: Days, from: string, to: string, now: number): Edit {
  const fromDates = weekDates(from);
  const toDates = weekDates(to);
  if (fromDates[0] === toDates[0]) return fail("same");
  const own = (line: BlockLine) => line.blocks.filter((block) => !block.program && !block.suggested);
  if (!fromDates.some((date) => dayLines(days, date).some((line) => own(line).length > 0))) return fail("empty-week");
  const taken = blockIds(days.lines);
  let lines = days.lines.filter((line) => !toDates.includes(line.date));
  toDates.forEach((date, index) => {
    const made: BlockLine[] = dayLines(days, fromDates[index])
      .map((line) => ({ id: newId("l"), date, slot: line.slot, blocks: own(line).map((block) => cloneBlock(block, taken)), updatedAt: now }))
      .filter((line) => line.blocks.length > 0);
    for (const old of dayLines(days, date)) {
      const program = old.blocks.map((block, at) => ({ block, at })).filter((item) => item.block.program);
      if (program.length === 0) continue;
      const home = made.find((line) => line.slot === old.slot) ?? (made.length < LINES_PER_DAY ? null : made[made.length - 1]);
      if (home) for (const item of program) home.blocks.splice(Math.min(item.at, home.blocks.length), 0, item.block);
      else made.push({ ...old, blocks: program.map((item) => item.block), updatedAt: now });
    }
    lines = [...lines, ...made];
  });
  return { ok: true, days: commit(days, lines, "copy-week", now) };
}

/** "내 하루 저장": 줄을 이름 붙여 서랍 "내 루틴"에 남겨요. */
export function saveDay(days: Days, lineId: string, name: string, now: number): { ok: true; days: Days; saved: SavedDay } | { ok: false; reason: EditFail } {
  const line = days.lines.find((item) => item.id === lineId);
  const blocks = line?.blocks.filter((block) => !block.suggested) ?? [];
  if (!line || blocks.length === 0) return { ok: false, reason: "no-line" };
  const taken = new Set<string>();
  const clean = Array.from(name.trim()).slice(0, 40).join("") || "내 하루";
  const saved: SavedDay = { id: newId("d"), name: clean, blocks: blocks.map((block) => cloneBlock(block, taken)), savedAt: now };
  return { ok: true, days: { ...days, mine: [saved, ...days.mine] }, saved };
}

export const removeSaved = (days: Days, savedId: string): Days => ({ ...days, mine: days.mine.filter((item) => item.id !== savedId) });

/** 내 루틴을 날에 한 번에 넣기(새 id). */
export function useSaved(days: Days, savedId: string, target: Target, now: number): Edit {
  const saved = days.mine.find((item) => item.id === savedId);
  if (!saved) return fail("no-saved");
  return insertBlocks(days, saved.blocks, target, now, "use-saved", cloneBlock);
}

/** 되돌리기: 바로 전 줄로(한 번). 없으면 null. now 를 주면 되돌린 것도 "지금 고친 것"이라 다른 기기에도 이어져요. */
export function undoDays(days: Days, now?: number): Days | null {
  if (!days.undo) return null;
  if (now !== undefined) {
    const back = days.undo.lines.map((line) => { const have = days.lines.find((item) => item.id === line.id); return have && have.updatedAt === line.updatedAt ? have : { ...line, updatedAt: now }; });
    return { ...commit(days, back, "sync", now), undo: null };
  }
  return { ...days, lines: days.undo.lines, gone: days.undo.gone, undo: null };
}

// ── 두 기기 맞추기 ──

export type Mergeable = { lines: readonly BlockLine[]; gone?: readonly { id: string; at: number }[] };

/** unsent: 아직 서버에 안 보낸 이 기기의 줄(이 줄의 완료 기록은 다른 기기가 그날을 비웠어도 남아요). */
export type MergeOptions = { unsent?: (line: BlockLine) => boolean };

/**
 * 두 기기 줄 합치기: 같은 줄은 훈련(블록)마다 나중에 고친 것이 남아요(stamp.ts). 지운 줄 표시(gone)가 더 나중이면 지워져요.
 * lost = 내용이 밀린 쪽(되돌리기 후보). 하루 2줄을 넘으면 남는 줄에 옮겨 담고, 못 담는 옛 줄은 lost 로 가요.
 */
export function mergeLines(local: Mergeable, remote: Mergeable, options: MergeOptions = {}) {
  const goneAt = new Map<string, number>();
  for (const item of [...(local.gone ?? []), ...(remote.gone ?? [])]) goneAt.set(item.id, Math.max(goneAt.get(item.id) ?? 0, item.at));
  const byId = new Map<string, BlockLine>();
  const unsent = new Set(options.unsent ? local.lines.filter(options.unsent).map((line) => line.id) : []);
  const lost: BlockLine[] = [];
  for (const line of [...local.lines, ...remote.lines]) {
    const have = byId.get(line.id);
    if (!have) { byId.set(line.id, line); continue; }
    const merged = mergeLine(have, line);
    lost.push(...merged.lost);
    byId.set(line.id, merged.line);
  }
  let lines: BlockLine[] = [];
  for (const line of byId.values()) {
    const at = goneAt.get(line.id);
    if (at === undefined) { lines.push(line); continue; }
    const alive = revive(line, at, unsent.has(line.id));
    if (!alive) continue;
    goneAt.delete(line.id); // 지운 뒤에 다시 고친 줄은 살아요.
    lines.push(alive);
  }
  // 다른 기기에서 새 프로그램을 저장했으면, 그보다 먼저 만든 앞날의 프로그램 훈련은 빠져요(직접 담은 것 · 완료한 것은 그대로).
  const [mineAt, otherAt] = [programAt(local.lines), programAt(remote.lines)];
  const ts = Math.max(mineAt, otherAt);
  if (mineAt !== otherAt) {
    const newer = new Set((otherAt > mineAt ? remote : local).lines.flatMap((line) => line.blocks.map((block) => block.id)));
    // 받은 쪽이 새 프로그램이면 아직 안 보낸 내 줄에서만 빼요(보낸 줄은 저쪽이 이미 보고 지웠어요).
    lines = lines.map((line) => (otherAt > mineAt && options.unsent && !unsent.has(line.id) ? line : without(line, (block) => !newer.has(block.id) && outdatedProgram(block, line, ts), ts)));
  }
  lines = dedupe(lines);
  // 두 기기가 같은 날 줄을 따로 만들었으면 한 줄로(id 가 앞선 줄에 모음).
  for (const over of [...lines].sort((a, b) => (a.id < b.id ? 1 : -1))) {
    const home = lines.filter((line) => line.id < over.id && twin(line, over)).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
    const folded = home && foldInto(home, over);
    if (!folded) continue;
    lines = lines.filter((line) => line !== over).map((line) => (line === home ? folded : line));
    goneAt.set(over.id, over.updatedAt + 1);
  }
  for (const line of lines) if (!line.blocks.length) goneAt.set(line.id, line.updatedAt);
  lines = lines.filter((line) => line.blocks.length);
  // 하루 2줄 · 시간대 겹침 정리.
  const dates = [...new Set(lines.map((line) => line.date))];
  for (const date of dates) {
    const day = lines.filter((line) => line.date === date).sort((a, b) => b.updatedAt - a.updatedAt);
    if (day.length <= 1) continue;
    const keep = day.slice(0, LINES_PER_DAY);
    for (const over of day.slice(LINES_PER_DAY)) {
      const last = keep.length - 1;
      const folded = foldInto(keep[last], over);
      if (!folded) { lost.push(over); continue; }
      keep[last] = folded;
      goneAt.set(over.id, over.updatedAt + 1);
    }
    const [newer, older] = keep;
    let fixed = keep;
    if (newer.slot === older.slot || newer.slot === null || older.slot === null) {
      // 나중에 고친 줄이 제 시간대를 지키고, 다른 줄이 남은 쪽으로 가요.
      const newerSlot: "am" | "pm" = newer.slot ?? (older.slot === "am" ? "pm" : older.slot === "pm" ? "am" : "pm");
      fixed = [{ ...older, slot: newerSlot === "am" ? "pm" : "am" }, { ...newer, slot: newerSlot }];
    }
    lines = [...lines.filter((line) => line.date !== date), ...fixed];
  }
  const gone = [...goneAt.entries()].map(([id, at]) => ({ id, at })).sort((a, b) => a.at - b.at).slice(-GONE_KEEP);
  return { lines: lines.sort((a, b) => (a.date === b.date ? slotRank(a.slot) - slotRank(b.slot) : a.date < b.date ? -1 : 1)), gone, lost };
}

/** 기기 Days 에 서버 줄을 합쳐요. 이 기기 것이 졌으면 되돌리기로 이 기기 모습을 남겨요. 내 루틴은 id 로 합침. */
export function mergeDays(local: Days, remote: Mergeable & { mine?: readonly SavedDay[] }, now: number, options: MergeOptions = {}): { days: Days; lost: BlockLine[] } {
  const merged = mergeLines(local, remote, options);
  const mine = [...local.mine];
  for (const item of remote.mine ?? []) if (!mine.some((have) => have.id === item.id)) mine.push(item);
  mine.sort((a, b) => b.savedAt - a.savedAt);
  const localLost = merged.lost.some((line) => local.lines.includes(line)) || local.lines.some((line) => !merged.lines.some((item) => item.id === line.id));
  return { days: { v: 1, lines: merged.lines, gone: merged.gone, mine, undo: localLost ? { lines: local.lines, gone: local.gone, at: now, what: "sync" } : local.undo }, lost: merged.lost };
}

// ── 기기 저장 ──

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

const isBlock = (value: unknown): value is Block => {
  if (!value || typeof value !== "object") return false;
  const block = value as Record<string, unknown>;
  return typeof block.id === "string" && BLOCK_KINDS.includes(block.kind as Block["kind"]) && typeof block.title === "string" && typeof block.min === "number" && Number.isFinite(block.min) && block.min >= 0;
};
const isLine = (value: unknown): value is BlockLine => {
  if (!value || typeof value !== "object") return false;
  const line = value as Record<string, unknown>;
  return typeof line.id === "string" && isDate(line.date) && (line.slot === "am" || line.slot === "pm" || line.slot === null) && Array.isArray(line.blocks) && typeof line.updatedAt === "number";
};
/** 예전 이름으로 저장된 훈련을 시안 2판 용어로 읽음(지속주 → 템포런, LSD → 롱런, 회복런 → 회복주). 저장값은 다음에 쓸 때 바뀜. */
export const newTerm = (title: string) => title.replace(/지속주/g, "템포런").replace(/LSD/g, "롱런").replace(/회복런/g, "회복주");
const cleanLine = (line: BlockLine): BlockLine => ({ ...line, blocks: line.blocks.filter(isBlock).map((block) => ({ ...block, title: newTerm(block.title) })) });

/** 저장된 글자 → Days. 틀린 줄 · 블록은 버리고, 모양이 아예 틀리면 빈 것. */
export function parseDays(raw: string | null): Days {
  if (!raw) return emptyDays();
  try {
    const data = JSON.parse(raw) as Partial<Days> | null;
    if (!data || data.v !== 1) return emptyDays();
    const lines = (Array.isArray(data.lines) ? data.lines : []).filter(isLine).map(cleanLine).filter((line) => line.blocks.length > 0);
    const gone = (Array.isArray(data.gone) ? data.gone : []).filter((item) => item && typeof item.id === "string" && typeof item.at === "number");
    const mine = (Array.isArray(data.mine) ? data.mine : []).filter((item) => item && typeof item.id === "string" && typeof item.name === "string" && Array.isArray(item.blocks)).map((item) => ({ ...item, blocks: item.blocks.filter(isBlock), savedAt: Number(item.savedAt) || 0 }));
    const undo = data.undo && Array.isArray(data.undo.lines) ? { ...data.undo, lines: data.undo.lines.filter(isLine).map(cleanLine), gone: Array.isArray(data.undo.gone) ? data.undo.gone : [] } : null;
    return { v: 1, lines, gone, mine, undo };
  } catch {
    return emptyDays();
  }
}

export const readDays = (store: Store | null = browserStore()) => parseDays(store?.getItem(DAYS_STORAGE_KEY) ?? null);

/** 저장. 안 되면 false(화면은 됐다고 하지 않아요). */
export function writeDays(days: Days, store: Store | null = browserStore()) {
  if (!store) return false;
  try {
    store.setItem(DAYS_STORAGE_KEY, JSON.stringify(days));
    if (typeof window !== "undefined") window.dispatchEvent(new Event(DAYS_EVENT));
    return true;
  } catch {
    return false;
  }
}

/** 기기 블록 줄이 바뀔 때 부르기(다른 탭 포함). 돌려주는 값 = 그만 듣기. */
export function subscribeDays(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DAYS_STORAGE_KEY) callback();
  };
  window.addEventListener(DAYS_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(DAYS_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

/** 두 날 사이 날 수(주 보기 넘기기). */
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
