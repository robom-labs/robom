// 같은 아이디로 이어 보기: 프로그램 · 지금 기록과 목표 · 달린 기록을 계정에 두고 다른 기기에서 이어요.
// 달력(날짜마다 담은 훈련)은 lib/blocks/sync 가 하고, 여기는 그 나머지예요. 두 기기가 같은 화면(사이트)을 쓰니 모양은 하나예요.
// 담는 자리 = 이미 있는 sync_items(kind "workout" · id "tw-…"). 한 줄에 16KB 까지라 달린 기록은 달마다 한 줄(넘치면 -2, -3 …).
// 보내지 않는 것: 몸무게 · 나이 · 심박 · 달린 길 · 구간. 프로그램은 만들 때 답만 보내고 받은 기기가 같은 규칙으로 다시 펼쳐요.
import type { LiveDb } from "../live/db";
import { deleteItem, docProblem, jsonbBytes, pullSync, putItem, SYNC_LIMITS, type SyncItem } from "../live/sync-v2";
import { cleanMe, type MeRace } from "../me-values";
import { makePlan, type PlanInput } from "../plan-engine";
import type { StoredPlan } from "../plan-store/store";
import type { DeviceRun } from "../records/quick";
import type { Settings } from "../train-week/settings";
import { mergeRows, pickDoc, stampOf } from "./merge";

type Body = Record<string, unknown>;
type Doc = { id: string; name: string; body: Body };

const PREFIX = "tw-";
export const PROGRAM_ID = "tw-program";
export const RECORD_ID = "tw-record";
const LOG_PREFIX = "tw-log-";
/** 달린 기록 줄 수(서버는 한 사람에 50줄). 넘으면 가장 옛 달은 그 기기에만 있어요. */
export const LOG_ITEMS = 40;
const GONE_PER_MONTH = 60;

/** 이 기기의 값. 없으면 null · 빈 목록. */
export type DeviceState = { program: StoredPlan | null; race: MeRace | null; settings: Settings | null; runs: DeviceRun[] };
/** 지난번 맞춘 모습: since = 서버가 준 때 · items = 줄마다 지문 · runs = 기록마다 지문 · gone = 지운 기록(달마다). */
export type SyncBase = { v: 1; user: string; since: string | null; items: Record<string, string>; runs: Record<string, string>; gone: Record<string, string[]> };
export const newBase = (user: string): SyncBase => ({ v: 1, user, since: null, items: {}, runs: {}, gone: {} });

// ── 기기 값 ↔ 보내는 모양 ──

/** 기기에만 두는 칸(심박 · 길 · 구간 · 오르막). */
const DEVICE_ONLY = ["hrAvg", "hrMax", "line", "splits", "up", "elevGainM"] as const;
export function shareRun(run: DeviceRun): DeviceRun {
  const out = { ...run };
  for (const key of DEVICE_ONLY) delete out[key];
  return out;
}
const printRun = (run: DeviceRun) => stampOf(shareRun(run));
/** 받은 줄에 이 기기가 갖고 있던 심박 · 길 · 구간 · 오르막을 다시 붙여요. */
const withOwn = (run: DeviceRun, own: DeviceRun | undefined): DeviceRun => {
  if (!own || own === run) return run;
  const out = { ...run };
  for (const key of DEVICE_ONLY) if (own[key] !== undefined) Object.assign(out, { [key]: own[key] });
  return out;
};

function programDoc(program: StoredPlan | null): Doc | null {
  if (!program) return null;
  const { id, input, createdAt, marks, changes, checkedUntil, repeated } = program;
  return { id: PROGRAM_ID, name: "프로그램", body: { mode: "run", v: 1, program: { id, input, createdAt, marks, changes, checkedUntil, repeated } } };
}
export function readProgram(body: Body | null): StoredPlan | null {
  const raw = body?.program as Partial<StoredPlan> | undefined;
  if (!raw || typeof raw.id !== "string" || !raw.input) return null;
  const plan = makePlan(raw.input as PlanInput);
  if (!plan.ok) return null;
  return { v: 2, id: raw.id, input: raw.input, plan, createdAt: Number(raw.createdAt) || 0, marks: raw.marks ?? {}, changes: raw.changes ?? [], checkedUntil: raw.checkedUntil ?? null, repeated: raw.repeated ?? [] };
}

/** 한 번도 안 만진 처음 값(settings null)은 "없음"이라 다른 기기 것을 덮지 않아요. */
function recordDoc(state: DeviceState): Doc | null {
  if (!state.race && !state.settings) return null;
  return { id: RECORD_ID, name: "지금 기록과 목표", body: { mode: "run", v: 1, race: state.race, settings: state.settings } };
}

const monthOf = (run: Pick<DeviceRun, "date">) => run.date.slice(0, 7).replace("-", "");
const monthOfItem = (id: string) => id.slice(LOG_PREFIX.length).split("-")[0];

