// 손님 것 옮기기(MASTER_PLAN_V2 3-3 "손님 것은 기기에 저장, 로그인하면 '계정으로 옮길까요?' 한 번").
// 여기는 "물어볼지 · 무엇을 옮길지"만 정해요. 실제로 올리는 일(서버 저장)은 13번이 열리면 화면 쪽에서 해요.
import type { StoredPlan } from "./store";

export const GUEST_MOVE_KEY = "robom:guest-move:v1";

export type GuestThings = {
  /** 계정에 안 올린 기기 플랜이 있는지 */
  plan: boolean;
  /** 계정에 안 올린 기기 기록 수 */
  runs: number;
};

/** 기기에 있는, 아직 계정에 없는 것. */
export function guestThings(plan: StoredPlan | null, runs: readonly { serverId?: string }[]): GuestThings {
  return { plan: !!plan && !plan.serverId, runs: runs.filter((run) => !run.serverId).length };
}

type Store = Pick<Storage, "getItem" | "setItem">;
type Asked = { users: Record<string, { at: number; answer: "moved" | "later" | "no" }> };

function readAsked(store: Store | null): Asked {
  try {
    const data = JSON.parse(store?.getItem(GUEST_MOVE_KEY) ?? "null") as Asked | null;
    return data && typeof data === "object" && data.users && typeof data.users === "object" ? data : { users: {} };
  } catch {
    return { users: {} };
  }
}

export type MoveAsk =
  /** 물어보지 않아요(옮길 것이 없거나 이미 답함) */
  | { ask: false }
  /** 한 번 물어봐요. planClash = 계정에도 플랜이 있어서 어느 것을 쓸지 골라야 해요 */
  | { ask: true; things: GuestThings; planClash: boolean };

/**
 * 로그인한 직후 한 번 부르기. 이 계정에 이미 답했으면(옮김 · 아니요) 다시 묻지 않아요.
 * "나중에"는 7일 뒤에 한 번 더 물어요.
 */
export function moveAsk(things: GuestThings, userId: string, accountHasPlan: boolean, store: Store | null, now = Date.now()): MoveAsk {
  if (!userId || (!things.plan && things.runs === 0)) return { ask: false };
  const before = readAsked(store).users[userId];
  if (before && (before.answer !== "later" || now - before.at < 7 * 86_400_000)) return { ask: false };
  return { ask: true, things, planClash: things.plan && accountHasPlan };
}

/** 답을 적어 둬요. 저장이 안 되면 false. */
export function answerMove(userId: string, answer: "moved" | "later" | "no", store: Store | null, now = Date.now()) {
  if (!store || !userId) return false;
  try {
    const asked = readAsked(store);
    asked.users[userId] = { at: now, answer };
    store.setItem(GUEST_MOVE_KEY, JSON.stringify(asked));
    return true;
  } catch {
    return false;
  }
}

/** 올리고 난 뒤: 기기 플랜에 서버 id 를 적어요(다시 올리지 않게). */
export const planSynced = (stored: StoredPlan, serverId: string): StoredPlan => ({ ...stored, serverId });
