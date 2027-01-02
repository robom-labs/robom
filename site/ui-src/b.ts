// 새 화면이 쓰는 사이트 기능 가운데 계획 · 기록 · 로그인 · 달리기(window.RB.b). 모임은 무거워서 부를 때 받아요.
import { onSession, currentSession, forgetThisBrowser, signOut } from "@/lib/auth/session";
import { readDays, subscribeDays, undoDays, writeDays } from "@/lib/blocks/store";
import { needsLogin, saveState, subscribeServerSave } from "@/lib/live/server-save";
import { kindOf, patchRun, readLog, removeRun, subscribeLog } from "@/lib/records/quick";
import { readMe, saveMe, subscribeMe } from "@/lib/me-values";
import { firstOf, markDone, newPlanFrom, programHead, readHead, readUi, sigOf, withHead, writeUi, type DoneFacts, type PlanEnv, type UiDays, type UiItem } from "./b-plan";
import type * as Program from "./b-program";
import { QR_HOME, openToday, packToday, qrId } from "./b-qr";
import { naverUnder } from "./map-nv.js";
import { RB, offer } from "./rb";

const read = (key: string) => { try { return window.localStorage.getItem(key); } catch { return null; } };

/** 서버 시각에 맞춘 지금(lib/blocks/sync 의 syncedNow 와 같은 셈. 그 모듈은 서버 창구까지 끌고 와서 값만 읽어요). */
const syncedNow = () => { try { return Date.now() + (Number((JSON.parse(read("robom:days-sync:v1") ?? "{}") as { off?: unknown } | null)?.off) || 0); } catch { return Date.now(); } };

// ── 오늘 끝낸 것(옛 화면의 robom:today-done:v1. 그 모듈은 동작 자료까지 끌고 와서 같은 모양만 여기 적어요) ──
const DONE_KEY = "robom:today-done:v1";
type DayDone = { date: string; ids: string[]; rest: boolean };
function readDone(today: string): DayDone {
  try {
    const data = JSON.parse(read(DONE_KEY) ?? "null") as Partial<DayDone> | null;
    if (data?.date === today) return { date: today, ids: Array.isArray(data.ids) ? data.ids.filter((id): id is string => typeof id === "string").slice(0, 60) : [], rest: data.rest === true };
  } catch { /* 틀린 값은 빈 날로 */ }
  return { date: today, ids: [], rest: false };
}
function writeDone(done: DayDone) {
  try { window.localStorage.setItem(DONE_KEY, JSON.stringify(done)); window.dispatchEvent(new Event("robom:today-done")); } catch { /* 이번 화면에서만 */ }
}

// ── 계획 ──
let first: ReadonlyMap<string, string> = new Map();
let programFirst = new Map<string, UiItem & { date: string }>();
let writing = false;
/** 내가 마지막으로 적은 때. 되돌리기 칸이 그때 것이면 다른 기기 것이 아니에요. */
let mineAt = 0;
/** 옛 프로그램 다루기. 그 저장이 있을 때만 받아 둬요. */
let prog: typeof Program | null = null;
const PLAN_KEY = "robom:plan:v2";
const loadProgram = async (): Promise<boolean> => {
  if (prog || !read(PLAN_KEY)) return false;
  prog = await import("./b-program");
  return true;
};

const facts = (today: string): DoneFacts => {
  const runs = new Map<string, { id?: string; min: number; km?: number; blockId?: string; walk?: boolean }[]>();
  const gyms = new Set<string>();
  for (const run of readLog()) {
    if (kindOf(run) === "strength") { gyms.add(run.date); continue; }
    runs.set(run.date, [...(runs.get(run.date) ?? []), { id: run.id, min: Math.round(run.sec / 60), km: run.km, ...(kindOf(run) === "walk" ? { walk: true } : {}), ...(run.blockId ? { blockId: run.blockId } : {}) }]);
  }
  return { ids: new Set(readDone(today).ids), runs, gyms };
};

/**
 * 저장된 계획을 새 화면 모양으로. program = 옛 프로그램 머리(있으면).
 * from = 새 계획이 시작하는 날: 그날부터 옛 프로그램의 훈련은 이미 한 것만 보여요(프로그램 저장은 안 건드려서 옛 화면과 새 계획을 멈춘 뒤에는 그대로 나와요).
 */
