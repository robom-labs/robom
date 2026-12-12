"use client";
// 게시판 화면 공통: 서버 창구 + 스위치(사이트 설정 · board.enabled) + 나(로그인 · 가입 마침).
// 스위치를 한 번만 묻도록 쪽 안에서 같은 약속을 나눠 쓴다(모임 3칸 · 목록 · 글 · 글쓰기).
import { useEffect, useState } from "react";
import { useMemberView } from "@/components/auth/member";
import { useLiveDb } from "@/components/meet/live-db";
import { useSession } from "@/lib/auth/session";
import { boardCats, boardCertEnabled, boardOn, type BoardCategory } from "@/lib/live/board";
import { setBoardServerOn } from "@/lib/live/board-site";
import type { LiveDb } from "@/lib/live/db";

let asked: { db: LiveDb; on: Promise<boolean> } | null = null;
function askOn(db: LiveDb) {
  if (!asked || asked.db !== db) asked = { db, on: boardOn(db).then((on) => { setBoardServerOn(on); return on; }) };
  return asked.on;
}

export type BoardSwitch = "loading" | "off" | "on";

/** 게시판 스위치: 확인 중 · 꺼짐(사이트 설정 · 서버 스위치 · 창구 없음) · 켜짐. */
export function useBoardSwitch(): { state: BoardSwitch; db: LiveDb | null } {
  const db = useLiveDb();
  const [on, setOn] = useState<{ db: LiveDb; on: boolean } | null>(null);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    void askOn(db).then((value) => { if (alive) setOn({ db, on: value }); });
    return () => { alive = false; };
  }, [db]);
  if (db === undefined) return { state: "loading", db: null };
  if (db === null) return { state: "off", db: null };
  if (!on || on.db !== db) return { state: "loading", db };
  return { state: on.on ? "on" : "off", db };
}

export type BoardMe = { status: "loading" } | { status: "guest" } | { status: "incomplete"; redirect: string } | { status: "member"; id: string };

/** 나: 손님(읽기만) · 가입 덜 마침 · 회원(쓰기 · 추천 · 댓글). */
export function useBoardMe(): BoardMe {
  const view = useMemberView();
  const session = useSession();
  if (view.status === "loading") return { status: "loading" };
  if (view.status === "guest") return { status: "guest" };
  if (view.status === "incomplete") return { status: "incomplete", redirect: view.redirect };
  return session.user ? { status: "member", id: session.user.id } : { status: "guest" };
}

// ⑳ 말머리 목록(서버 board_categories — 러닝인증은 board.cert.enabled 켜짐일 때만). 쪽 안에서 한 번만 묻는다.
let catsAsked: { db: LiveDb; cats: Promise<BoardCategory[] | null> } | null = null;
function askCats(db: LiveDb) {
  if (!catsAsked || catsAsked.db !== db) catsAsked = { db, cats: boardCats(db) };
  return catsAsked.cats;
}
/** 서버 말머리 목록: undefined = 묻는 중 · null = 목록 없음(인증 서버 전 · 오류 → 말머리 5) · 목록. */
export function useBoardCats(db: LiveDb | null): BoardCategory[] | null | undefined {
  const [got, setGot] = useState<{ db: LiveDb; cats: BoardCategory[] | null } | null>(null);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    void askCats(db).then((cats) => { if (alive) setGot({ db, cats }); });
    return () => { alive = false; };
  }, [db]);
  if (!db) return null;
  return got && got.db === db ? got.cats : undefined;
}

// ⑳ 길 스위치(board.cert.route · 손님도 읽음). 손님의 [가입하고 보기] 자리는 이것이 켜졌을 때만. 쪽 안에서 한 번만 묻는다.
let routeAsked: { db: LiveDb; on: Promise<boolean> } | null = null;
function askRoute(db: LiveDb) {
  if (!routeAsked || routeAsked.db !== db) routeAsked = { db, on: boardCertEnabled(db).then((result) => result.ok && result.data.route, () => false) };
  return routeAsked.on;
}
/** 길 스위치: 묻는 중 · 오류 = false(잠김 자리 없음). */
export function useCertRouteOn(db: LiveDb | null): boolean {
  const [got, setGot] = useState<{ db: LiveDb; on: boolean } | null>(null);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    void askRoute(db).then((on) => { if (alive) setGot({ db, on }); });
    return () => { alive = false; };
  }, [db]);
  return Boolean(db && got && got.db === db && got.on);
}
