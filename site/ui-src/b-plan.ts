// 새 화면의 계획(날짜마다 할 것) ⇄ 이 사이트가 쓰던 저장(robom:days:v1 블록 줄, robom:plan:v2 프로그램).
// 블록 줄이 하나뿐인 원본이에요. 새 화면만 아는 값은 블록의 ui 칸에 덧붙이고, 옛 화면은 그 칸을 모르고 지나가요.
// 모두 순수 함수: 저장과 알림은 b.ts 가 해요.
import type { Block, BlockLine, MoveRef, RunKind } from "../lib/blocks/types";
import { dayLines, GONE_KEEP, type Days } from "../lib/blocks/store";
import { stampLines } from "../lib/blocks/stamp";
import type { Step, StepKind } from "../lib/plan-engine/steps";

/** 새 화면의 할 것 하나. */
export type UiItem = {
  u: string; k: "run" | "str"; id: string; m: number; n: string;
  src?: string; done?: number; did?: number; dk?: number; rd?: number; mv?: string[];
  must?: number; lg?: number; hd?: number; sk?: number; lost?: number; rc?: number | string; fl?: unknown;
  /** 고른 코스의 이름표(코스 자료의 i) */
  ci?: string;
  /** 이것을 옮기느라 밀려난 것(다시 옮기면 되살아나요). 1: 「러닝 추가」로 더한 것 */
  ev?: { k: string; y: UiItem } | 1;
  /** 옮기기 전 자리 */
  ho?: { k: string; must?: number; lg?: number };
  /** 참가한 정모의 시각("20:00"). 목록을 아직 못 받아도 정모로 보이게 */
  jt?: string;
  /** 대회 날의 거리("10km", "하프"). 있으면 옮기거나 뺄 수 없어요 */
  rl?: string;
  /** 프로그램이 고른 헬스 묶음 */
  sid?: string;
  /** 오늘 이따가 */
  lt?: number;
  /** 옛 프로그램(robom:plan:v2)에서 보여 주기만 하는 것 */
  pg?: number;
  /** 번호로 이어지지 않은 기록이 끝낸 것이면 그 기록의 번호. 그 기록을 지우면 안 뛴 것으로 돌아가요(571) */
  rid?: string;
};
export type UiDays = Record<string, UiItem[]>;
export type UiSeg = { c: string; m: number; n: string };

/** 새 화면이 알려 주는 것(훈련 이름표, 구간, 헬스 동작). */
export type PlanEnv = {
  knownRun: (title: string) => { a: number; b: number } | null;
  /** 새 화면이 쓰는 훈련 이름을 새로 걸기(옛 화면에서 짠 훈련). 쓸 이름을 돌려줘요. */
  customRun: (title: string, min: number, segs: UiSeg[], group: string) => string;
  segs: (id: string, min: number) => UiSeg[];
  group: (id: string) => string;
  moves: (item: UiItem) => { rounds: number; rest: number; list: { k: string; v: number; hold: boolean }[] };
  /** 고른 동작들 → 헬스 이름표. 못 만들면 "" */
  strId: (min: number, rounds: number, list: { k: string; v: number }[]) => string;
  /** 동작을 모를 때 그 분에 맞는 헬스 */
  anyStr: (min: number) => string;
};

/** 블록에 덧붙이는 칸. t, d: 적을 때의 분과 이름(옛 화면에서 고치면 달라져서 이 칸을 안 믿어요). */
type UiMark = Partial<Omit<UiItem, "u" | "k" | "m" | "n">> & { t: number; d: string; x?: Record<string, unknown>; pr?: unknown; at?: unknown; dn?: unknown; du?: unknown; cut?: unknown; ord?: unknown };
const CARRY = ["pr", "at", "dn", "du", "cut", "ord"] as const;
type UiBlock = Omit<Block, "ui"> & { ui?: UiMark };