function loadPlan(env: PlanEnv, today: string, hiddenIds: readonly string[] = [], from: string | null = null): { d: UiDays; program: ReturnType<typeof Program.programInfo> | null; head: Record<string, unknown> | null } {
  const days = readDays();
  const own = readUi(days, env, facts(today));
  first = firstOf(own);
  const stored = prog?.readPlan() ?? null;
  programFirst = new Map();
  if (prog && stored) {
    const ids = new Set(days.lines.flatMap((line) => line.blocks.map((block) => block.id)));
    // 옛 화면에서 직접 넣은 달리기만 프로그램을 가려요. 새 화면에서 더 담은 것은 프로그램과 나란히.
    const ownDays = new Set(days.lines.filter((line) => line.blocks.some((block) => (block.kind === "run" || block.kind === "walk") && !block.suggested && !block.program && !block.ui?.id)).map((line) => line.date));
    const items = prog.programItems(stored, today, env, ids, ownDays, new Set(hiddenIds));
    const f = facts(today);
    for (const [date, all] of Object.entries(items)) {
      markDone(date, all, f);
      const list = from && date >= from ? all.filter((item) => item.done) : all;
      for (const item of list) programFirst.set(item.u, { ...item, date });
      own[date] = [...list, ...(own[date] ?? [])].sort((a, b) => Number(!!b.done) - Number(!!a.done));
    }
  }
  return { d: own, program: prog && stored ? prog.programInfo(stored) : null, head: readHead(days) };
}

export type SaveResult = { ok: boolean; hidden: string[]; /** 프로그램 머리를 고친 때 */ ts: number };
/** 새 화면의 계획을 저장. 바뀐 날만 고쳐요. 옛 프로그램에서 온 것은 고치거나 옮겼을 때만 내 것으로 적어요. */
function savePlan(d: UiDays, env: PlanEnv, today: string, head: Record<string, unknown> | null, hiddenIds: readonly string[] = [], full = false): SaveResult {
  const hidden = new Set(hiddenIds);
  const now = syncedNow();
  const seen = new Set<string>();
  const doneIds: string[] = [];
  const undone: string[] = [];
  let stored = prog?.readPlan() ?? null;
  const planBefore = stored;
  for (const [date, items] of Object.entries(d)) for (const item of items) {
    seen.add(item.u);
    if (date === today && item.u) (item.done ? doneIds : undone).push(item.u);
    const was = programFirst.get(item.u);
    // 옮기거나 뺐다가 되돌린 것: 프로그램에서는 이미 가려졌으니 내 것으로 적어야 다시 열어도 남아요.
    if (!was && item.pg && hidden.has(item.u)) delete item.pg;
    if (!was) continue;
    if (prog && stored && item.k === "run" && was.date === date && !!item.done !== !!was.done) stored = item.done ? prog.markDone(stored, date) : prog.unmark(stored, date);
    // 날짜(date)는 프로그램 쪽에만 붙인 칸이라 견줄 때 빼요. 안 빼면 저장 한 번에 옛 훈련이 모두 고친 것이 돼요.
    const plain = (x: UiItem) => sigOf({ ...x, date: undefined, done: undefined, did: undefined, dk: undefined, rid: undefined } as UiItem);
    if (was.date !== date || plain(was) !== plain(item)) { delete item.pg; hidden.add(item.u); programFirst.delete(item.u); } else if (item.done && item.k === "str") { delete item.pg; hidden.add(item.u); programFirst.delete(item.u); }
  }
  for (const id of programFirst.keys()) if (!seen.has(id)) { hidden.add(id); programFirst.delete(id); }
  const before = readDays();
  let next = writeUi(before, d, env, now, first) ?? before;
  next = withHead(next, head ? programHead(head, now, full) : null, now);
  let ok = true;
  writing = true;
  try {
    if (next !== before) ok = writeDays(next) !== false;
    // 못 적었으면 「저장된 모습」을 그대로 둬요. 다음 저장이 이번에 고친 것까지 다시 적어요.
    if (ok) first = firstOf(d);
    if (prog && stored && stored !== planBefore) ok = prog.writePlan(stored) !== false && ok;
    const done = readDone(today);
    const ids = [...new Set([...done.ids.filter((id) => !undone.includes(id)), ...doneIds])];
    if (ids.length !== done.ids.length || ids.some((id) => !done.ids.includes(id))) writeDone({ ...done, ids });
  } finally { writing = false; }
  if (next !== before) mineAt = next.undo?.at ?? 0;
  return { ok, hidden: [...hidden], ts: Number(readHead(next)?.ts) || 0 };
}

/** 옛 프로그램 끝내기(옛 화면의 [그만두기]와 같은 일). 되돌리기에 쓸 값을 돌려줘요. */
function endProgram(): Program.StoredPlan | null {
  const stored = prog?.readPlan() ?? null;
  programFirst = new Map();
  if (prog && stored) { writing = true; try { prog.clearPlan(); } finally { writing = false; } }
  return stored;
}
function bringProgram(stored: Program.StoredPlan) { writing = true; try { prog?.writePlan(stored); } finally { writing = false; } }

/** 다른 기기에서 받은 것이 내 것을 덮었을 때 되돌리기(되돌린 것도 다른 기기로 이어져요). */
const undoSync = () => { const back = undoDays(readDays(), syncedNow()); return !!back && writeDays(back) !== false; };
const canUndoSync = () => { const undo = readDays().undo; return undo?.what === "sync" && undo.at !== mineAt; };

