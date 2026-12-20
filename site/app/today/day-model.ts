// 오늘 화면 "오늘 훈련" 카드(⑱-3 · ⑱-16 · 판 `Day`)의 순수 계산: 블록 줄 만들기 · 끝냄 표시 · 대회 날.
// 블록 줄 자료는 lib/blocks(기기 저장 robom:days:v1) 한 벌 — 여기는 오늘 카드가 쓰는 작은 도우미만.
import { BLOCK_NAME, type Block, type BlockLine } from "@/lib/blocks/types";
import { finishWorkout, fitTitle, fitToTime } from "@/lib/fit/fit";
import { fitLine, withSuggestions } from "@/lib/fit/line";
import { TAGS } from "@/lib/train-week/item";

// ── 블록 끝냄 표시(기기에만 · 오늘 것만) ──
export const DONE_STORAGE_KEY = "robom:today-done:v1";
export const DONE_EVENT = "robom:today-done";
/** 오늘 끝낸 블록 id 와 [오늘은 쉬기]. 날이 바뀌면 빈 것(못 한 날 표시 없음, ⑱-2). */
export type DayDone = { date: string; ids: string[]; rest: boolean };

export const emptyDone = (date: string): DayDone => ({ date, ids: [], rest: false });

export function parseDone(raw: string | null, today: string): DayDone {
  if (!raw) return emptyDone(today);
  try {
    const data = JSON.parse(raw) as Partial<DayDone> | null;
    if (!data || data.date !== today) return emptyDone(today);
    const ids = Array.isArray(data.ids) ? data.ids.filter((id): id is string => typeof id === "string").slice(0, 60) : [];
    return { date: today, ids, rest: data.rest === true };
  } catch {
    return emptyDone(today);
  }
}

/** 저장 + 같은 탭 알림. 브라우저 저장이 안 되면 false. */
export function writeDone(done: DayDone, store?: Pick<Storage, "setItem">) {
  try {
    (store ?? window.localStorage).setItem(DONE_STORAGE_KEY, JSON.stringify(done));
    if (typeof window !== "undefined") window.dispatchEvent(new Event(DONE_EVENT));
    return true;
  } catch {
    return false;
  }
}

/** [했어요] 누름: 있으면 빼고 없으면 넣음. */
export const toggleDone = (done: DayDone, id: string): DayDone => ({ ...done, ids: done.ids.includes(id) ? done.ids.filter((item) => item !== id) : [...done.ids, id] });
export const toggleRest = (done: DayDone): DayDone => ({ ...done, rest: !done.rest });

// ── 대회 날(⑱-2 "대회가 플랜에 있으면") ──
/** 종목 이름 → km. 모르면 null(지어내지 않음). */
export function raceKm(label: string | null | undefined): number | null {
  if (!label) return null;
  const text = label.replace(/\s/g, "");
  if (/풀|마라톤$|42(\.195)?k/i.test(text) && !/하프/.test(text)) return 42.195;
  if (/하프|21(\.1|\.0975)?k/i.test(text)) return 21.0975;
  const match = text.match(/(\d+(?:\.\d+)?)(?:k|km|㎞)/i);
  if (!match) return null;
  const km = Number(match[1]);
  return km > 0 && km <= 200 ? km : null;
}

const id = (head: string, now: number, n: number) => `${head}-${now.toString(36)}-${n}`;

/**
 * 대회 날 줄: 대회 블록 하나(거리를 채우면 끝 · 숫자 대신 편하게) + 앞뒤 준비 · 마무리는 흐리게 제안만(저절로 넣지 않음).
 * 걸리는 분은 어림.
 */
export function raceLine(o: { date: string; now: number; km: number; label: string }): BlockLine {
  const workout = { ...finishWorkout({ km: o.km }), kind: "race" as const };
  const block: Block = { id: id("race", o.now, 0), kind: "run", title: `대회 · ${o.label}`, min: workout.min, workout };
  return withSuggestions({ id: id("l-race", o.now, 0), date: o.date, slot: null, blocks: [block], updatedAt: o.now }, { auto: false });
}

// ── 비어 있는 날 바로 넣기(초보 먼저, ⑱-9 "오늘 할 일은 하나, 누르면 바로 시작") ──
export type QuickPick = "walk" | "walkrun" | "easy";
export const QUICK_PICKS: readonly QuickPick[] = ["walk", "walkrun", "easy"];

function quickBlock(pick: QuickPick, now: number): Block {
  const workout = pick === "walk"
    ? fitToTime({ mode: "walk", kind: "brisk", min: 20 })
    : pick === "walkrun" ? fitToTime({ mode: "run", kind: "walkrun", min: 20, level: 1 })
    : fitToTime({ mode: "run", kind: "easy", min: 30, level: 3 });
  // 이름은 훈련 화면과 같은 말로(걷기·달리기).
  const title = pick === "walkrun" ? `${TAGS.wr.name} ${workout.min}분` : fitTitle(workout);
  return { id: id("b", now, 0), kind: workout.mode === "walk" ? "walk" : "run", title, min: workout.min, workout };
}

/** 바로 넣기 칩 이름("빠르게 걷기 20분" · "걷기·달리기 20분"). */
export const quickTitle = (pick: QuickPick) => quickBlock(pick, 0).title;

/** 바로 넣기 줄: 훈련 하나 + 앞뒤 준비 · 마무리(초보 수준이라 기본으로 들어감, 뺄 수 있음 · ⑱-16). */
export function quickLine(pick: QuickPick, date: string, now: number): BlockLine {
  return withSuggestions({ id: id("l", now, 0), date, slot: null, blocks: [quickBlock(pick, now)], updatedAt: now }, { auto: true });
}

/**
 * "오늘 N분": 오늘 할 것(준비 운동 · 마무리까지 더한 분)이 target 이 되게 저장된 러닝 · 근력만 맞춘 새 줄들.
 * 준비 운동 · 마무리는 설정이라 그대로 둬요. 프로그램 것처럼 훈련표에 없는 블록이 있거나 바뀔 것이 없으면 null(버튼 없음).
 */
export function fitStored(days: { lines: BlockLine[] }, today: BlockLine, target: number): BlockLine[] | null {
  const main = today.blocks.filter((block) => block.kind !== "warmup" && block.kind !== "cooldown");
  const care = today.blocks.reduce((sum, block) => sum + (main.includes(block) ? 0 : block.min), 0);
  const saved = new Map(days.lines.filter((line) => line.date === today.date).flatMap((line) => line.blocks).map((block) => [block.id, block]));
  const own = main.map((block) => saved.get(block.id)).filter((block): block is Block => !!block);
  if (!own.length || own.length !== main.length || target <= care) return null;
  const next = new Map(fitLine({ ...today, blocks: own }, target - care).blocks.map((block) => [block.id, block]));
  if (own.every((block) => next.get(block.id)?.min === block.min)) return null;
  return days.lines.map((line) => (line.date === today.date ? { ...line, blocks: line.blocks.map((block) => next.get(block.id) ?? block) } : line));
}

/** 블록 이름표: 제목이 비면 종류 이름. */
export const blockLabel = (block: Pick<Block, "kind" | "title">) => block.title.trim() || BLOCK_NAME[block.kind];

/** 줄에 아직 시작할 블록이 있나(제안 빼고, 끝낸 것 빼고). */
export const hasToDo = (line: Pick<BlockLine, "blocks">, done: readonly string[]) => line.blocks.some((block) => !block.suggested && !done.includes(block.id));
