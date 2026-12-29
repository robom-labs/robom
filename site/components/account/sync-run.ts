"use client";
// 같은 아이디로 이어 보기 돌리기(로그인 뒤에만 불러요 — components/account/AccountSync):
// 화면을 열 때 · 다시 볼 때 · 이 기기에서 바꾼 뒤 잠깐 있다가 달력(runDaysSync)과 나머지(syncDocs)를 맞춰요.
// 실패하면 조용히 기기 것 그대로 두고 다음에 다시 해요.
import { daysSyncWriting, runDaysSync } from "@/components/blocks/use-days-sync";
import { newBase, syncDocs, type DeviceState, type SyncBase } from "@/lib/account-sync/docs";
import { DAYS_EVENT, DAYS_STORAGE_KEY, readDays, subscribeDays } from "@/lib/blocks/store";
import { changedLines, DAYS_SYNC_KEY, readSyncMeta, unsentGone } from "@/lib/blocks/sync";
import type { LiveDb } from "@/lib/live/db";
import { sameIdOn, setAccountSynced, setSyncPhase } from "@/lib/live/server-save";
import { ME_STORAGE_KEY, readMe, saveMe, subscribeMe } from "@/lib/me-values";
import { clearPlan, PLAN_EVENT, PLAN_STORAGE_KEY, readPlan, subscribePlan, writePlan } from "@/lib/plan-store/store";
import { LOG_EVENT, LOG_STORAGE_KEY, readLog, subscribeLog, writeLog } from "@/lib/records/quick";
import { REST_STORAGE_KEY } from "@/lib/records/rest";
import { readSettings, readSettingsRaw, saveSettings, subscribeSettings, TRAIN_WEEK_EVENT, TRAIN_WEEK_KEY } from "@/lib/train-week/settings";

export const DOCS_SYNC_KEY = "robom:days-sync:docs:v1";
/** 바꾸면 1초 안에 보내고, 화면을 보고 있는 동안은 10초마다 바뀐 것만 받아요(말씀 396). 회원이 많아지면 바뀌었다는 신호로 바꿔요. */
const WAIT_MS = 800;
const FOCUS_MS = 1500;
const POLL_MS = 10_000;

const read = (key: string) => { try { return window.localStorage.getItem(key); } catch { return null; } };
const PARTS = [PLAN_STORAGE_KEY, ME_STORAGE_KEY, TRAIN_WEEK_KEY, LOG_STORAGE_KEY] as const;
const look = () => PARTS.map((key) => read(key) ?? "").join("\u0000");

function readBase(user: string): SyncBase | null {
  const raw = read(DOCS_SYNC_KEY);
  if (!raw) return newBase(user);
  try {
    const data = JSON.parse(raw) as Partial<SyncBase> | null;
    if (!data || data.v !== 1 || typeof data.user !== "string") return newBase(user);
    if (data.user !== user) return null;
    return { v: 1, user, since: typeof data.since === "string" ? data.since : null, items: data.items ?? {}, runs: data.runs ?? {}, gone: data.gone ?? {} };
  } catch {
    return newBase(user);
  }
}

/** 이 브라우저에 다른 사람 훈련이 남아 있으면(로그아웃 없이 로그인이 끝난 경우) 새 계정으로 올라가지 않게 먼저 비워요. */
function dropSomeoneElse() {
  for (const key of [...PARTS, DAYS_STORAGE_KEY, DAYS_SYNC_KEY, REST_STORAGE_KEY, DOCS_SYNC_KEY]) { try { window.localStorage.removeItem(key); } catch { /* 저장 막힘 */ } }
  for (const name of [DAYS_EVENT, PLAN_EVENT, LOG_EVENT, TRAIN_WEEK_EVENT]) window.dispatchEvent(new Event(name));
  saveMe({});
}

let runNow: (() => Promise<void>) | null = null;
/** 지금 바로 맞추기(훈련 화면을 열 때). 켜져 있지 않으면 아무것도 안 해요. */
export const syncNow = async () => { await runNow?.(); };
/** 아직 계정에 못 보낸 계획 수(날과 지운 표시). */
export function unsentCount(): number {
  const [days, meta] = [readDays(), readSyncMeta()];
  return changedLines(days, meta).length + unsentGone(days, meta).length;
}
/** 나가기 전에 먼저 보내기. 못 보내고 남은 수를 돌려줘요(0 이면 다 보냄). */
export async function flushAccount(): Promise<number> {
  await syncNow();
  return unsentCount() + (dirtyDocs ? 1 : 0);
}
/** 프로그램 · 기록 · 설정 가운데 바꾼 것이 아직 안 갔나. */
let dirtyDocs = false;

