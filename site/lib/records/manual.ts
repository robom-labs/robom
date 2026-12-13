// 수기 기록(⑱-7): [+ 기록] 달리기 · 걷기 · 근력 → 날짜 · 시간 · 거리(선택, [몇 바퀴]) · 느낌.
// 훈련 카드 [했어요] 한 번 = 계획 블록에서 값을 채운 칸(고칠 수 있음) → 같은 검사 → 기기 저장.
import type { Block, Feel } from "../blocks/types";
import { paceOf, type PaceSet } from "../plan-engine/paces";
import { flatten } from "../plan-engine/steps";
import { fail, ok, type Result } from "../tools-engine/result";
import { addRecord, parseDuration, parseKm, QUICK_ERROR, type DeviceRun, type RecordKind } from "./quick";

/** 트랙 한 바퀴(m). */
export const LAP_M = 400;

export const MANUAL_ERROR = {
  ...QUICK_ERROR,
  kind: "달리기 · 걷기 · 근력 가운데 하나를 골라 주세요.",
  laps: "바퀴 수를 1부터 250까지 숫자로 적어 주세요.",
  both: "거리와 바퀴 가운데 하나만 적어 주세요.",
  walkFast: "걷기로 1km에 5분보다 빨라요. 달리기로 적거나 다시 봐 주세요.",
  walkSlow: "걷기로 1km에 40분보다 느려요. 거리와 시간을 다시 봐 주세요.",
  moves: "동작 수를 1부터 60까지 적어 주세요.",
  sets: "세트 수를 1부터 20까지 적어 주세요.",
  strengthTime: "근력은 1분부터 300분까지 적을 수 있어요.",
} as const;

/** 칸에 적힌 글자 그대로(화면 입력 · [했어요] 채움이 같은 모양). */
export type ManualForm = {
  kind: RecordKind;
  date: string;
  /** 시간: "28:30" · "40" · "1:02:30" (근력은 분) */
  time: string;
  /** 거리(선택) */
  km?: string;
  /** [몇 바퀴](선택) — 400m × N */
  laps?: string;
  feel?: Feel | null;
  /** 근력만 */
  moves?: string;
  sets?: string;
  /** [했어요]로 채운 블록 */
  blockId?: string;
};

export type ManualEntry = {
  kind: RecordKind;
  date: string;
  sec: number;
  /** 거리를 안 적었으면 0 */
  km: number;
  laps: number | null;
  paceSec: number | null;
  feel: Feel | null;
  strength: { moves: number; sets: number } | null;
  blockId: string | null;
};

const intIn = (text: string | undefined, lo: number, hi: number) => {
  const clean = (text ?? "").trim();
  if (!/^\d{1,4}$/.test(clean)) return null;
  const n = Number(clean);
  return n >= lo && n <= hi ? n : null;
};
const isFeel = (value: unknown): value is Feel => value === "easy" || value === "right" || value === "hard";

/** 적은 값 검사. 틀리면 오류 한 줄. */
export function manualEntry(form: ManualForm, today: string): Result<ManualEntry> {
  if (form.kind !== "run" && form.kind !== "walk" && form.kind !== "strength") return fail(MANUAL_ERROR.kind);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || Number.isNaN(Date.parse(form.date)) || form.date > today) return fail(MANUAL_ERROR.date);
  const feel = isFeel(form.feel) ? form.feel : null;
  const blockId = form.blockId ?? null;
  const sec = parseDuration(form.time);
  if (sec === null) return fail(MANUAL_ERROR.time);

  if (form.kind === "strength") {
    if (sec < 60 || sec > 300 * 60) return fail(MANUAL_ERROR.strengthTime);
    const moves = intIn(form.moves, 1, 60);
    if (moves === null) return fail(MANUAL_ERROR.moves);
    const sets = intIn(form.sets, 1, 20);
    if (sets === null) return fail(MANUAL_ERROR.sets);
    return ok({ kind: form.kind, date: form.date, sec, km: 0, laps: null, paceSec: null, feel, strength: { moves, sets }, blockId });
  }

  if (sec < 60 || sec > 86_400) return fail(MANUAL_ERROR.timeRange);
  const kmText = (form.km ?? "").trim();
  const lapText = (form.laps ?? "").trim();
  if (kmText && lapText) return fail(MANUAL_ERROR.both);
  let km = 0;
  let laps: number | null = null;
  if (lapText) {
    laps = intIn(lapText, 1, 250);
    if (laps === null) return fail(MANUAL_ERROR.laps);
    km = (laps * LAP_M) / 1000;
  } else if (kmText) {
    const parsed = parseKm(kmText);
    if (parsed === null) return fail(MANUAL_ERROR.km);
    if (parsed < 0.1 || parsed > 300) return fail(MANUAL_ERROR.kmRange);
    km = parsed;
  }
  let paceSec: number | null = null;
  if (km > 0) {
    const pace = sec / km;
    if (form.kind === "run" && pace < 120) return fail(MANUAL_ERROR.fast);
    if (form.kind === "run" && pace > 1800) return fail(MANUAL_ERROR.slow);
    if (form.kind === "walk" && pace < 300) return fail(MANUAL_ERROR.walkFast);
    if (form.kind === "walk" && pace > 2400) return fail(MANUAL_ERROR.walkSlow);
    paceSec = Math.round(pace);
  }
  return ok({ kind: form.kind, date: form.date, sec, km, laps, paceSec, feel, strength: null, blockId });
}

