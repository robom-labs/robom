// 두 기기 맞추기의 단위 = 훈련(블록) 하나. 블록의 ui 칸에 고친 때(at)를, 줄의 첫 블록 ui 칸에 지운 훈련들(cut)과 차례를 바꾼 때(ord)를 두고 블록마다 합쳐요.
// 서버 표는 그대로예요. 이 칸이 없는 옛 줄은 줄의 updatedAt 을 그 블록들의 고친 때로 봐요.
import type { Block, BlockLine } from "./types";

/** 지운 훈련: id · 지운 때 · 완료한 것인 줄 알고 지웠으면 1. */
export type BlockCut = [id: string, at: number, done?: 1];
/** 맞추기 칸(블록 ui 안): 고친 때 · 완료한 때 · 완료를 끈 때 · (첫 블록만) 지운 훈련들 · 차례 바꾼 때. */
type Mark = { at?: number; dn?: number; du?: number; cut?: BlockCut[]; ord?: number };
type Ui = Mark & { done?: unknown; did?: unknown; src?: unknown; pr?: { ts?: unknown } } & Record<string, unknown>;

/** 지운 표시는 30일, 한 줄에 이만큼까지. */
export const CUT_KEEP = 40;
const CUT_MS = 30 * 86_400_000;
const BLOCKS_PER_LINE = 12;