const MOVE_ID: Readonly<Record<string, string>> = {
  squat: "squat", lunge: "reverse-lunge", sldl: "single-leg-rdl", calf: "calf-raise", bridge: "bridge", deadbug: "dead-bug",
  plank: "plank", sideplank: "side-plank", birddog: "bird-dog", pushup: "push-up", sideleg: "side-leg-raise", slbr: "single-leg-bridge",
  armdrv: "arm-swing", superm: "superman", bandw: "monster-walk", goodm: "good-morning", kneeup: "knee-drive-hold", toe: "toe-raise", calfb: "bent-knee-calf-raise",
};
const MOVE_KEY: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(MOVE_ID).map(([key, id]) => [id, key])),
  lunge: "lunge", "split-squat": "lunge", "walking-lunge": "lunge", "side-lunge": "lunge", "single-calf-raise": "calf", "calf-pump": "calf",
  "standing-abduction": "sideleg", "band-standing-abduction": "sideleg", "band-walk": "bandw", "band-squat": "squat", "standing-knee-elbow": "kneeup",
};

// ── 구간 ──
const kindOfSeg = (seg: UiSeg): StepKind => {
  if (/천천히 시작/.test(seg.n)) return "warmup";
  if (/천천히 끝/.test(seg.n)) return "cooldown";
  if (/걷|걸|쉬기/.test(seg.n) && (seg.c === "x" || seg.c === "e")) return "walk";
  if (/오르기/.test(seg.n)) return "hill";
  if (/풀코스 속도/.test(seg.n)) return "marathon";
  if (/대회 속도/.test(seg.n)) return "race";
  return ({ e: "easy", l: "long", t: "tempo", f: "interval", h: "hill", x: "jog", w: "warmup", c: "cooldown" } as Record<string, StepKind>)[seg.c] ?? "easy";
};
const EFFORT: Record<StepKind, 1 | 2 | 3> = { warmup: 1, cooldown: 1, easy: 1, long: 1, recovery: 1, jog: 1, walk: 1, marathon: 2, tempo: 2, race: 3, interval: 3, repeat: 3, stride: 3, hill: 3 };
const min2 = (value: number) => Math.round(value * 100) / 100;

/** 새 화면 구간 → 사이트 구간. 빠르게와 천천히가 되풀이되면 한 줄로 묶어요. */
export function stepsOfSegs(segs: readonly UiSeg[]): Step[] {
  const flat = segs.filter((seg) => seg.m > 0).map((seg) => ({ kind: kindOfSeg(seg), min: min2(seg.m) }));
  const out: Step[] = [];
  for (let at = 0; at < flat.length;) {
    const work = flat[at];
    const rest = flat[at + 1];
    let reps = 1;
    if (rest && (rest.kind === "jog" || rest.kind === "walk") && work.kind !== rest.kind) {
      const same = (i: number) => flat[i]?.kind === work.kind && flat[i].min === work.min;
      while (same(at + reps * 2) && flat[at + reps * 2 - 1]?.kind === rest.kind && flat[at + reps * 2 - 1].min === rest.min) reps += 1;
    }
    if (reps > 1 && rest) {
      out.push({ kind: work.kind, min: work.min, effort: EFFORT[work.kind], reps, rest: { kind: rest.kind, min: rest.min, effort: 1 } });
      at += reps * 2 - 1;
    } else {
      out.push({ kind: work.kind, min: work.min, effort: EFFORT[work.kind] });
      at += 1;
    }
  }
  return out.length ? out : [{ kind: "easy", min: 1, effort: 1 }];
}

const SEG_OF: Record<StepKind, [string, string]> = {
  warmup: ["e", "천천히 시작"], cooldown: ["e", "천천히 끝"], easy: ["e", "편하게"], long: ["l", "편하게 길게"], recovery: ["e", "아주 편하게"], jog: ["x", "천천히"], walk: ["x", "걷기"],
  marathon: ["t", "풀코스 속도로"], tempo: ["t", "숨차게"], race: ["t", "대회 속도로"], interval: ["f", "빠르게"], repeat: ["f", "빠르게"], stride: ["f", "가볍고 빠르게"], hill: ["f", "오르기"],
};
const PACE_MIN: Record<StepKind, number> = { warmup: 7, cooldown: 7, easy: 6.7, long: 6.7, recovery: 7.2, jog: 7.5, walk: 11, marathon: 5.8, tempo: 5.4, race: 5.4, interval: 5, repeat: 4.7, stride: 4.5, hill: 6.5 };