/** 다른 탭이나 다른 기기에서 계획이 바뀌면 부르기(내가 적은 것은 빼고). */
function onPlan(callback: () => void) {
  const tell = () => { if (!writing) callback(); };
  const other = (event: StorageEvent) => { if (event.key === null || event.key === PLAN_KEY) void loadProgram().then(tell); };
  const here = () => { if (!writing) void loadProgram().then(tell); };
  const off = subscribeDays(tell);
  window.addEventListener("storage", other);
  window.addEventListener("robom:plan", here);
  return () => { off(); window.removeEventListener("storage", other); window.removeEventListener("robom:plan", here); };
}

// ── 로그인 · 이어 보기 ──
export type Who = { status: "guest" | "signup" | "member"; id: string | null; nickname: string | null; region: string | null; provider: string | null; next: string | null; /** 가입 상태를 서버에서 제대로 읽었나. 못 읽으면 덜 마친 것으로 보이니 저절로 보내지 않는다. */ sure?: boolean };
const GUEST: Who = { status: "guest", id: null, nickname: null, region: null, provider: null, next: null };
async function whoAmI(): Promise<Who> {
  try {
    const session = await currentSession();
    if (session.status !== "signed-in" || !session.user) return GUEST;
    const [{ getAuthBackend }, { loadMemberToday }, { memberPageRedirect }] = await Promise.all([import("@/lib/auth/backend"), import("@/lib/auth/data"), import("@/lib/auth/steps")]);
    const backend = await getAuthBackend();
    if (!backend) return GUEST;
    const me = await loadMemberToday(backend);
    const next = me.state.deletionPending ? "/login/?e=deleted" : memberPageRedirect(me.state);
    return { status: next ? "signup" : "member", id: session.user.id, nickname: me.nickname, region: me.regionLabel, provider: session.user.provider ?? null, next, sure: me.sure };
  } catch { return GUEST; }
}

/** 같은 아이디로 이어 보기: 옛 화면과 같은 스위치와 같은 길(components/account/AccountSync). 켜지지 않으면 "local". */
async function startSync(user: string): Promise<"on" | "local"> {
  try {
    const [{ getLiveDb }, save] = await Promise.all([import("@/lib/live/mode"), import("@/lib/live/server-save")]);
    const db = await getLiveDb();
    if (!db) return "local";
    if (!save.SERVER_SAVE_ON || !save.SAME_ID_ON) {
      const { checkAdmin } = await import("@/lib/live/admin");
      const operator = await checkAdmin(db);
      if (!operator && !save.SERVER_SAVE_ON) return "local";
      if (operator) save.setOperatorSave(true);
    }
    const { startAccountSync } = await import("@/components/account/sync-run");
    startAccountSync(db, user);
    return "on";
  } catch { return "local"; }
}

const runner = () => import("@/components/account/sync-run");

// ── 앱에서 달린 기록 받기(앱 안에서만) ──
async function appInbox() {
  const { installAppRecords } = await import("@/lib/records/app-inbox");
  return installAppRecords({ win: window as unknown as Parameters<typeof installAppRecords>[0]["win"] });
}

offer({
  b: {
    plan: { load: loadPlan, from: newPlanFrom, save: savePlan, end: endProgram, bring: bringProgram, on: onPlan, ready: loadProgram, has: () => !!read(PLAN_KEY), undoSync, canUndoSync },
    log: { read: () => readLog(), on: subscribeLog, patch: patchRun, remove: removeRun, kind: kindOf },
    me: { read: readMe, save: saveMe, on: subscribeMe },
    auth: { who: whoAmI,
      /** 로그인한 사람이 바뀌면 그 사람 번호(나갔으면 null). 아직 모를 때는 안 부른다. */
      on: (put: (id: string | null) => void) => onSession((now) => { if (now.status === "signed-in" || now.status === "signed-out") put(now.user?.id ?? null); }), sync: startSync, out: () => signOut("local"), forget: forgetThisBrowser, needsLogin, onSave: subscribeServerSave,
      flush: async () => (saveState() === "local" ? 0 : (await runner()).flushAccount()), syncNow: async () => { if (saveState() !== "local") await (await runner()).syncNow(); } },
    inbox: appInbox,
    under: naverUnder,
    qr: { home: QR_HOME, id: qrId, pack: packToday, open: openToday },
    // 화면 조각: 달리기와 나(real-b-more), 모임(real-b-meet). 쓸 때 받아요.
    more: () => Promise.all([import("./real-b-more.js"), import("./b-more")]),
    meet: () => Promise.all([import("./real-b-meet.js"), import("./b-live")]),
  },
});
// 저장 표시(사실대로): synced 다른 기기에도 있음, sending 보내는 중, offline 이어지면 보냄, local 이 기기에만. 부를 때마다 지금 값.
if ("saveState" in RB) throw new Error("RB.saveState 이 이미 있음");
Object.defineProperty(RB, "saveState", { enumerable: true, get: saveState });