/** 달린 기록 → 달마다 한 줄(넘치면 나눠서). 새 달이 앞. */
export function logDocs(runs: readonly DeviceRun[], gone: Readonly<Record<string, string[]>> = {}): Doc[] {
  const months = new Map<string, DeviceRun[]>();
  for (const run of runs) months.set(monthOf(run), [...(months.get(monthOf(run)) ?? []), shareRun(run)]);
  for (const month of Object.keys(gone)) if (gone[month].length && !months.has(month)) months.set(month, []);
  const out: Doc[] = [];
  for (const month of [...months.keys()].sort().reverse()) {
    const rows = [...(months.get(month) ?? [])].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
    const parts: DeviceRun[][] = [[]];
    const removed = (gone[month] ?? []).slice(-GONE_PER_MONTH);
    let size = 200 + jsonbBytes(removed);
    for (const row of rows) {
      const bytes = jsonbBytes(row) + 2;
      if (size + bytes > SYNC_LIMITS.itemBytes - 200 && parts[parts.length - 1].length) { parts.push([]); size = 200; }
      parts[parts.length - 1].push(row);
      size += bytes;
    }
    parts.forEach((part, index) => out.push({
      id: `${LOG_PREFIX}${month}${index ? `-${index + 1}` : ""}`, name: `기록 ${month.slice(0, 4)}-${month.slice(4)}`,
      body: { mode: "run", v: 1, runs: part, ...(index === 0 && removed.length ? { gone: removed } : {}) },
    }));
  }
  return out.slice(0, LOG_ITEMS);
}

const isRow = (value: unknown): value is DeviceRun => {
  const run = value as DeviceRun | null;
  return !!run && typeof run === "object" && typeof run.id === "string" && typeof run.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(run.date) && typeof run.km === "number" && typeof run.sec === "number" && typeof run.at === "number";
};

function docsOf(state: DeviceState, gone: Readonly<Record<string, string[]>>): Doc[] {
  return [programDoc(state.program), recordDoc(state), ...logDocs(state.runs, gone)].filter((doc): doc is Doc => doc !== null);
}

/** 전에 맞췄는데 이 기기에서 없어진 기록 = 지운 것. 달마다 모아요. 되돌리기로 다시 생긴 기록은 빼요. */
function goneRuns(have: ReadonlySet<string>, base: SyncBase): Record<string, string[]> {
  const out: Record<string, string[]> = Object.fromEntries(Object.entries(base.gone).map(([month, ids]) => [month, ids.filter((id) => !have.has(id))]));
  for (const key of Object.keys(base.runs)) {
    const [id, month] = [key.slice(7), key.slice(0, 6)];
    if (!have.has(id) && !(out[month] ??= []).includes(id)) out[month].push(id);
  }
  return out;
}
const runBase = (runs: readonly DeviceRun[]) => Object.fromEntries(runs.map((run) => [`${monthOf(run)}:${run.id}`, printRun(run)]));

// ── 한 번 맞추기 ──

export type SyncOutcome = {
  status: "same" | "synced" | "partial" | "guest" | "error";
  base: SyncBase;
  /** 이 기기에 써야 할 것(없으면 그대로). program 이 null 이면 다른 기기에서 그만둔 것. */
  apply: { program?: StoredPlan | null; race?: MeRace | null; settings?: Partial<Settings>; runs?: DeviceRun[] };
};
const GUEST = new Set(["AUTH_REQUIRED", "NOT_SIGNED_IN"]);
const ours = (item: SyncItem) => item.kind === "workout" && item.id.startsWith(PREFIX);

