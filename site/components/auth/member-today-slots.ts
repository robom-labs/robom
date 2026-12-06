"use client";
// 회원 처음 오늘(§4-17): 오늘 화면(app/today/TodayScreen)의 위 띠(비 한 줄 · 답 문장 · 큰 점수 · 24시간 띠)를 그대로 쓰고,
// 왼쪽(L1 첫 달리기 · L2 플랜 고르기/이번 주 · L3 첫 배지)과 오른쪽 아래 칸만 회원 자료로 바꾼다. MemberGate 가 값을 넣는다.
import { createContext, useContext, type ReactNode } from "react";

export type MemberTodaySlots = { left: ReactNode; right: ReactNode };

export const MemberTodaySlotsContext = createContext<MemberTodaySlots | null>(null);

export const useMemberTodaySlots = () => useContext(MemberTodaySlotsContext);
