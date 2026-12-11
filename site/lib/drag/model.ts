// 끌어 놓기 순수 모델(⑱-16 · 18 · 19). 블록 줄 · 폰 미리보기 · 루틴 동작 줄 · 톡 창 순서가 모두 이것 하나를 써요.
// 자료에 묶이지 않아요: 아이템 = { id }, 목록 여러 개 = { 목록 id: 아이템[] }(예: 날짜 칸들).
// 모든 함수는 새 값을 돌려주고 받은 값은 바꾸지 않아요.

export type DragItem = { id: string };
export type Lists<T extends DragItem = DragItem> = Readonly<Record<string, readonly T[]>>;
/** 목록 안 자리. index 는 "끝난 뒤 그 아이템이 있을 자리"(0부터). */
export type Pos = { list: string; index: number };

/** 받는 목록이 정해요: 받을지(accepts) · 최대 몇 개(max). */
export type ListRule<T extends DragItem = DragItem> = {
  accepts?: (item: T, from: string) => boolean;
  max?: number;
};
export type RuleOf<T extends DragItem = DragItem> = (list: string) => ListRule<T> | undefined;

export type Change<T extends DragItem = DragItem> =
  | { kind: "move"; item: T; from: Pos; to: Pos }
  | { kind: "copy"; item: T; source: T; from: Pos; to: Pos }
  /** 목록 밖(서랍 등 source)에서 새로 넣음. */
  | { kind: "add"; item: T; source: string; to: Pos }
  | { kind: "remove"; item: T; from: Pos };

export type Refusal = "missing" | "same" | "full" | "refused" | "unknown-list";
export type Result<T extends DragItem = DragItem> =
  | { ok: true; lists: Lists<T>; change: Change<T> }
  | { ok: false; reason: Refusal; list?: string };

export type CopyOptions<T extends DragItem> = {
  /** 새 id 만들기(기본: 원래 id + "~n", 겹치지 않게). */
  newId?: (item: T, taken: ReadonlySet<string>) => string;
  /** 복사본 만들기(기본: 얕은 복사 + 새 id). */
  clone?: (item: T, id: string) => T;
};

/** 되돌리기 창(⑱-16 "놓은 뒤 5초"). */
export const UNDO_MS = 5000;

const noRule: RuleOf<DragItem> = () => undefined;

export function findItem<T extends DragItem>(lists: Lists<T>, id: string): Pos | null {
  for (const [list, items] of Object.entries(lists)) {
    const index = items.findIndex((item) => item.id === id);
    if (index >= 0) return { list, index };
  }
  return null;
}

export function itemAt<T extends DragItem>(lists: Lists<T>, pos: Pos): T | undefined {
  return lists[pos.list]?.[pos.index];
}

export function allIds(lists: Lists): Set<string> {
  const ids = new Set<string>();
  for (const items of Object.values(lists)) for (const item of items) ids.add(item.id);
  return ids;
}

export function uniqueId(base: string, taken: ReadonlySet<string>): string {
  const root = base.replace(/~\d+$/, "");
  for (let n = 2; ; n += 1) {
    const id = `${root}~${n}`;
    if (!taken.has(id)) return id;
  }
}

/** 놓을 수 있나. null = 됨. 같은 목록 안 옮기기는 늘 됨(복사는 최대 개수를 봄). */
export function canDrop<T extends DragItem>(lists: Lists<T>, rule: RuleOf<T>, item: T, from: string, to: string, copy = false): Refusal | null {
  const target = lists[to];
  if (!target) return "unknown-list";
  if (from === to && !copy) return null;
  const r = rule(to);
  if (r?.accepts && !r.accepts(item, from)) return "refused";
  if (r?.max != null && target.length >= r.max) return "full";
  return null;
}

/** 그 목록에 놓을 수 있는 가장 큰 index. */
export function maxIndex(lists: Lists, list: string, sameList: boolean): number {
  const len = lists[list]?.length ?? 0;
  return sameList ? Math.max(0, len - 1) : len;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? Math.trunc(n) : n > 0 ? hi : lo));

function put<T extends DragItem>(lists: Lists<T>, list: string, items: T[]): Lists<T> {
  return { ...lists, [list]: items };
}

function makeCopy<T extends DragItem>(lists: Lists<T>, item: T, opts: CopyOptions<T> = {}): T {
  const taken = allIds(lists);
  let id = opts.newId ? opts.newId(item, taken) : uniqueId(item.id, taken);
  if (taken.has(id)) id = uniqueId(id, taken);
  return opts.clone ? opts.clone(item, id) : { ...item, id };
}