export async function syncDocs(db: LiveDb, state: DeviceState, base: SyncBase): Promise<SyncOutcome> {
  const fail = (code: string): SyncOutcome => ({ status: GUEST.has(code) ? "guest" : "error", base, apply: {} });
  const first = await pullSync(db, base.since);
  if (!first.ok) return fail(first.error.code);
  let since = first.data.nextSince || base.since;
  // 먼저 · 나중은 서버 시각으로만 봐요(폰 · PC 시계가 달라도 나중 것이 남게).
  const now = Date.parse(first.data.now) || Date.now();
  const changed = first.data.items.filter(ours).some((item) => (item.deleted ? base.items[item.id] !== undefined : stampOf(item.body) !== base.items[item.id]));

  let target = state;
  const have = new Set(state.runs.map((run) => run.id));
  let gone = goneRuns(have, base);
  const apply: SyncOutcome["apply"] = {};
  /** 계정에 지금 있는 줄의 지문. */
  let there: Record<string, string> = base.items;

  if (changed) {
    const all = base.since === null ? first : await pullSync(db, null);
    if (!all.ok) return fail(all.error.code);
    since = all.data.nextSince || since;
    const items = all.data.items.filter((item) => ours(item) && !item.deleted);
    there = Object.fromEntries(items.map((item) => [item.id, stampOf(item.body)]));
    const bodyOf = (id: string) => items.find((item) => item.id === id)?.body ?? null;
    const fresh = base.since === null;
    target = { ...state };

    // 이 화면이 못 읽는 프로그램은 건드리지도 지우지도 않아요.
    // 프로그램: 처음 맞추는 기기에 둘 다 있으면 나중에 만든 것.
    const program = readProgram(bodyOf(PROGRAM_ID));
    const mineText = state.program ? stampOf(programDoc(state.program)?.body) : null;
    if (!program) delete there[PROGRAM_ID];
    const theirs = there[PROGRAM_ID] ?? null;
    let choice = pickDoc(mineText, theirs, fresh ? undefined : base.items[PROGRAM_ID] ?? "");
    if (fresh && choice === "take" && state.program && program && state.program.createdAt > program.createdAt) choice = "send";
    if (choice === "take" && (program || !bodyOf(PROGRAM_ID))) { target.program = program; apply.program = program; }

    const record = bodyOf(RECORD_ID);
    const mineRecord = recordDoc(state);
    if (record && pickDoc(mineRecord ? stampOf(mineRecord.body) : null, there[RECORD_ID] ?? null, fresh || !mineRecord ? undefined : base.items[RECORD_ID] ?? "") === "take") {
      const race = cleanMe({ race: record.race }).race ?? null;
      const settings = record.settings && typeof record.settings === "object" ? (record.settings as Settings) : null;
      target.race = race;
      target.settings = settings ?? state.settings;
      apply.race = race;
      if (settings) apply.settings = settings;
    }

    const logItems = items.filter((item) => item.id.startsWith(LOG_PREFIX));
    const rows = logItems.flatMap((item) => (Array.isArray(item.body.runs) ? item.body.runs.filter(isRow) : []));
    const goneThere = new Map(logItems.flatMap((item) => (Array.isArray(item.body.gone) ? item.body.gone : []).filter((id): id is string => typeof id === "string").map((id) => [id, monthOfItem(item.id)] as const)));
    const knewGone = new Set(Object.values(base.gone).flat());
    // 다른 기기에서 되살린 기록: 지운 목록에서 빼요.
    const back = new Set(rows.map((run) => run.id).filter((id) => knewGone.has(id) && !goneThere.has(id)));
    gone = Object.fromEntries(Object.entries(gone).map(([month, ids]) => [month, ids.filter((id) => !back.has(id))]));
    for (const [id, month] of goneThere) if (!(knewGone.has(id) && have.has(id)) && !(gone[month] ??= []).includes(id)) gone[month].push(id);
    const removed = new Set(Object.values(gone).flat());
    const local = state.runs.filter((run) => !removed.has(run.id));
    const known = Object.fromEntries(Object.entries(base.runs).map(([key, print]) => [key.slice(7), print]));
    const merged = mergeRows(local, rows.filter((run) => !removed.has(run.id)), known, printRun);
    if (merged.toDevice || local.length !== state.runs.length) {
      const own = new Map(state.runs.map((run) => [run.id, run]));
      target.runs = merged.rows.map((run) => withOwn(run, own.get(run.id)));
      apply.runs = target.runs;
    }
  }

  // 보낼 것: 지금 모습과 계정의 지문이 다른 줄.
  gone = Object.fromEntries(Object.entries(gone).filter(([, ids]) => ids.length).map(([month, ids]) => [month, ids.slice(-GONE_PER_MONTH)]));
  const want = docsOf(target, gone);
  const items: Record<string, string> = { ...there };
  let missed = false;
  let sent = 0;
  for (const doc of want) {
    const print = stampOf(doc.body);
    if (items[doc.id] === print) continue;
    if (docProblem(doc.body, SYNC_LIMITS.itemBytes, SYNC_LIMITS.maxDepth)) { missed = true; continue; }
    const put = await putItem(db, { kind: "workout", id: doc.id, name: doc.name, body: doc.body, updatedAt: now });
    if (!put.ok) return { status: GUEST.has(put.error.code) ? "guest" : "error", base: changed || sent ? { ...base, items, since: base.since } : base, apply };
    if (put.data.applied) { items[doc.id] = print; sent += 1; } else missed = true;
  }
  const keep = new Set(want.map((doc) => doc.id));
  for (const id of Object.keys(there)) {
    // 기록과 목표는 지우지 않아요(다른 기기 것을 다음에 받아요). 이 화면이 모르는 줄도 그대로 둬요.
    if (keep.has(id) || id === RECORD_ID || !(id === PROGRAM_ID || id.startsWith(LOG_PREFIX))) continue;
    const gonePut = await deleteItem(db, "workout", id, now);
    if (gonePut.ok && gonePut.data.applied) { delete items[id]; sent += 1; } else missed = true;
  }
  return {
    status: missed ? "partial" : sent || changed ? "synced" : "same",
    base: { v: 1, user: base.user, since, items, runs: runBase(target.runs), gone },
    apply,
  };
}
