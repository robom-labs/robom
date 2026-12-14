"use client";
// 회원 화면 상태 하나(R5 §4-7): 손님(미리 보기) · 회원(내 자료) · 가입 덜 마침(빠진 단계로). 여러 부품이 같이 쓰므로 한 번만 불러온다.
import { useEffect, useState } from "react";
import { getAuthBackend, loadMemberToday, memberPageRedirect, signupComplete, type MemberToday } from "@/lib/auth";
import { useSession } from "@/lib/auth/session";

export type MemberView =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "incomplete"; redirect: string }
  | { status: "member"; data: MemberToday };

let pending: Promise<MemberToday | null> | null = null;
let pendingFor: string | null = null;
/** 한 번 받은 결과. 새로 붙는 부품(MemberGate 가 회원 칸으로 바꾸며 다시 그린 화면)이 첫 그림부터 같은 값을 쓰게 —
 *  부품마다 "확인 중"부터 다시 시작하면 그 한 틈에 손님 칸(오늘 동네 고르기 등)이 떴다 사라지며 아래를 민다(오늘 2차 CLS). */
let settled: { userId: string; view: MemberView } | null = null;

function load(userId: string) {
  if (!pending || pendingFor !== userId) {
    pendingFor = userId;
    pending = getAuthBackend().then((backend) => (backend ? loadMemberToday(backend) : null)).catch(() => null);
  }
  return pending;
}

export function useMemberView(): MemberView {
  const session = useSession();
  const userId = session.status === "signed-in" ? session.user?.id ?? null : null;
  const [loaded, setLoaded] = useState<{ userId: string; view: MemberView } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    void load(userId).then((data) => {
      let view: MemberView;
      if (!data) view = { status: "guest" };
      else if (data.state.deletionPending) view = { status: "incomplete", redirect: "/login/?e=deleted" };
      else if (!signupComplete(data.state)) view = { status: "incomplete", redirect: memberPageRedirect(data.state) ?? "/welcome/terms/" };
      else view = { status: "member", data };
      settled = { userId, view };
      if (live) setLoaded({ userId, view });
    });
    return () => { live = false; };
  }, [userId]);

  if (session.status === "loading") return { status: "loading" };
  if (!userId) return { status: "guest" };
  if (loaded?.userId === userId) return loaded.view;
  return settled?.userId === userId ? settled.view : { status: "loading" };
}
