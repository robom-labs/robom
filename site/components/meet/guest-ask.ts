"use client";
// 손님 문(대개편 v2 8 1차 · 3-1 B-9): 로그인 창구가 붙는 빌드에서 로그인 안 한 손님이 정모 열기 · 참석 · 방 만들기 · 들어가기 · 보내기를 누르면
// 끝까지 가서 막히지 않게 그 자리에서 공용 로그인 시트(0-B LoginSheet · 지금 쪽으로 돌아옴)를 띄운다.
// 로그인 창구가 없는 빌드(미리 보기 · 시험)는 지금처럼 미리 보기 안에서 해 본다.
import { useCallback } from "react";
import { useAuthAvailable } from "@/components/auth/hooks";
import { openLogin } from "@/components/auth/LoginSheet";
import { useSession } from "@/lib/auth/session";

/** live = 서버 자료로 보는 회원 화면인가. 돌려준 함수가 true 면 로그인 시트를 띄웠으니 부른 쪽은 멈춘다. */
export function useGuestAsk(live: boolean): (why: string) => boolean {
  const authOn = useAuthAvailable();
  const session = useSession();
  const guest = !live && authOn && session.status === "signed-out";
  return useCallback((why: string) => {
    if (!guest) return false;
    openLogin(why);
    return true;
  }, [guest]);
}

/** 손님 화면인가(⑲ 62-15 ⑩: 정모 내용 없이 동네별 개수만). 로그인 창구가 붙은 빌드에서 회원 자료가 아직 없고 로그인도 안 된 때. */
export function useGuestView(live: boolean): boolean {
  const authOn = useAuthAvailable();
  const session = useSession();
  return !live && authOn && session.status !== "signed-in";
}

/** 보기용 사람과 글(data/meet-preview)을 그려도 되는가. 로그인 창구가 없는 빌드(미리 보기, 시험)에서만. 진짜 사이트에서는 손님에게도, 자료를 기다리는 회원에게도 보이지 않는다. */
export function useSampleView(live: boolean): boolean {
  const authOn = useAuthAvailable();
  return !live && !authOn;
}
