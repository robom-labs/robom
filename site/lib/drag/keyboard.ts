// 키보드로 끌기(⑱-16): 손잡이 초점 → 스페이스 들기 → ↑↓(←→ 다른 목록) → 스페이스 놓기 / Esc 취소.
// 든 동안은 자료를 바꾸지 않고 미리보기(previewLists)만 — 놓을 때 한 번 바꿔서 되돌리기도 한 번이에요.
import { canDrop, findItem, itemAt, maxIndex, type DragItem, type Labels, type Lists, type Pos, type RuleOf } from "./model";

export type KeyState = { mode: "idle" } | { mode: "lifted"; id: string; from: Pos; at: Pos };
export const KEY_IDLE: KeyState = { mode: "idle" };

export type DragKey = "toggle" | "up" | "down" | "left" | "right" | "top" | "bottom" | "cancel";

/** 키 이름 → 할 일. 든 동안만 화살표를 가로채요(안 든 때는 화면 넘김을 막지 않게). */
export function keyOf(key: string, lifted: boolean, axis: "x" | "y" = "y"): DragKey | null {
  if (key === " " || key === "Spacebar" || key === "Enter") return "toggle";
  if (!lifted) return null;
  if (key === "Escape" || key === "Esc") return "cancel";
  if (key === "Home") return "top";
  if (key === "End") return "bottom";
  const along = axis === "y" ? { prev: "ArrowUp", next: "ArrowDown", back: "ArrowLeft", fwd: "ArrowRight" } : { prev: "ArrowLeft", next: "ArrowRight", back: "ArrowUp", fwd: "ArrowDown" };
  if (key === along.prev) return "up";
  if (key === along.next) return "down";
  if (key === along.back) return "left";
  if (key === along.fwd) return "right";
  return null;
}

export type KeyCtx<T extends DragItem> = {
  lists: Lists<T>;
  rule: RuleOf<T>;
  /** ←→ 로 오가는 목록 순서(예: 월 ~ 일). */
  order?: readonly string[];
  labels?: Labels<T>;
};

export type KeyOut = {
  state: KeyState;
  /** 놓음: 이 자리로 옮겨요(같으면 없음). */
  commit?: { from: Pos; to: Pos };
  say?: string;
};

const nth = (index: number) => `${index + 1}번째`;

function spot<T extends DragItem>(ctx: KeyCtx<T>, pos: Pos, from: Pos): string {
  const other = pos.list !== from.list || (ctx.order?.length ?? 0) > 1;
  return other && ctx.labels?.list ? `${ctx.labels.list(pos.list)} ${nth(pos.index)}` : nth(pos.index);
}

export function keyStep<T extends DragItem>(state: KeyState, key: DragKey, ctx: KeyCtx<T>, focusId?: string): KeyOut {
  if (state.mode === "idle") {
    if (key !== "toggle" || !focusId) return { state };
    const from = findItem(ctx.lists, focusId);
    if (!from) return { state };
    const item = itemAt(ctx.lists, from)!;
    const name = ctx.labels?.item ? `${ctx.labels.item(item)} ` : "";
    return { state: { mode: "lifted", id: focusId, from, at: from }, say: `${name}들었어요. 지금 ${spot(ctx, from, from)}, 모두 ${ctx.lists[from.list].length}개` };
  }

  const { from, at } = state;
  const item = itemAt(ctx.lists, from);
  if (!item) return { state: KEY_IDLE, say: "그만뒀어요" };
  const move = (next: Pos): KeyOut => ({ state: { ...state, at: next }, say: spot(ctx, next, from) });
  const hi = maxIndex(ctx.lists, at.list, at.list === from.list);

  switch (key) {
    case "cancel":
      return { state: KEY_IDLE, say: "그만뒀어요. 제자리예요" };
    case "toggle":
      if (at.list === from.list && at.index === from.index) return { state: KEY_IDLE, say: "제자리예요" };
      return { state: KEY_IDLE, commit: { from, to: at } };
    case "up":
      return at.index <= 0 ? { state, say: "맨 위예요" } : move({ list: at.list, index: at.index - 1 });
    case "down":
      return at.index >= hi ? { state, say: "맨 끝이에요" } : move({ list: at.list, index: at.index + 1 });
    case "top":
      return at.index === 0 ? { state, say: "맨 위예요" } : move({ list: at.list, index: 0 });
    case "bottom":
      return at.index === hi ? { state, say: "맨 끝이에요" } : move({ list: at.list, index: hi });
    case "left":
    case "right": {
      const order = ctx.order ?? Object.keys(ctx.lists);
      const step = key === "left" ? -1 : 1;
      for (let i = order.indexOf(at.list) + step; i >= 0 && i < order.length; i += step) {
        const list = order[i];
        if (!ctx.lists[list]) continue;
        if (canDrop(ctx.lists, ctx.rule, item, from.list, list) !== null) continue; // 받지 않거나 가득 찬 목록은 건너뜀
        const index = Math.min(at.index, maxIndex(ctx.lists, list, list === from.list));
        return move({ list, index });
      }
      return { state, say: "더 갈 곳이 없어요" };
    }
  }
}

/** 든 동안 보여 줄 목록(아이템을 at 자리로 옮긴 모습). 자료는 그대로. */
export function previewLists<T extends DragItem>(lists: Lists<T>, state: KeyState): Lists<T> {
  if (state.mode !== "lifted") return lists;
  const { from, at } = state;
  if (from.list === at.list && from.index === at.index) return lists;
  const item = lists[from.list]?.[from.index];
  if (!item || item.id !== state.id || !lists[at.list]) return lists;
  const source = lists[from.list].filter((_, i) => i !== from.index);
  if (from.list === at.list) {
    source.splice(Math.min(at.index, source.length), 0, item);
    return { ...lists, [from.list]: source };
  }
  const target = [...lists[at.list]];
  target.splice(Math.min(at.index, target.length), 0, item);
  return { ...lists, [from.list]: source, [at.list]: target };
}