/** 사이트 구간 → 새 화면 구간. m 로 적힌 구간은 어림 분으로 놓고 모두 더해 total 분이 되게 맞춰요. */
export function segsOfSteps(steps: readonly Step[], total: number): UiSeg[] {
  const one = (step: { kind: StepKind; min?: number; m?: number }): UiSeg => {
    const [c, name] = SEG_OF[step.kind] ?? SEG_OF.easy;
    const far = step.m != null ? (step.m < 1000 ? `${Math.round(step.m)}m ` : `${Math.round(step.m / 100) / 10}km `) : "";
    return { c, n: far && c !== "e" ? far + name : name, m: step.min ?? ((step.m ?? 0) / 1000) * PACE_MIN[step.kind] };
  };
  const out: UiSeg[] = [];
  for (const step of steps) {
    const reps = Math.max(1, Math.min(60, step.reps ?? 1));
    for (let i = 0; i < reps; i += 1) {
      out.push(one(step));
      if (step.rest && i < reps - 1) out.push(one(step.rest));
    }
  }
  const sum = out.reduce((all, seg) => all + seg.m, 0);
  return sum > 0 && total > 0 ? out.map((seg) => ({ ...seg, m: (seg.m * total) / sum })) : [{ c: "e", m: Math.max(1, total), n: "편하게" }];
}

const GROUP_KIND: Record<string, RunKind> = { e: "easy", l: "lsd", t: "tempo", f: "interval", h: "interval" };
const runKind = (id: string, group: string): RunKind => (/걷뛰기/.test(id) ? "walkrun" : /회복/.test(id) ? "recovery" : /레이스|대회/.test(id) ? "race" : GROUP_KIND[group] ?? "easy");
const groupOfBlock = (block: Block): string => {
  const { workout } = block;
  if (!workout) return "e";
  if (workout.steps.some((step) => step.kind === "hill")) return "h";
  return ({ tempo: "t", race: "t", interval: "f", lsd: "l", walkrunLong: "l" } as Record<string, string>)[workout.kind] ?? "e";
};

// ── 하나씩 ──
const KEEP = ["src", "done", "did", "rd", "mv", "must", "lg", "hd", "sk", "rc", "ci", "ev", "ho", "jt", "rl", "sid", "lt"] as const;
/**
 * 그 밖에 새 화면이 붙인 칸(어느 계획의 몇 주째인지, 걷고 뛰는 묶음, 시각 …)은 이름을 하나씩 적지 않고 x 에 통째로 실어요. 빠지면 계획이 자기 훈련을 못 알아보고 한 벌을 더 넣어요.
 * 안 싣는 것: 이미 따로 적는 것, 느낌(fl, 이 기기에만), 이 화면에서만 맞는 번호(crs, jm), 보여 주기만 하는 표시(lost, pg).
 */
const NO_REST = new Set<string>(["u", "k", "id", "m", "n", "fl", "crs", "jm", "lost", "pg", ...KEEP]);
const plainText = (value: unknown): boolean => (typeof value === "string" ? !/[<>&"'`|\\]/.test(value) : Array.isArray(value) ? value.every(plainText) : value && typeof value === "object" ? Object.values(value).every(plainText) : true);
const restOf = (item: UiItem): Record<string, unknown> | undefined => {
  const out = Object.entries(item).filter(([key, value]) => !NO_REST.has(key) && value !== undefined && value !== null && typeof value !== "function" && JSON.stringify(value).length <= 600);
  return out.length ? Object.fromEntries(out.sort(([a], [b]) => (a < b ? -1 : 1))) : undefined;
};
const readRest = (value: unknown): Record<string, unknown> => (value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).filter(([key, one]) => !NO_REST.has(key) && plainText(one))) : {});
/** 옛 화면에서 이름이나 분을 고친 계획의 훈련: 어느 계획의 어느 자리인지만 이어받고 손으로 고친 것으로 둬요. */
const seatOf = (value: unknown): Record<string, unknown> => { const { pid, wk, j, o } = readRest(value); return pid == null || o == null ? {} : { src: "p9", hd: 1, pid, wk, j, o }; };