/** 열쇠 차례와 상관없는 글자(서버 jsonb 는 열쇠 차례를 바꿔 돌려줘요). */
export const canon = (value: unknown): string => JSON.stringify(value, (_key, inner) => (inner && typeof inner === "object" && !Array.isArray(inner) ? Object.fromEntries(Object.entries(inner as Record<string, unknown>).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : inner));

const uiOf = (block: Block): Ui => (block.ui ?? {}) as Ui;
/** ui 칸 바꾸기(undefined 는 지움). 빈 칸이면 ui 를 떼요. */
function withUi(block: Block, patch: Partial<Ui>): Block {
  const ui = Object.fromEntries(Object.entries({ ...uiOf(block), ...patch }).filter(([, value]) => value !== undefined));
  const { ui: _ui, ...rest } = block;
  void _ui;
  return Object.keys(ui).length ? { ...rest, ui } : rest;
}
export const isDone = (block: Block) => !!uiOf(block).done;
const headTs = (block: Block) => Number(uiOf(block).pr?.ts) || 0;
/** 고쳤나 볼 때의 내용: 맞추기 칸과 프로그램 머리는 빼요. */
const content = (block: Block) => canon(withUi(block, { at: undefined, dn: undefined, du: undefined, cut: undefined, ord: undefined, pr: undefined }));
/** 완료 표시까지 뺀 내용(완료만 다른 것은 진 것이 아니에요). */
const plain = (block: Block) => canon(withUi(block, { at: undefined, dn: undefined, du: undefined, cut: undefined, ord: undefined, pr: undefined, done: undefined, did: undefined }));

/** 블록을 고친 때. */
export const editedAt = (block: Block, line: Pick<BlockLine, "updatedAt">) => uiOf(block).at ?? line.updatedAt;
const cutsOf = (line: Pick<BlockLine, "blocks">): BlockCut[] => line.blocks.flatMap((block) => (Array.isArray(uiOf(block).cut) ? uiOf(block).cut! : []));
const ordOf = (line: Pick<BlockLine, "blocks">) => Math.max(0, ...line.blocks.map((block) => uiOf(block).ord ?? 0));
const hasAt = (block: Block) => uiOf(block).at !== undefined;
const stamped = (line: Pick<BlockLine, "blocks">) => line.blocks.some(hasAt);

/** 지운 표시와 차례 바꾼 때를 첫 블록에 모아 실어요. */
function carry(blocks: readonly Block[], cuts: Iterable<BlockCut>, ord: number): Block[] {
  const live = new Set(blocks.map((block) => block.id));
  const best = new Map<string, BlockCut>();
  for (const cut of cuts) if (!live.has(cut[0]) && (best.get(cut[0])?.[1] ?? -1) < cut[1]) best.set(cut[0], cut);
  const all = [...best.values()].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
  const newest = all.at(-1)?.[1] ?? 0;
  const keep = all.filter((cut) => newest - cut[1] < CUT_MS).slice(-CUT_KEEP);
  return blocks.map((block, index) => {
    const ui = uiOf(block);
    const want: Mark = index === 0 ? { cut: keep.length ? keep : undefined, ord: ord || undefined } : { cut: undefined, ord: undefined };
    return ui.cut === undefined && ui.ord === undefined && want.cut === undefined && want.ord === undefined ? block : withUi(block, want);
  });
}

/** 고친 줄들에 때를 적어요: 바뀐 블록만 now, 안 바뀐 블록은 있던 때. before = 고치기 바로 앞 줄들. */
export function stampLines(before: readonly BlockLine[], after: readonly BlockLine[], now: number): BlockLine[] {
  const home = new Map(before.flatMap((line) => line.blocks.map((block) => [block.id, { block, line }] as const)));
  const lineOf = new Map(before.map((line) => [line.id, line]));
  return after.map((line) => {
    const was = lineOf.get(line.id);
    if (was === line || !line.blocks.length) return line;
    const blocks = line.blocks.map((block): Block => {
      const old = home.get(block.id);
      const same = old && old.line.id === line.id && content(old.block) === content(block);
      const wasDone = !!old && isDone(old.block);
      return withUi(block, {
        at: same ? editedAt(old.block, old.line) : now,
        dn: !isDone(block) ? undefined : wasDone ? uiOf(old.block).dn ?? editedAt(old.block, old.line) : now,
        du: isDone(block) ? undefined : wasDone ? now : old ? uiOf(old.block).du : undefined,
      });
    });
    const live = new Set(blocks.map((block) => block.id));
    const common = (was?.blocks ?? []).map((block) => block.id).filter((id) => live.has(id));
    const known = new Set(common);
    const moved = common.join("|") !== blocks.map((block) => block.id).filter((id) => known.has(id)).join("|");
    const cuts = [...(was ? cutsOf(was) : []), ...(was?.blocks ?? []).filter((block) => !live.has(block.id)).map((block): BlockCut => (isDone(block) ? [block.id, now, 1] : [block.id, now]))];
    return { ...line, blocks: carry(blocks, cuts, moved ? now : was ? ordOf(was) : 0) };
  });
}

/** 같은 블록 둘: 나중에 고친 것이 남고, 완료 표시는 일부러 끈 때보다 나중이면 늘 남아요. */
function pick(a: Block, ta: number, b: Block, tb: number): Block {
  const [win, lose, loseAt] = ta > tb || (ta === tb && canon(a) >= canon(b)) ? [a, b, tb] : [b, a, ta];
  const from = uiOf(lose);
  const dn = from.dn ?? loseAt;
  let out = win;
  if (!isDone(win) && isDone(lose) && dn > (uiOf(win).du ?? 0)) out = withUi(out, { done: from.done, did: from.did, dn, du: undefined });
  if (headTs(lose) > headTs(out)) out = withUi(out, { pr: from.pr });
  return out;
}

export type LineMerge = { line: BlockLine; /** 내용이 밀린 쪽 줄들 */ lost: BlockLine[] };

/** 같은 줄 둘을 블록마다 합쳐요. 어느 쪽에서 합쳐도 결과가 같아요. */
export function mergeLine(a: BlockLine, b: BlockLine): LineMerge {
  const [ka, kb] = [canon(a), canon(b)];
  if (ka === kb) return { line: a, lost: [] };
  const later = a.updatedAt > b.updatedAt || (a.updatedAt === b.updatedAt && ka >= kb) ? a : b;
  const early = later === a ? b : a;
  const first = ordOf(early) > ordOf(later) ? early : later;
  const second = first === later ? early : later;
  const mixed = stamped(a) || stamped(b);
  const cuts = new Map<string, BlockCut>();
  for (const cut of [...cutsOf(a), ...cutsOf(b)]) {
    const have = cuts.get(cut[0]);
    if (!have || have[1] < cut[1] || (have[1] === cut[1] && cut[2])) cuts.set(cut[0], cut);
  }
  const lost = new Set<BlockLine>();
  const kept = new Map<string, Block>();
  for (const id of new Set([...a.blocks, ...b.blocks].map((block) => block.id))) {
    const x = a.blocks.find((block) => block.id === id);
    const y = b.blocks.find((block) => block.id === id);
    const tx = x ? editedAt(x, a) : -1;
    const ty = y ? editedAt(y, b) : -1;
    const at = Math.max(tx, ty);
    const block = x && y ? pick(x, tx, y, ty) : (x ?? y)!;
    const cut = cuts.get(id);
    // 지운 것이 더 나중이면 빠져요. 완료한 줄 모르고 지웠으면 완료 기록은 남아요.
    if (cut && at <= cut[1] && !(isDone(block) && !cut[2])) { if (x) lost.add(a); if (y) lost.add(b); continue; }
    // 한쪽에만 있는 옛 블록: 나중에 고친 줄이 옛 모양이면 그쪽에서 뺀 것으로 봐요.
    if (!(x && y) && !hasAt(block) && (x ? a : b) === early && !stamped(later)) { lost.add(early); continue; }
    if (x && y) { if (plain(x) !== plain(block)) lost.add(a); if (plain(y) !== plain(block)) lost.add(b); }
    kept.set(id, mixed && !hasAt(block) ? withUi(block, { at }) : block);
  }
  const ids = first.blocks.map((block) => block.id).filter((id) => kept.has(id));
  second.blocks.forEach((block, index) => {
    if (!kept.has(block.id) || ids.includes(block.id)) return;
    const before = second.blocks.slice(0, index).map((item) => item.id).filter((id) => ids.includes(id)).pop();
    ids.splice(before === undefined ? 0 : ids.indexOf(before) + 1, 0, block.id);
  });
  const blocks = carry(ids.map((id) => kept.get(id)!), cuts.values(), Math.max(ordOf(a), ordOf(b)));
  if (canon(later.blocks) === canon(blocks)) return { line: later, lost: [...lost] };
  return { line: { ...later, blocks, updatedAt: later.updatedAt + 1 }, lost: [...lost] };
}

/** 지운 줄에서 살릴 것: 지운 뒤에 고친 블록 + 아직 안 보낸 줄의 완료 기록(살린 때를 지운 때 바로 뒤로). 없으면 null. */
export function revive(line: BlockLine, goneAt: number, unsent: boolean): BlockLine | null {
  const late = (block: Block) => editedAt(block, line) > goneAt;
  const blocks = line.blocks.filter((block) => late(block) || (unsent && isDone(block)));
  if (!blocks.length) return null;
  if (line.updatedAt > goneAt && blocks.length === line.blocks.length && blocks.every(late)) return line;
  const left = blocks.map((block) => withUi(block, { at: late(block) ? editedAt(block, line) : goneAt + 1 }));
  const out = line.blocks.filter((block) => !blocks.includes(block)).map((block): BlockCut => [block.id, goneAt]);
  return { ...line, blocks: carry(left, [...cutsOf(line), ...out], ordOf(line)), updatedAt: Math.max(line.updatedAt, goneAt) + 1 };
}

/** 다른 줄로 옮긴 블록이 두 줄에 있으면 나중 것만(때가 적힌 것끼리). 바뀐 줄만 새로 만들어요. */
export function dedupe(lines: readonly BlockLine[]): BlockLine[] {
  const best = new Map<string, { at: number; line: string }>();
  for (const line of lines) for (const block of line.blocks) {
    if (!hasAt(block)) continue;
    const at = editedAt(block, line);
    const have = best.get(block.id);
    if (!have || at > have.at || (at === have.at && line.id > have.line)) best.set(block.id, { at, line: line.id });
  }
  return lines.map((line) => {
    const out = line.blocks.filter((block) => hasAt(block) && best.get(block.id)?.line !== line.id);
    if (!out.length) return line;
    return { ...line, blocks: carry(line.blocks.filter((block) => !out.includes(block)), [...cutsOf(line), ...out.map((block): BlockCut => [block.id, best.get(block.id)!.at, 1])], ordOf(line)), updatedAt: line.updatedAt + 1 };
  });
}
/** 한 줄로 모으기(때가 적힌 줄만). 자리가 없으면 null. */
export function foldInto(home: BlockLine, over: BlockLine): BlockLine | null {
  if (!stamped(over) || home.blocks.length + over.blocks.length > BLOCKS_PER_LINE) return null;
  const at = (line: BlockLine) => line.blocks.map((block) => withUi(block, { at: editedAt(block, line) }));
  return { ...home, blocks: carry([...at(home), ...at(over)], [...cutsOf(home), ...cutsOf(over)], ordOf(home)), updatedAt: Math.max(home.updatedAt, over.updatedAt) + 1 };
}
/** 두 기기가 같은 날 줄을 따로 만들었나(시간대 없는 줄이 둘 — 이 기기에서는 생기지 않는 모양). */
export const twin = (a: BlockLine, b: BlockLine) => a.date === b.date && a.slot === null && b.slot === null && stamped(a) && stamped(b);

/** 가장 나중에 저장한 프로그램의 때. */
export const programAt = (lines: readonly BlockLine[]) => Math.max(0, ...lines.flatMap((line) => line.blocks.map(headTs)));
const kstDay = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);
/** 새 프로그램(ts)보다 먼저 만든, 아직 안 한 앞날의 프로그램 훈련인가. 직접 담은 것과 완료한 것은 아니에요. */
export const outdatedProgram = (block: Block, line: BlockLine, ts: number) => uiOf(block).src === "p" && !isDone(block) && line.date >= kstDay(ts) && editedAt(block, line) < ts;
/** 블록 몇 개를 지운 표시와 함께 빼기. */
export function without(line: BlockLine, drop: (block: Block) => boolean, at: number): BlockLine {
  const out = line.blocks.filter(drop);
  if (!out.length) return line;
  const left = line.blocks.filter((block) => !out.includes(block)).map((block) => withUi(block, { at: editedAt(block, line) }));
  return { ...line, blocks: carry(left, [...cutsOf(line), ...out.map((block): BlockCut => [block.id, at])], ordOf(line)), updatedAt: Math.max(line.updatedAt, at) + 1 };
}
