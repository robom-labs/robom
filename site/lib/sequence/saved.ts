// 멈춘 자리 기기 저장(robom:seq:v1) · 이어 하기 카드 · 날 바뀜(⑱-16 "멈춤 · 나중에 이어 하기").
// 앱이 꺼지거나 전화로 끊겨도 마지막 저장 때까지 센 자리에서 멈춘 것으로 되살려요.
import { BLOCK_KINDS, type BlockKind } from "../blocks/types";
import { secLeft, step, type SeqState } from "./machine";

export const SEQ_STORAGE_KEY = "robom:seq:v1";
export const SEQ_EVENT = "robom:seq";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
const emit = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SEQ_EVENT));
};

/** 저장할 모습: now 까지 센 뒤의 상태. 끝난 것은 저장하지 않아요(기록으로 넘어감). */
export function saveSeq(state: SeqState, now: number, store: Store | null = browserStore()) {
  if (!store || state.status === "done" || state.status === "ready") return false;
  const counted = state.status === "block" || state.status === "gap" ? step(state, { type: "tick", now }).state : state;
  try {
    store.setItem(SEQ_STORAGE_KEY, JSON.stringify({ ...counted, updatedAt: now }));
    emit();
    return true;
  } catch {
    return false;
  }
}

export function clearSeq(store: Store | null = browserStore()) {
  if (!store) return false;
  try {
    store.removeItem(SEQ_STORAGE_KEY);
    emit();
    return true;
  } catch {
    return false;
  }
}

const isPhase = (value: unknown) => {
  if (!value || typeof value !== "object") return false;
  const phase = value as Record<string, unknown>;
  return (phase.type === "work" || phase.type === "rest") && typeof phase.name === "string" && typeof phase.sec === "number" && phase.sec >= 1;
};

/**
 * 저장된 글자 → 상태. 가는 중(블록 · 창)으로 저장됐으면 저장한 때(updatedAt)에 멈춘 것으로 바꿔요(끊김 = 저절로 멈춤).
 * 모양이 틀리면 null.
 */
export function parseSeq(raw: string | null): SeqState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as SeqState | null;
    if (!data || data.v !== 1 || typeof data.id !== "string" || !Array.isArray(data.blocks) || !Array.isArray(data.runs) || data.blocks.length !== data.runs.length) return null;
    if (!data.blocks.every((block) => block && typeof block.id === "string" && BLOCK_KINDS.includes(block.kind as BlockKind) && Array.isArray(block.phases) && block.phases.length > 0 && block.phases.every(isPhase))) return null;
    if (!["block", "gap", "paused"].includes(data.status) || typeof data.updatedAt !== "number" || typeof data.day !== "string") return null;
    if (data.status !== "paused" && data.status !== "gap" && !(data.at >= 0 && data.at < data.blocks.length)) return null;
    if (data.status === "block") return { ...data, status: "paused", mark: null, metro: false, paused: { from: "block", by: "interrupt", at: data.updatedAt, gapLeftMs: null, restLeftMs: null } };
    if (data.status === "gap") {
      const gap = data.gap;
      if (!gap) return null;
      return { ...data, status: "paused", paused: { from: "gap", by: "interrupt", at: data.updatedAt, gapLeftMs: gap.until === null ? null : Math.max(0, gap.until - data.updatedAt), restLeftMs: gap.restUntil === null ? null : Math.max(0, gap.restUntil - data.updatedAt) } };
    }
    return data.paused ? data : null;
  } catch {
    return null;
  }
}

export const readSeq = (store: Store | null = browserStore()) => parseSeq(store?.getItem(SEQ_STORAGE_KEY) ?? null);

/** 끊김(전화 · 알림 · 화면 숨김)으로 멈춘 것이면 돌아왔을 때 저절로 이어요. 내가 누른 멈춤은 그대로. */
export const shouldAutoResume = (state: SeqState) => state.status === "paused" && state.paused?.by === "interrupt";

/** 날이 바뀌었으면 [이어 하기] / [여기까지 저장] 둘 중 고르게. */
export const needsDayChoice = (state: SeqState, today: string) => state.status === "paused" && state.day !== today;

/** [이어 하기](날이 바뀐 뒤 포함): 오늘로 옮기고 이어 가요. 기록 날짜는 처음 시작한 날 그대로. */
export function continueToday(state: SeqState, today: string, now: number) {
  return step({ ...state, day: today }, { type: "resume", now });
}

/** [여기까지 저장]: 한 것만 남기고 끝. 안 한 블록은 표시 없이 빠져요. */
export const stopHere = (state: SeqState, now: number) => step(state, { type: "stop", now });

/** 오늘 화면 맨 위 "이어 하기" 카드. */
export function resumeCard(state: SeqState) {
  const left = state.runs.map((run, index) => ({ run, block: state.blocks[index], index })).filter(({ run, index }) => run.state === "todo" || (index === state.at && run.state === "now"));
  const current = state.at >= 0 && state.paused?.from === "block" ? state.blocks[state.at] : null;
  const phase = current?.phases[state.phase] ?? null;
  return {
    title: state.title,
    blocksLeft: left.map(({ block }) => ({ id: block.id, kind: block.kind, title: block.title, min: block.min })),
    minLeft: Math.ceil(secLeft(state) / 60 - 1e-9),
    at: current && phase ? { title: current.title, kind: current.kind, phase: phase.name, phaseIndex: state.phase, sec: Math.floor(state.phaseSec) } : null,
    day: state.day,
  };
}

/** 이어 하기 상태가 바뀔 때(다른 탭 포함). */
export function subscribeSeq(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SEQ_STORAGE_KEY) callback();
  };
  window.addEventListener(SEQ_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SEQ_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}