export function startAccountSync(db: LiveDb, user: string): () => void {
  let stopped = false;
  let busy = false;
  let again = false;
  let applying = false;
  let timer = 0;
  let last = 0;
  let expired = false;
  let dirty = false;

  /** 끝까지 맞췄으면 true. */
  async function docs(): Promise<boolean> {
    let base = readBase(user);
    if (!base) { dropSomeoneElse(); base = newBase(user); }
    const before = look();
    const me = readMe();
    const state: DeviceState = { program: readPlan(), race: me.race ?? null, settings: readSettingsRaw() ? readSettings() : null, runs: readLog() };
    const result = await syncDocs(db, state, base);
    if (stopped) return false;
    if (result.status === "guest") { expired = true; return false; }
    // 기다리는 동안 이 기기에서 바뀌었으면 쓰지 않고 한 번 더(바꾼 것이 지워지지 않게).
    if (look() !== before) { again = true; return false; }
    const { apply } = result;
    let ok = true;
    applying = true;
    if (apply.program !== undefined) ok = (apply.program ? writePlan(apply.program) : clearPlan()) && ok;
    if (apply.race !== undefined) ok = saveMe({ ...me, race: apply.race ?? undefined }) && ok;
    if (apply.settings) ok = saveSettings(apply.settings) && ok;
    if (apply.runs) ok = writeLog(apply.runs, window.localStorage) && ok;
    applying = false;
    if (!ok) return false;
    const text = JSON.stringify(result.base);
    if (text !== read(DOCS_SYNC_KEY)) { try { window.localStorage.setItem(DOCS_SYNC_KEY, text); } catch { /* 다음에 처음부터 다시 맞춰요 */ } }
    return result.status === "same" || result.status === "synced";
  }

  let running: Promise<void> = Promise.resolve();
  function run(): Promise<void> {
    window.clearTimeout(timer);
    timer = 0;
    if (stopped) return Promise.resolve();
    if (busy) again = true;
    else running = turn();
    return running;
  }
  async function turn() {
    busy = true;
    last = Date.now();
    try {
      let left = 3;
      do {
        again = false;
        left -= 1;
        expired = false;
        const sending = dirty;
        dirty = false;
        const done = sameIdOn() && await docs();
        const days = stopped ? "local" : await runDaysSync();
        const all = done && (days === "synced" || days === "pulled");
        if (stopped) return;
        if (all && !dirty) dirtyDocs = false;
        else if (!all) dirty = dirty || sending;
        setAccountSynced(all);
        if (!again) setSyncPhase(all ? (dirty ? "sending" : "idle") : expired || days === "guest" ? "login" : "offline");
      } while (again && left > 0 && !stopped);
    } catch { if (!stopped) { setAccountSynced(false); setSyncPhase("offline"); } } finally { busy = false; }
  }

  const soon = () => {
    if (stopped || applying || daysSyncWriting()) return;
    window.clearTimeout(timer);
    dirty = true;
    dirtyDocs = true;
    setSyncPhase("sending");
    timer = window.setTimeout(() => void run(), WAIT_MS);
  };
  const poll = window.setInterval(() => { if (document.visibilityState === "visible" && !busy) void run(); }, POLL_MS);
  const onVisible = () => { if (document.visibilityState === "visible" || timer) void run(); };
  const onFocus = () => { if (Date.now() - last > FOCUS_MS) void run(); };
  const offs = [subscribeDays(soon), subscribePlan(soon), subscribeMe(soon), subscribeSettings(soon), subscribeLog(soon)];
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onFocus);
  window.addEventListener("online", onFocus);
  runNow = run;
  void run();
  return () => {
    stopped = true;
    if (runNow === run) runNow = null;
    window.clearInterval(poll);
    setSyncPhase("idle");
    window.clearTimeout(timer);
    offs.forEach((off) => off());
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onFocus);
    window.removeEventListener("online", onFocus);
  };
}