/** 옮기기(copy=true 면 복사). to.index 는 끝난 뒤 자리 — 범위를 넘으면 끝 · 처음으로 맞춰요. */
export function moveItem<T extends DragItem>(lists: Lists<T>, from: Pos, to: Pos, rule: RuleOf<T> = noRule as RuleOf<T>, opts: CopyOptions<T> & { copy?: boolean } = {}): Result<T> {
  const item = itemAt(lists, from);
  if (!item) return { ok: false, reason: "missing" };
  const copy = !!opts.copy;
  const same = from.list === to.list;
  const refusal = canDrop(lists, rule, item, from.list, to.list, copy);
  if (refusal) return { ok: false, reason: refusal, list: to.list };

  if (copy) {
    const made = makeCopy(lists, item, opts);
    const target = [...lists[to.list]];
    const index = clamp(to.index, 0, target.length);
    target.splice(index, 0, made);
    return { ok: true, lists: put(lists, to.list, target), change: { kind: "copy", item: made, source: item, from, to: { list: to.list, index } } };
  }

  if (same) {
    const items = [...lists[from.list]];
    const index = clamp(to.index, 0, items.length - 1);
    if (index === from.index) return { ok: false, reason: "same", list: to.list };
    items.splice(from.index, 1);
    items.splice(index, 0, item);
    return { ok: true, lists: put(lists, from.list, items), change: { kind: "move", item, from, to: { list: to.list, index } } };
  }

  const source = lists[from.list].filter((_, i) => i !== from.index);
  const target = [...lists[to.list]];
  const index = clamp(to.index, 0, target.length);
  target.splice(index, 0, item);
  return { ok: true, lists: put(put(lists, from.list, source), to.list, target), change: { kind: "move", item, from, to: { list: to.list, index } } };
}

/** 목록 밖(서랍 · 다른 부품)에서 새로 넣기. id 가 이미 있으면 새 id. */
export function insertItem<T extends DragItem>(lists: Lists<T>, item: T, source: string, to: Pos, rule: RuleOf<T> = noRule as RuleOf<T>, opts: CopyOptions<T> = {}): Result<T> {
  const refusal = canDrop(lists, rule, item, source, to.list, true);
  if (refusal) return { ok: false, reason: refusal, list: to.list };
  const made = allIds(lists).has(item.id) ? makeCopy(lists, item, opts) : item;
  const target = [...lists[to.list]];
  const index = clamp(to.index, 0, target.length);
  target.splice(index, 0, made);
  return { ok: true, lists: put(lists, to.list, target), change: { kind: "add", item: made, source, to: { list: to.list, index } } };
}

export function removeItem<T extends DragItem>(lists: Lists<T>, at: Pos): Result<T> {
  const item = itemAt(lists, at);
  if (!item) return { ok: false, reason: "missing" };
  return { ok: true, lists: put(lists, at.list, lists[at.list].filter((_, i) => i !== at.index)), change: { kind: "remove", item, from: at } };
}

/** 바로 전 한 번 되돌리기. 그 사이 다른 곳에서 바뀌었어도 id 로 찾아 거꾸로 해요(규칙은 보지 않음 — 원래 자리로). */
export function undoChange<T extends DragItem>(lists: Lists<T>, change: Change<T>): { ok: true; lists: Lists<T> } | { ok: false; reason: Refusal } {
  if (change.kind === "remove") {
    const target = lists[change.from.list];
    if (!target) return { ok: false, reason: "unknown-list" };
    if (findItem(lists, change.item.id)) return { ok: false, reason: "same" };
    const items = [...target];
    items.splice(clamp(change.from.index, 0, items.length), 0, change.item);
    return { ok: true, lists: put(lists, change.from.list, items) };
  }
  const now = findItem(lists, change.item.id);
  if (!now) return { ok: false, reason: "missing" };
  if (change.kind === "copy" || change.kind === "add") {
    const gone = removeItem(lists, now);
    return gone.ok ? { ok: true, lists: gone.lists } : { ok: false, reason: gone.reason };
  }
  if (!lists[change.from.list]) return { ok: false, reason: "unknown-list" };
  const back = moveItem(lists, now, change.from);
  if (back.ok) return { ok: true, lists: back.lists };
  return back.reason === "same" ? { ok: true, lists } : { ok: false, reason: back.reason };
}

export type UndoSlot<T extends DragItem = DragItem> = { change: Change<T>; at: number };
export const undoOpen = (slot: UndoSlot | null, now: number, ms = UNDO_MS) => !!slot && now - slot.at < ms;

// ── ⋯ 메뉴(끌기가 어려운 사람, ⑱-16) ──
export type MenuAction =
  | { type: "up" } | { type: "down" } | { type: "top" } | { type: "bottom" }
  | { type: "copy" } | { type: "remove" }
  /** 다른 날로: 그 목록 끝에 넣어요. */
  | { type: "toList"; list: string };

export type MenuEntry = { action: MenuAction; label: string; disabled: boolean };

