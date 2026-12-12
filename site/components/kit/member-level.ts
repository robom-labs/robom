"use client";
// 회원 수준 훅: 로그인한 회원일 때만 탭 하나에 한 번 서버에서 fit_level 만 읽어 메모리에 둬요(lib/fit/member-level).
// 기기 저장 칸 새로 없음 · 서버로 보내는 값 0. 손님 · 서버 없는 빌드 · 실패 = 입문(3).
// 깜빡임 막기: 탭에서 처음 뜬 때부터 최대 400ms 만 기다려요(pending). 늦거나 실패면 3 으로 정하고, 이 탭에서는 그대로 3.
import { useEffect, useSyncExternalStore } from "react";
import { useLiveDb } from "@/components/meet/live-db";
import { useSession } from "@/lib/auth/session";
import type { FitLevel } from "@/lib/blocks/types";
import { LEVEL_WAITING, LEVEL_WAIT_MS, levelStep, levelView, pullFitLevel, type LevelEvent, type LevelState } from "@/lib/fit/member-level";

/** 이 탭의 수준 기록 하나(회원 id 마다). userId null = 아직 누군지 모름(세션 불러오는 중). */
type Rec = { id: number; userId: string | null; started: number; state: LevelState; pulling: boolean };

let rec: Rec | null = null;
let lastId = 0;
const subs = new Set<() => void>();
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const snapshot = () => rec;
const serverSnapshot = () => null;

function send(target: Rec, event: LevelEvent) {
  if (!rec || rec.id !== target.id) return;
  const next = levelStep(rec.state, event);
  if (next === rec.state) return;
  rec = { ...rec, state: next };
  for (const fn of subs) fn();
}

/** 이 탭 기록을 잡아요: 처음이거나 다른 회원이면 새로 시작하고 400ms 시계를 걸어요. */
function track(userId: string | null): Rec {
  if (rec && (userId === null || rec.userId === null || rec.userId === userId)) {
    if (userId && !rec.userId) rec = { ...rec, userId };
    return rec;
  }
  lastId += 1;
  const mine: Rec = { id: lastId, userId, started: performance.now(), state: LEVEL_WAITING, pulling: false };
  rec = mine;
  window.setTimeout(() => send(mine, { type: "timeout" }), LEVEL_WAIT_MS);
  for (const fn of subs) fn();
  return mine;
}

export function useMemberLevel(): { level: FitLevel; pending: boolean } {
  const session = useSession();
  const db = useLiveDb();
  const userId = session.status === "signed-in" ? session.user?.id ?? null : null;
  const guest = session.status === "signed-out" || session.status === "unconfigured" || (session.status === "signed-in" && !userId);
  const now = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  useEffect(() => {
    if (guest) {
      // 손님이 되면 기록을 지워요(나중에 로그인하면 그때 새로 400ms).
      rec = null;
      return;
    }
    const mine = track(userId);
    if (!userId || db === undefined || mine.pulling || mine.state.kind !== "waiting") return;
    if (db === null) {
      // 서버 없는 빌드 = 실패와 같음(3).
      send(mine, { type: "failed" });
      return;
    }
    rec = { ...mine, pulling: true };
    pullFitLevel(db).then(
      (result) => send(mine, result.ok ? { type: "got", at: performance.now() - mine.started, level: result.level } : { type: "failed" }),
      () => send(mine, { type: "failed" }),
    );
  }, [guest, userId, db]);
  const state = now && (userId === null || now.userId === null || now.userId === userId) ? now.state : LEVEL_WAITING;
  return levelView(guest ? "guest" : userId ? "member" : "unknown", state);
}
