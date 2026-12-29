"use client";
// 저장할 때만 로그인(대개편 0-B "로그인은 저장할 때 시트로"). 보는 건 손님도 그대로 하고, 저장·참석·알림처럼
// 내 것으로 남기는 순간에만 이 시트를 띄운다. 로그인 뒤에는 지금 쪽으로 돌아온다(?next=).
// 쓰는 법: const ask = useRequireLogin(); if (!ask("플랜을 저장하려면")) return;
import { useCallback } from "react";
import { Sheet } from "@/components/ui/ds";
import { buttonClass } from "@/components/ui";
import { openOverlay } from "@/components/shell/overlay-bus";
import { PROVIDER_NAMES } from "@/lib/auth/providers";
import { useAuthAvailable } from "./hooks";
import { useMemberView } from "./member";

let reason = "";

/** 로그인 시트를 연다(이유 한 줄). */
export function openLogin(why = "") {
  reason = why;
  openOverlay("login");
}

/** 회원이면 true. 손님이면 로그인 시트를 띄우고 false — 부른 쪽은 저장을 멈춘다. */
export function useRequireLogin() {
  const view = useMemberView();
  return useCallback((why = "") => {
    if (view.status === "member") return true;
    openLogin(why);
    return false;
  }, [view.status]);
}

/** 셸(ShellOverlays)이 "login" 신호에 연다. 열릴 때 이유 한 줄과 돌아올 주소(지금 쪽)를 읽는다. */
export function LoginSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const available = useAuthAvailable();
  const why = open ? reason : "";
  const next = open ? window.location.pathname + window.location.search + window.location.hash : "/today/";
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="로그인하고 저장해요"
      description={why ? `${why} 로그인이 필요해요.` : "내 것으로 남기려면 로그인이 필요해요."}
      footer={available
        ? <a className={buttonClass({ variant: "primary", size: "lg" })} href={`/login/?next=${encodeURIComponent(next)}`}>로그인, 가입하기</a>
        : <button type="button" className={buttonClass({ variant: "secondary", size: "lg" })} onClick={onClose}>닫기</button>}
    >
      <p className="mb-login-sheet">{available ? `${PROVIDER_NAMES}로 3초면 가입돼요. 로그인한 뒤 이 화면으로 돌아와요.` : "로그인을 준비하고 있어요. 지금은 둘러보기만 할 수 있어요."}</p>
    </Sheet>
  );
}