export const MENU_LABEL = { up: "위로", down: "아래로", top: "맨 위", bottom: "맨 끝", copy: "복사", remove: "빼기", toList: "다른 날로" } as const;

/** 메뉴에 보일 줄(못 하는 것은 disabled). toList 는 갈 수 있는 목록마다 한 줄. */
export function menuEntries<T extends DragItem>(lists: Lists<T>, at: Pos, rule: RuleOf<T>, order: readonly string[] = Object.keys(lists), listLabel: (id: string) => string = (id) => id): { main: MenuEntry[]; toList: MenuEntry[] } {
  const item = itemAt(lists, at);
  const len = lists[at.list]?.length ?? 0;
  const top = at.index <= 0;
  const end = at.index >= len - 1;
  const main: MenuEntry[] = [
    { action: { type: "up" }, label: MENU_LABEL.up, disabled: !item || top },
    { action: { type: "down" }, label: MENU_LABEL.down, disabled: !item || end },
    { action: { type: "top" }, label: MENU_LABEL.top, disabled: !item || top },
    { action: { type: "bottom" }, label: MENU_LABEL.bottom, disabled: !item || end },
    { action: { type: "copy" }, label: MENU_LABEL.copy, disabled: !item || canDrop(lists, rule, item, at.list, at.list, true) !== null },
    { action: { type: "remove" }, label: MENU_LABEL.remove, disabled: !item },
  ];
  const toList: MenuEntry[] = order
    .filter((list) => list !== at.list && lists[list])
    .map((list) => ({ action: { type: "toList", list }, label: listLabel(list), disabled: !item || canDrop(lists, rule, item, at.list, list) !== null }));
  return { main, toList };
}

export function applyMenu<T extends DragItem>(lists: Lists<T>, at: Pos, action: MenuAction, rule: RuleOf<T> = noRule as RuleOf<T>, opts: CopyOptions<T> = {}): Result<T> {
  const len = lists[at.list]?.length ?? 0;
  switch (action.type) {
    case "up": return at.index <= 0 ? { ok: false, reason: "same", list: at.list } : moveItem(lists, at, { list: at.list, index: at.index - 1 }, rule);
    case "down": return at.index >= len - 1 ? { ok: false, reason: "same", list: at.list } : moveItem(lists, at, { list: at.list, index: at.index + 1 }, rule);
    case "top": return moveItem(lists, at, { list: at.list, index: 0 }, rule);
    case "bottom": return moveItem(lists, at, { list: at.list, index: len - 1 }, rule);
    case "copy": return moveItem(lists, at, { list: at.list, index: at.index + 1 }, rule, { ...opts, copy: true });
    case "remove": return removeItem(lists, at);
    case "toList": return moveItem(lists, at, { list: action.list, index: lists[action.list]?.length ?? 0 }, rule);
  }
}

// ── 화면 읽기 프로그램 알림 글 ──
export type Labels<T extends DragItem = DragItem> = { item?: (item: T) => string; list?: (id: string) => string; multi?: boolean };

const nth = (index: number) => `${index + 1}번째`;
const where = (pos: Pos, labels: Labels<never>, other: boolean) => (other && labels.list ? `${labels.list(pos.list)} ${nth(pos.index)}` : nth(pos.index));
const lead = <T extends DragItem>(item: T, labels: Labels<T>) => (labels.item ? `${labels.item(item)} · ` : "");

/** "2번째에서 4번째로 옮겼어요" 처럼 한 일을 한 줄로. */
export function describeChange<T extends DragItem>(change: Change<T>, labels: Labels<T> = {}): string {
  const l = labels as Labels<never>;
  switch (change.kind) {
    case "move": {
      const other = change.from.list !== change.to.list;
      return `${lead(change.item, labels)}${where(change.from, l, other)}에서 ${where(change.to, l, other)}로 옮겼어요`;
    }
    case "copy": return `${lead(change.item, labels)}${where(change.to, l, !!labels.list && (labels.multi ?? true))}에 복사했어요`;
    case "add": return `${lead(change.item, labels)}${where(change.to, l, !!labels.list && (labels.multi ?? true))}에 넣었어요`;
    case "remove": return `${lead(change.item, labels)}뺐어요`;
  }
}

/** 되돌리기 알림 띠에 쓰는 짧은 말. */
export const CHANGE_SHORT: Record<Change["kind"], string> = { move: "옮겼어요", copy: "복사했어요", add: "넣었어요", remove: "뺐어요" };

export function describeRefusal(reason: Refusal, list: string | undefined, labels: Labels<never> = {}): string {
  const name = list && labels.list ? labels.list(list) : "그곳";
  if (reason === "full") return `${name} 가득 찼어요`;
  if (reason === "refused" || reason === "unknown-list") return `${name}에는 놓을 수 없어요`;
  if (reason === "same") return "제자리예요";
  return "찾을 수 없어요";
}