/** 밀려난 것은 되살릴 때 쓰는 칸만(코스 번호처럼 이 화면에서만 맞는 것은 빼고). */
const evicted = ({ k, y }: { k: string; y: UiItem }) => {
  const out: Record<string, unknown> = { u: y.u, k: y.k, id: y.id, m: y.m, n: y.n };
  for (const key of KEEP) if (key !== "ev" && y[key] !== undefined && y[key] !== null) out[key] = y[key];
  return { k, y: { ...restOf(y), ...out } };
};
const isEvicted = (value: unknown): boolean => {
  const { k, y } = (value ?? {}) as { k?: unknown; y?: Partial<UiItem> };
  return typeof k === "string" && !!y && typeof y.u === "string" && (y.k === "run" || y.k === "str") && typeof y.id === "string" && typeof y.n === "string" && Number(y.m) > 0;
};

/** 새 화면의 것 → 블록. */
export function blockOfItem(item: UiItem, env: PlanEnv): UiBlock {
  const title = Array.from(item.n || (item.k === "str" ? "헬스" : "달리기")).slice(0, 60).join("");
  const min = Math.max(1, Math.round(item.m));
  const ui: UiMark = { t: min, d: title, id: item.id };
  for (const key of KEEP) if (item[key] !== undefined && item[key] !== null) (ui as Record<string, unknown>)[key] = key === "ev" && typeof item.ev === "object" ? evicted(item.ev) : item[key];
  const rest = restOf(item);
  if (rest) ui.x = rest;
  if (item.k === "str") {
    const { rounds, rest: pause, list } = env.moves(item);
    const moves: MoveRef[] = list.flatMap(({ k, v, hold }) => (MOVE_ID[k] ? [{ moveId: MOVE_ID[k], ...(hold ? { sec: Math.max(5, Math.round(v)) } : { reps: Math.max(1, Math.round(v)) }), sets: Math.max(1, rounds), restSec: Math.max(0, Math.round(pause)) }] : []));
    return { id: item.u, kind: "strength", title, min, ...(moves.length ? { moves } : {}), ui };
  }
  const steps = stepsOfSegs(env.segs(item.id, min));
  return { id: item.u, kind: "run", title, min, workout: { mode: "run", kind: runKind(item.id, env.group(item.id)), min, steps, source: "custom" }, ui };
}

const isRun = (block: Block) => (block.kind === "run" || block.kind === "walk") && !!block.workout;
const isStr = (block: Block) => block.kind === "strength" || block.kind === "drill";
/** 새 화면이 보여 주는 블록(달리기, 걷기, 근력, 드릴). 제안과 옛 프로그램 딱지는 옛 화면처럼 안 보여요. */
export const shown = (block: Block) => !block.suggested && !block.program && (isRun(block) || isStr(block));

/** 블록 → 새 화면의 것. 옛 화면에서 만든 블록도 이름과 분이 그대로 보여요. */
export function itemOfBlock(block: UiBlock, env: PlanEnv): UiItem {
  const min = Math.max(1, Math.round(block.min));
  const { ui } = block;
  if (ui && typeof ui.id === "string" && ui.t === min && ui.d === block.title) {
    const item: UiItem = { ...readRest(ui.x), u: block.id, k: isStr(block) ? "str" : "run", id: ui.id, m: min, n: block.title };
    for (const key of KEEP) if (ui[key] !== undefined && (key !== "ev" || ui.ev === 1 || isEvicted(ui.ev))) (item as Record<string, unknown>)[key] = ui[key];
    if (item.k === "run" && !env.knownRun(item.id)) item.id = env.customRun(block.title, min, segsOfSteps(block.workout?.steps ?? [], min), groupOfBlock(block));
    return item;
  }
  const done = { ...seatOf(ui?.x), ...(ui?.done ? { done: ui.done, ...(ui.did ? { did: ui.did } : {}) } : {}) };
  if (isStr(block)) {
    const list = (block.moves ?? []).flatMap((move) => {
      const k = MOVE_KEY[move.moveId];
      return k ? [{ k, v: move.sec ?? move.reps ?? 0 }] : [];
    }).filter((move, at, all) => all.findIndex((other) => other.k === move.k) === at);
    const rounds = Math.max(1, Math.min(4, block.moves?.[0]?.sets ?? 2));
    return { u: block.id, k: "str", id: (list.length > 1 && env.strId(min, rounds, list)) || env.anyStr(min), m: min, n: block.title, ...done };
  }
  const known = env.knownRun(block.title);
  const id = known && min >= known.a && min <= known.b && block.workout?.source !== "custom" ? block.title : env.customRun(block.title, min, segsOfSteps(block.workout?.steps ?? [], min), groupOfBlock(block));
  return { u: block.id, k: "run", id, m: min, n: block.title, ...done };
}

