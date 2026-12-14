// 오늘 화면 "오늘 훈련" 카드(⑱-3 · ⑱-16 · 판 `Day`)의 순수 계산: 블록 줄 만들기 · 끝냄 표시 · 대회 날.
// 블록 줄 자료는 lib/blocks(기기 저장 robom:days:v1) 한 벌 — 여기는 오늘 카드가 쓰는 작은 도우미만.
import { BLOCK_NAME, type Block, type BlockLine } from "@/lib/blocks/types";
import { finishWorkout, fitTitle, fitToTime } from "@/lib/fit/fit";
import { withSuggestions } from "@/lib/fit/line";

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
  return { id: id("b", now, 0), kind: workout.mode === "walk" ? "walk" : "run", title: fitTitle(workout), min: workout.min, workout };
}

/** 바로 넣기 칩 이름("빠르게 걷기 20분"). */
export const quickTitle = (pick: QuickPick) => quickBlock(pick, 0).title;

/** 바로 넣기 줄: 훈련 하나 + 앞뒤 준비 · 마무리(초보 수준이라 기본으로 들어감, 뺄 수 있음 · ⑱-16). */
export function quickLine(pick: QuickPick, date: string, now: number): BlockLine {
  return withSuggestions({ id: id("l", now, 0), date, slot: null, blocks: [quickBlock(pick, now)], updatedAt: now }, { auto: true });
}

/** 블록 이름표: 제목이 비면 종류 이름. */
export const blockLabel = (block: Pick<Block, "kind" | "title">) => block.title.trim() || BLOCK_NAME[block.kind];

/** 줄에 아직 시작할 블록이 있나(제안 빼고, 끝낸 것 빼고). */
export const hasToDo = (line: Pick<BlockLine, "blocks">, done: readonly string[]) => line.blocks.some((block) => !block.suggested && !done.includes(block.id));
