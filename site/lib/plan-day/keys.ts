// 내 플랜 판(⑱-18): 블록 줄 저장(lib/blocks/store) → 끌어 놓기 목록(lib/drag Lists). 목록 하나 = 그날 블록 줄 하나.
// 목록 id = "날짜~시간대"(am · pm · x=없음). 줄이 없는 날도 빈 목록 하나(놓을 자리), 줄이 하나면 다른 시간대 빈 목록을 하나 더(아침 · 저녁 나누기).
import { dayLines, type Days, type Target } from "../blocks/store";
import type { Block, BlockLine } from "../blocks/types";

export type Slot = BlockLine["slot"];
const SLOT_CODE = { am: "am", pm: "pm", null: "x" } as const;

/** 목록 id. 같은 날 같은 시간대 줄이 둘이면(옛 저장 · 맞추기 사고) 줄 id 를 붙여 나눠요. */
export const listKey = (date: string, slot: Slot, lineId?: string) => `${date}~${SLOT_CODE[slot ?? "null"]}${lineId ? `~${lineId}` : ""}`;

export function parseKey(key: string): { date: string; slot: Slot; lineId?: string } | null {
  const match = /^(\d{4}-\d{2}-\d{2})~(am|pm|x)(?:~(.+))?$/.exec(key);
  if (!match) return null;
  const slot: Slot = match[2] === "x" ? null : (match[2] as "am" | "pm");
  return match[3] ? { date: match[1], slot, lineId: match[3] } : { date: match[1], slot };
}

export type DayList = { key: string; date: string; slot: Slot; line: BlockLine | null; extra: boolean };

/** 그날 목록들(아침 → 시간대 없음 → 저녁). extra = 줄을 하나 더 만들 빈 자리. */
export function dayLists(days: Pick<Days, "lines">, date: string): DayList[] {
  const lines = dayLines(days, date);
  if (!lines.length) return [{ key: listKey(date, null), date, slot: null, line: null, extra: false }];
  const seen = new Set<string>();
  const out: DayList[] = lines.map((line) => {
    let key = listKey(date, line.slot);
    if (seen.has(key)) key = listKey(date, line.slot, line.id);
    seen.add(key);
    return { key, date, slot: line.slot, line, extra: false };
  });
  if (lines.length === 1) {
    const other: Slot = lines[0].slot === "pm" ? "am" : "pm";
    out.push({ key: listKey(date, other), date, slot: other, line: null, extra: true });
  }
  return out;
}

/** 여러 날 → 끌어 놓기 목록 + 목록 정보. */
export function boardLists(days: Pick<Days, "lines">, dates: readonly string[]) {
  const lists: Record<string, Block[]> = {};
  const info = new Map<string, DayList>();
  for (const date of dates) {
    for (const item of dayLists(days, date)) {
      lists[item.key] = item.line ? [...item.line.blocks] : [];
      info.set(item.key, item);
    }
  }
  return { lists, info };
}

/** 목록 id + 자리 → 저장의 놓을 곳. 줄이 이미 있으면 그 줄 id 로. */
export function targetOf(days: Pick<Days, "lines">, key: string, index?: number): Target | null {
  const parsed = parseKey(key);
  if (!parsed) return null;
  const line = parsed.lineId
    ? days.lines.find((item) => item.id === parsed.lineId)
    : dayLines(days, parsed.date).find((item) => item.slot === parsed.slot);
  const at = index === undefined || !Number.isFinite(index) ? undefined : index;
  return line ? { date: parsed.date, slot: line.slot, lineId: line.id, index: at } : { date: parsed.date, slot: parsed.slot, index: at };
}

/** 그날 맨 앞 목록 id(⋯ "다른 날로" · ←→ 순서). */
export const firstKey = (days: Pick<Days, "lines">, date: string) => dayLists(days, date)[0].key;
