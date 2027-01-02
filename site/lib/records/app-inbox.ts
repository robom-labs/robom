// 앱 → 웹 기록 넘기기(⑱-7 · 앱 방 부탁): 앱(타이머 · 워치)이 웹 화면 안에서 window.robomAppRecords(runs) 를 불러 기기 기록에 넣어요.
// 여는 조건은 로그인 넘기기(lib/auth/app-handoff.ts)와 같아요: 앱 UA(RobomApp/<숫자>) + https 이 사이트 주소 + 맨 위 창. postMessage 는 듣지 않아요.
// 받는 칸만 남기고 모르는 칸은 버려요. 심박 · GPS 길(선 · 점 · 위경도)은 들어와도 저장하지 않아요(⑱-4 몸 자료 · 위치는 넘기지 않음).
// 틀린 기록은 그것만 빼고, 돌려주는 값에 넣은 수 · 뺀 수 · 이미 있던 수 · 합쳐진 수를 적어요.
// 앱 쪽 부르는 법(주소가 https://robom.kr/ 일 때만):
//   (window.robomAppRecords ? Promise.resolve() : new Promise(r => addEventListener("robom:app-records-ready", r, { once: true })))
//     .then(() => window.robomAppRecords([{ id, date, km, sec, from: "timer", startAt, elapsedSec, nonstopMin, kind, blockId, feeling }]))
import { handoffAllowed, type HandoffWindow } from "../auth/app-handoff";
import { addDaysIso, todayInKorea } from "../dates";
import { mergeLog } from "./merge";
import { fillRecords, putRecords, readLog, type DeviceRun, type RecordKind } from "./quick";
import { blockResultsOk, type BlockResult } from "./upload";

export const RECORDS_FN = "robomAppRecords";
export const RECORDS_READY_EVENT = "robom:app-records-ready";
/** 한도(lib/blocks/bridge.ts DAY_LIMITS 결): 한 번에 기록 수 · 글자 · 숫자 범위 · 한 화면 부르는 수. */
export const APP_RECORD_LIMITS = { runs: 50, calls: 50, id: 80, km: 300, secMin: 60, secMax: 86_400, nonstopMin: 1440, moves: 60, sets: 20, splits: 300, cadence: [30, 300], elev: [0, 10_000], splitElev: 2000, chars: 200_000 } as const;
/** 기기 기록 id 앞에 붙여 앱 기록끼리 · 웹 기록과 섞이지 않게. 같은 앱 id = 같은 기록. */
export const APP_ID_PREFIX = "app:";

export type AppRecordsFailure = "bad-input" | "too-many" | "too-many-calls" | "unavailable";
export type AppRecordsResult =
  | { ok: true; /** 새로 넣은 수 */ added: number; /** 틀려서 뺀 수 */ rejected: number; /** 이미 있던 수(같은 id) */ duplicate: number; /** 새로 넣은 것 중 다른 기록과 한 카드로 묶인 수 */ merged: number; /** 뺀 기록의 순번(0부터) */ rejectedAt: number[] }
  | { ok: false; reason: AppRecordsFailure };