// ── 전체 읽기 ──
export type DoneFacts = { ids: ReadonlySet<string>; runs: ReadonlyMap<string, { id?: string; min: number; km?: number; blockId?: string; walk?: boolean }[]>; gyms: ReadonlySet<string> };

/** 블록 줄 → 날짜마다 할 것. 끝낸 표시는 새 화면이 적은 것, 오늘 끝낸 블록, 그날 기록에서 와요(옛 화면과 같은 셈). */
export function readUi(days: Pick<Days, "lines">, env: PlanEnv, facts: DoneFacts): UiDays {
  const out: UiDays = {};
  for (const date of [...new Set(days.lines.map((line) => line.date))].sort()) {
    const items = dayLines(days, date).flatMap((line) => line.blocks).filter(shown).map((block) => itemOfBlock(block as UiBlock, env));
    if (items.length) out[date] = items;
  }
  for (const [date, items] of Object.entries(out)) markDone(date, items, facts);
  return out;
}
/** 기록과 끝낸 블록으로 완료 붙이기. 거리(dk)도 그 기록의 것: 없으면 화면이 분과 계획 페이스로 어림해서 기록과 달라져요. */
export function markDone(date: string, items: UiItem[], facts: DoneFacts) {
  const runs = [...(facts.runs.get(date) ?? [])];
  const first = items.find((item) => item.k === "run" && !item.sk);
  const kept = !!first?.done;
  let tied = false;
  const min = (at: number) => Math.max(1, runs[at].min);
  const km = (at: number) => ((runs[at].km ?? 0) >= 0.01 ? +runs[at].km!.toFixed(2) : undefined);
  const take = (item: UiItem, at: number) => {
    item.done = 1;
    if (at < 0) return;
    item.did ??= min(at);
    const far = km(at);
    if (far !== undefined) item.dk ??= far;
    if (!runs[at].blockId && runs[at].id) item.rid = runs[at].id;
    if (item === first) tied = true;
    runs.splice(at, 1);
  };
  for (const item of items) {
    const at = item.k === "run" ? runs.findIndex((run) => run.blockId === item.u) : -1;
    if (facts.ids.has(item.u) || at >= 0) take(item, at);
  }
  // 걷기 기록은 걷기가 든 훈련(입문의 달리기와 걷기)만 끝낸 것으로 한다(566)
  const plain = runs.findIndex((run) => !run.blockId && (!run.walk || /걷뛰기/.test(first?.id ?? "")));
  // 번호 없는 기록이 끝낸 훈련은 어느 기록인지 적어 둔다(571). 오늘 끝낸 번호로만 남았거나, 분과 거리가 그 기록과 똑같이 저장된 것도 같은 것이다
  if (first && plain >= 0 && !tied && !first.rid && (!kept || (first.did === min(plain) && first.dk === km(plain)))) take(first, plain);
  const gym = items.find((item) => item.k === "str" && !item.sk);
  if (gym && !gym.done && facts.gyms.has(date)) gym.done = 1;
  items.sort((a, b) => Number(!!b.done) - Number(!!a.done));
}

// ── 전체 쓰기 ──
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const bare = (block: UiBlock) => { const { ui, ...rest } = block; return { rest, ui: ui ?? null }; };
const newLine = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `l-${Math.random().toString(36).slice(2, 12)}`);

