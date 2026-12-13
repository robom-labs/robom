// 훈련 화면 옆 내 폰 미리보기(⑱-4)의 순수 계산: 넣기 · 빼기 · 순서 → 폰 그림 목록.
// 자료는 플랜 화면과 같은 한 곳(lib/blocks/store 의 하루 줄)이에요. 새 저장 칸은 없어요.
import type { Change } from "@/lib/drag";
import { dayLines, findBlock, removeBlock, type Days, type Edit } from "@/lib/blocks/store";
import type { Block } from "@/lib/blocks/types";
import { applyDrag } from "@/lib/plan-day";

export type PhoneItem = { id: string; no: number; title: string; min: number; kind: Block["kind"] };

/** 폰 그림에 보이는 그날 훈련(흐린 제안은 빼고) — ① ② ③ 순서 그대로. */
export function phoneItems(days: Pick<Days, "lines">, date: string): PhoneItem[] {
  return dayLines(days, date)
    .flatMap((line) => line.blocks.filter((block) => !block.suggested))
    .map((block, at) => ({ id: block.id, no: at + 1, title: block.title, min: block.min, kind: block.kind }));
}

/** 그날 합친 분(흐린 제안은 빼고). */
export const phoneMinutes = (days: Pick<Days, "lines">, date: string) => phoneItems(days, date).reduce((sum, item) => sum + item.min, 0);

/** 넣기 전 · 뒤를 견줘 새로 들어간 주 블록(제안이 아닌 것) id. 없으면 null. */
export function newMainId(before: Pick<Days, "lines">, after: Pick<Days, "lines">): string | null {
  const old = new Set(before.lines.flatMap((line) => line.blocks.map((block) => block.id)));
  for (const line of after.lines) for (const block of line.blocks) if (!old.has(block.id) && !block.suggested) return block.id;
  return null;
}

/** 넣은 블록이 아직 저장에 있나(폰 그림에서 빼면 카드가 다시 [+ 넣기]로). */
export const stillIn = (days: Pick<Days, "lines">, id: string | null | undefined) => Boolean(id) && days.lines.some((line) => line.blocks.some((block) => block.id === id));

/** × 로 빼기: 그 블록과 바로 앞뒤의 흐린 제안(준비 · 마무리)도 같이. 되돌리기는 빼기 전 모습 하나로. */
export function dropFromPhone(days: Days, id: string, now: number): Edit {
  const found = findBlock(days, id);
  if (!found) return removeBlock(days, id, now);
  const at = found.line.blocks.findIndex((block) => block.id === id);
  const prev = found.line.blocks[at - 1];
  const next = found.line.blocks[at + 1];
  const extras = [prev?.suggested && prev.kind === "warmup" ? prev.id : null, next?.suggested && next.kind === "cooldown" ? next.id : null].filter((item): item is string => Boolean(item));
  const first = removeBlock(days, id, now);
  if (!first.ok || !extras.length) return first;
  let out: Edit = first;
  for (const extra of extras) {
    const more = removeBlock(out.days, extra, now);
    if (more.ok) out = more;
  }
  return { ok: true, days: { ...out.days, undo: first.days.undo } };
}

/** 폰 그림 속 끌기 · 메뉴가 알려 준 한 일 → 저장 고치기(빼기는 제안까지 같이, 나머지는 플랜 화면과 같은 applyDrag). */
export function phoneChange(days: Days, change: Change<Block>, now: number): Edit {
  if (change.kind === "remove") return dropFromPhone(days, change.item.id, now);
  return applyDrag(days, change, now);
}