const ID = /^[A-Za-z0-9_.:-]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const num = (value: unknown, lo: number, hi: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= lo && value <= hi;
const int = (value: unknown, lo: number, hi: number): value is number => num(value, lo, hi) && Number.isInteger(value);
const okId = (value: unknown): value is string => typeof value === "string" && value.length >= 1 && value.length <= APP_RECORD_LIMITS.id && ID.test(value);

/**
 * 앱 기록 하나 검사 → 기기 기록 한 줄. 틀리면 null. 받는 칸만 옮겨 담아요(모르는 칸 · 심박 · GPS 는 버림).
 * today = 한국 날짜. 날짜는 오늘 다음 날까지(앱 · 웹 시계 차이) · 1년 전까지.
 */
export function parseAppRecord(input: unknown, today: string, nowMs: number): DeviceRun | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  if (!okId(raw.id)) return null;
  if (typeof raw.date !== "string" || !DATE.test(raw.date) || Number.isNaN(Date.parse(raw.date)) || raw.date > addDaysIso(today, 1) || raw.date < addDaysIso(today, -366)) return null;
  if (raw.from !== "timer" && raw.from !== "watch") return null;
  if (raw.origin !== undefined && raw.origin !== raw.from) return null;
  const origin = raw.from;
  // 블록 줄 하루(앱 빌드 19): kind "mixed" + blockResults(서버 block_results 와 같은 검사). 다른 종류에 붙어 와도 받아요(거절 뒤 앱이 kind 만 바꿔 다시 보냄).
  let blocks: BlockResult[] | null = null;
  if (raw.blockResults !== undefined) {
    if (!blockResultsOk(raw.blockResults)) return null;
    blocks = raw.blockResults.map(({ id, kind: blockKind, planned_sec, actual_sec, done }) => ({ id, kind: blockKind, planned_sec, actual_sec, done }));
  }
  const sent = raw.kind === undefined ? "run" : raw.kind;
  if (sent === "mixed" && !blocks) return null;
  // 기기 기록 종류는 셋 중 하나: mixed 는 움직인 블록으로(달리기 > 걷기 > 근력). 계정에 올릴 때는 블록 결과로 다시 mixed.
  const kind: RecordKind | null = sent === "mixed" ? (blocks!.some((b) => b.kind === "run") ? "run" : blocks!.some((b) => b.kind === "walk") ? "walk" : "strength") : sent === "run" || sent === "walk" || sent === "strength" ? sent : null;
  if (!kind) return null;
  if (!num(raw.km, 0, APP_RECORD_LIMITS.km)) return null;
  if (!int(raw.sec, APP_RECORD_LIMITS.secMin, APP_RECORD_LIMITS.secMax)) return null;
  if (raw.km > 0 && kind !== "strength" && raw.sec / raw.km < 120) return null; // 1km 2분보다 빠름

  const run: DeviceRun = { id: `${APP_ID_PREFIX}${raw.id}`, date: raw.date, km: Math.round(raw.km * 1000) / 1000, sec: raw.sec, from: raw.from, origin, kind, at: nowMs };
  if (raw.startAt !== undefined) {
    // 2020년부터 지금 + 하루까지(ms)
    if (!int(raw.startAt, Date.UTC(2020, 0, 1), nowMs + 86_400_000)) return null;
    run.startAt = raw.startAt;
  }
  if (raw.elapsedSec !== undefined) {
    if (!int(raw.elapsedSec, raw.sec, APP_RECORD_LIMITS.secMax)) return null;
    run.elapsedSec = raw.elapsedSec;
  }
  if (raw.nonstopMin !== undefined) {
    if (!int(raw.nonstopMin, 0, Math.min(APP_RECORD_LIMITS.nonstopMin, Math.ceil(raw.sec / 60)))) return null;
    run.nonstopMin = raw.nonstopMin;
  }
  if (raw.blockId !== undefined) {
    if (!okId(raw.blockId)) return null;
    run.blockId = raw.blockId;
  }
  if (raw.feeling !== undefined) {
    if (raw.feeling !== "easy" && raw.feeling !== "right" && raw.feeling !== "hard") return null;
    run.feeling = raw.feeling;
  }
  if (raw.strength !== undefined) {
    const s = raw.strength as Record<string, unknown> | null;
    if (kind !== "strength" || !s || typeof s !== "object" || !int(s.moves, 1, APP_RECORD_LIMITS.moves) || !int(s.sets, 1, APP_RECORD_LIMITS.sets)) return null;
    run.strength = { moves: s.moves, sets: s.sets };
  }
  // 운동 값(몸 자료 아님): 발걸음 · 오르막 · 1km 구간
  if (raw.cadence !== undefined && raw.cadence !== null) {
    if (!num(raw.cadence, APP_RECORD_LIMITS.cadence[0], APP_RECORD_LIMITS.cadence[1])) return null;
    run.cadence = Math.round(raw.cadence);
  }
  if (raw.elevGainM !== undefined && raw.elevGainM !== null) {
    if (!num(raw.elevGainM, APP_RECORD_LIMITS.elev[0], APP_RECORD_LIMITS.elev[1])) return null;
    run.elevGainM = Math.round(raw.elevGainM);
  }
  if (raw.splits !== undefined) {
    if (!Array.isArray(raw.splits) || raw.splits.length > APP_RECORD_LIMITS.splits) return null;
    const splits: { sec: number; elev: number }[] = [];
    for (const item of raw.splits) {
      const split = item as Record<string, unknown> | null;
      if (!split || typeof split !== "object" || !num(split.sec, 1, APP_RECORD_LIMITS.secMax) || !num(split.elev ?? 0, -APP_RECORD_LIMITS.splitElev, APP_RECORD_LIMITS.splitElev)) return null;
      splits.push({ sec: split.sec, elev: typeof split.elev === "number" ? split.elev : 0 });
    }
    run.splits = splits;
  }
  if (blocks) run.blockResults = blocks;
  // hrAvg · hrMax · line · points · lat · lon 등은 옮겨 담지 않아요(버림).
  return run;
}

