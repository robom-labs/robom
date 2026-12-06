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
      if (!live) return;
      let view: MemberView;
      if (!data) view = { status: "guest" };
      else if (data.state.deletionPending) view = { status: "incomplete", redirect: "/login/?e=deleted" };
      else if (!signupComplete(data.state)) view = { status: "incomplete", redirect: memberPageRedirect(data.state) ?? "/welcome/terms/" };
      else view = { status: "member", data };
      setLoaded({ userId, view });
    });
    return () => { live = false; };
  }, [userId]);

  if (session.status === "loading") return { status: "loading" };
  if (!userId) return { status: "guest" };
  return loaded?.userId === userId ? loaded.view : { status: "loading" };
}