/**
 * 새 화면의 날들을 블록 줄에 적기. 바뀐 날만 고쳐요. first 는 처음 읽었을 때 모습(그대로면 옛 블록을 건드리지 않아요).
 * 준비 운동, 마무리, 제안, 옛 프로그램 블록은 있던 자리에 그대로 둬요. 바뀐 것이 없으면 null.
 */
export function writeUi(days: Days, d: UiDays, env: PlanEnv, now: number, first: ReadonlyMap<string, string> = new Map()): Days | null {
  const dates = new Set([...days.lines.map((line) => line.date), ...Object.keys(d)]);
  const old = new Map(days.lines.flatMap((line) => line.blocks.map((block) => [block.id, block as UiBlock] as const)));
  const touched = new Map<string, BlockLine[]>();
  for (const date of dates) {
    const want = (d[date] ?? []).filter((item) => !item.lost && !item.pg).map((item) => {
      const was = old.get(item.u);
      if (was && first.get(item.u) === sigOf(item)) return was;
      const next = blockOfItem(item, env);
      if (!was) return next;
      // 이름과 분이 그대로면 옛 블록의 구간과 동작 줄을 살려요(표시만 바뀐 것).
      const keep = was.title === next.title && Math.round(was.min) === next.min && (!was.ui?.id || was.ui.id === next.ui?.id);
      const made: UiBlock = keep ? { ...was, ui: next.ui } : next;
      // 프로그램 머리와 맞추기 칸(고친 때 …)은 이어받아요.
      if (made.ui) for (const key of CARRY) if (was.ui?.[key] !== undefined) made.ui = { ...made.ui, [key]: was.ui[key] };
      return same(bare(was), bare(made)) ? was : made;
    });
    const lines = dayLines(days, date);
    const have = lines.flatMap((line) => line.blocks).filter(shown);
    if (want.length === have.length && want.every((block, at) => block === have[at])) continue;
    // 순서만 다른 것은 새 화면이 끝낸 것을 앞으로 모은 것일 수 있어요: 내용이 모두 그대로면 두기.
    if (want.length === have.length && want.every((block) => have.includes(block)) && !movedByHand(have, want, d[date] ?? [])) continue;
    const ids = new Set(want.map((block) => block.id));
    const next = lines.map((line) => ({ ...line, blocks: [...line.blocks] }));
    const home = new Map<string, number>();
    next.forEach((line, at) => line.blocks.forEach((block) => { if (shown(block)) home.set(block.id, at); }));
    if (next.length > 1) {
      next.forEach((line, at) => { line.blocks = place(line.blocks, want.filter((block) => (home.get(block.id) ?? next.length - 1) === at), ids); });
    } else if (next.length === 1) next[0].blocks = place(next[0].blocks, want, ids);
    else next.push({ id: newLine(), date, slot: null, blocks: want, updatedAt: now });
    touched.set(date, next);
  }
  if (!touched.size) return null;
  const gone = [...days.gone];
  const lines: BlockLine[] = days.lines.filter((line) => !touched.has(line.date));
  for (const next of touched.values()) {
    for (const line of next) {
      const was = days.lines.find((item) => item.id === line.id);
      if (!line.blocks.length) { if (was) gone.push({ id: line.id, at: now }); continue; }
      lines.push(was && same(was.blocks, line.blocks) ? was : { ...line, updatedAt: now });
    }
  }
  return { ...days, lines: stampLines(days.lines, lines, now), gone: gone.slice(-GONE_KEEP), undo: { lines: days.lines, gone: days.gone, at: now, what: "sync" } };
}
/** 끝낸 것 앞으로 모으기 말고 사람이 차례를 바꿨나. */
const movedByHand = (have: readonly Block[], want: readonly Block[], items: readonly UiItem[]) => {
  const left = new Set(items.filter((item) => !item.done).map((item) => item.u));
  return !same(have.filter((block) => left.has(block.id)).map((block) => block.id), want.filter((block) => left.has(block.id)).map((block) => block.id));
};
/** 있던 줄에서 보이는 블록 자리에 새 차례로 넣기(나머지 블록은 제자리). 남으면 마무리 앞에. */
function place(blocks: readonly Block[], want: readonly Block[], ids: ReadonlySet<string>): Block[] {
  const queue = [...want];
  const out: Block[] = [];
  const slots = blocks.filter((block) => shown(block) && ids.has(block.id)).length;
  let used = 0;
  for (const block of blocks) {
    if (!shown(block)) { out.push(block); continue; }
    if (used < slots && ids.has(block.id)) { const next = queue.shift(); if (next) out.push(next); used += 1; }
  }
  if (queue.length) {
    let at = out.length;
    while (at > 0 && out[at - 1].kind === "cooldown") at -= 1;
    out.splice(at, 0, ...queue);
  }
  return out;
}