type Store = Pick<Storage, "getItem" | "setItem">;

/** 받은 묶음 → 검사 · 같은 id 한 번 · 저장 · 합치기. */
export function receiveAppRecords(input: unknown, store: Store | null, today: string, nowMs: number): AppRecordsResult {
  if (!Array.isArray(input)) return { ok: false, reason: "bad-input" };
  if (input.length > APP_RECORD_LIMITS.runs) return { ok: false, reason: "too-many" };
  try {
    if (JSON.stringify(input).length > APP_RECORD_LIMITS.chars) return { ok: false, reason: "too-many" };
  } catch {
    return { ok: false, reason: "bad-input" };
  }
  const rejectedAt: number[] = [];
  const good: DeviceRun[] = [];
  const seen = new Set<string>();
  let duplicate = 0;
  input.forEach((item, index) => {
    const run = parseAppRecord(item, today, nowMs);
    if (!run) return void rejectedAt.push(index);
    if (seen.has(run.id)) return void (duplicate += 1);
    seen.add(run.id);
    good.push(run);
  });
  if (!store) return { ok: false, reason: "unavailable" };
  const before = new Set(readLog(store).map((run) => run.id));
  const fresh = good.filter((run) => !before.has(run.id));
  duplicate += good.length - fresh.length;
  if (good.length > fresh.length) fillRecords(good, store);
  const added = fresh.length ? putRecords(fresh, store) : [];
  if (added === null) return { ok: false, reason: "unavailable" };
  const addedSet = new Set(added);
  const merged = mergeLog(readLog(store)).filter((card) => card.merged && ((card.timer && addedSet.has(card.timer.id)) || (card.watch && addedSet.has(card.watch.id)))).length;
  return { ok: true, added: added.length, rejected: rejectedAt.length, duplicate, merged, rejectedAt };
}

export type AppRecordsDeps = {
  win: HandoffWindow;
  store?: Store | null;
  today?: () => string;
  now?: () => number;
  origins?: string[];
};

/** 조건이 맞으면 window.robomAppRecords 를 열고 준비 신호를 보내요. 돌려주는 함수 = 닫기. 안 맞으면 아무것도 안 함. */
export function installAppRecords(deps: AppRecordsDeps): () => void {
  const { win } = deps;
  const place = { userAgent: String(win.navigator?.userAgent ?? ""), origin: String(win.location?.origin ?? ""), isTop: win.top === win };
  if (!handoffAllowed(place, deps.origins) || Object.prototype.hasOwnProperty.call(win, RECORDS_FN)) return () => {};
  const store = (): Store | null => {
    if (deps.store !== undefined) return deps.store;
    try {
      return (win as unknown as { localStorage?: Store }).localStorage ?? null;
    } catch {
      return null;
    }
  };
  let calls = 0;
  const receive = async (input: unknown): Promise<AppRecordsResult> => {
    calls += 1;
    if (calls > APP_RECORD_LIMITS.calls) return { ok: false, reason: "too-many-calls" };
    try {
      const now = deps.now?.() ?? Date.now();
      return receiveAppRecords(input, store(), deps.today?.() ?? todayInKorea(new Date(now)), now);
    } catch {
      return { ok: false, reason: "unavailable" };
    }
  };
  Object.defineProperty(win, RECORDS_FN, { value: receive, configurable: true, enumerable: false, writable: false });
  try { win.dispatchEvent(new Event(RECORDS_READY_EVENT)); } catch { /* 신호를 못 보내도 앱이 함수를 찾을 수 있음 */ }
  return () => { if (win[RECORDS_FN] === receive) delete win[RECORDS_FN]; };
}