const clock = (sec: number) => {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
};

/** 블록 종류 → 기록 종류. 준비 · 드릴 · 마무리도 몸 운동이라 근력 칸으로 적어요. 쉬기는 기록이 아니에요(null). */
export function recordKindOf(block: Pick<Block, "kind">): RecordKind | null {
  if (block.kind === "run" || block.kind === "walk") return block.kind;
  if (block.kind === "rest") return null;
  return "strength";
}

/**
 * [했어요] 한 번: 계획 블록의 값으로 칸을 채워요(고칠 수 있게 글자로). paces 를 주면 구간 배열로 시간 · 거리를 계산하고,
 * 없으면 블록의 분만 채워요(거리는 비움). 쉬기 블록은 null.
 */
export function formFromBlock(block: Block, date: string, paces: PaceSet | null = null): ManualForm | null {
  const kind = recordKindOf(block);
  if (!kind) return null;
  if (kind === "strength") {
    const moves = block.moves ?? [];
    const sets = moves.reduce((max, move) => Math.max(max, move.sets), 0);
    return { kind, date, time: String(Math.max(1, Math.round(block.min))), moves: moves.length ? String(moves.length) : "", sets: sets ? String(sets) : "", blockId: block.id };
  }
  let sec = Math.round(block.min * 60);
  let km = "";
  if (paces && block.workout?.steps.length) {
    const flat = flatten(block.workout.steps, paceOf(paces));
    const planSec = flat.reduce((sum, item) => sum + item.sec, 0);
    const planM = flat.reduce((sum, item) => sum + item.m, 0);
    if (planSec > 0) sec = Math.round(planSec);
    if (planM > 0) km = (Math.round(planM / 10) / 100).toString();
  }
  return { kind, date, time: clock(sec), km, blockId: block.id };
}

/** 검사를 지난 값 → 기기 기록 한 줄. */
export function recordFromEntry(entry: ManualEntry): Omit<DeviceRun, "id" | "at"> {
  return {
    date: entry.date,
    km: entry.km,
    sec: entry.sec,
    from: "quick",
    origin: "manual",
    kind: entry.kind,
    ...(entry.blockId ? { blockId: entry.blockId } : {}),
    ...(entry.laps ? { laps: entry.laps } : {}),
    ...(entry.feel ? { feeling: entry.feel } : {}),
    ...(entry.strength ? { strength: entry.strength } : {}),
    // 손으로 적은 달리기는 그 시간을 이어 달렸다고 봐요(첫걸음 수준 계산).
    ...(entry.kind === "run" ? { nonstopMin: Math.floor(entry.sec / 60) } : {}),
  };
}

type Store = Pick<Storage, "getItem" | "setItem">;

/** 검사 + 저장. 틀리면 오류 한 줄, 저장 공간이 막히면 오류 한 줄. */
export function addManual(form: ManualForm, today: string, store?: Store | null, now = Date.now()): Result<{ run: DeviceRun }> {
  const checked = manualEntry(form, today);
  if (!checked.ok) return checked;
  const saved = addRecord(recordFromEntry(checked), store, now);
  return saved ? ok({ run: saved }) : fail(MANUAL_SAVE_ERROR);
}

export const MANUAL_SAVE_ERROR = "이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.";