/** 하나의 지금 모습(바뀌었나 보는 값). */
export const sigOf = (item: UiItem) => JSON.stringify([item.k, item.id, Math.round(item.m), item.n, ...KEEP.map((key) => item[key] ?? null), ...(restOf(item) ? [restOf(item)] : [])]);
export const firstOf = (d: UiDays) => new Map(Object.values(d).flatMap((items) => items.map((item) => [item.u, sigOf(item)] as const)));

// ── 새 프로그램 머리(목표, 요일마다 되는 시간 …)를 다른 기기로 ──
/** 쉬게 할 곳(아픈 곳)은 건강 자료라 블록에 싣지 않아요. 지금 기록과 목표는 그것까지 이어도 될 때(full)만. */
export function programHead(pr: Record<string, unknown>, at: number, full = false): Record<string, unknown> {
  const drop = new Set(["hurt", "ht", "old", "vd0", ...(full ? [] : ["now", "goal", "hk"])]);
  return { ...Object.fromEntries(Object.entries(pr).filter(([key]) => !drop.has(key))), ts: at };
}
/** 마지막 프로그램 블록 하나에 머리를 실어요. 다른 블록에 있던 머리는 떼요. */
export function withHead(days: Days, head: Record<string, unknown> | null, now: number): Days {
  const marked = days.lines.flatMap((line) => (line.blocks as UiBlock[]).filter((block) => block.ui?.pr !== undefined || block.ui?.src === "p").map((block) => ({ date: line.date, block })));
  const last = head ? marked.filter(({ block }) => block.ui?.src === "p").sort((a, b) => (a.date < b.date ? 1 : -1))[0]?.block.id : undefined;
  let changed = false;
  const lines = days.lines.map((line) => {
    let hit = false;
    const blocks = (line.blocks as UiBlock[]).map((block) => {
      if (!block.ui) return block;
      const want = block.id === last ? head : undefined;
      if (same(strip(block.ui.pr), strip(want))) return block;
      hit = true;
      const { pr: _pr, ...ui } = block.ui;
      void _pr;
      return { ...block, ui: want ? { ...ui, pr: want } : ui } as UiBlock;
    });
    if (!hit) return line;
    changed = true;
    return { ...line, blocks, updatedAt: now };
  });
  return changed ? { ...days, lines: stampLines(days.lines, lines, now) } : days;
}
const strip = (head: unknown) => { if (!head || typeof head !== "object") return null; const { ts: _ts, ...rest } = head as Record<string, unknown>; void _ts; return rest; };
export function readHead(days: Pick<Days, "lines">): Record<string, unknown> | null {
  let best: Record<string, unknown> | null = null;
  for (const line of days.lines) for (const block of line.blocks as UiBlock[]) {
    const pr = block.ui?.pr as Record<string, unknown> | undefined;
    if (pr && typeof pr === "object" && typeof pr.start === "string" && (!best || Number(pr.ts) > Number(best.ts))) best = pr;
  }
  return best;
}

/** 새 계획(robom:ui:v1 의 p9)이 시작하는 날. 하고 있거나 기다리는 계획 가운데 가장 이른 날, 없으면 null. df = 고르기 전의 보기 계획. */
export function newPlanFrom(p9: unknown): string | null {
  const plans = (p9 as { L?: { st?: string; df?: unknown; start?: unknown }[] } | null | undefined)?.L;
  if (!Array.isArray(plans)) return null;
  return plans.filter((plan) => plan && (plan.st === "on" || plan.st === "wait") && !plan.df).map((plan) => plan.start).filter((day): day is string => typeof day === "string").sort()[0] ?? null;
}
