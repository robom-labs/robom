"use client";
// 회원 처음 오늘(§4-17): 오늘 화면(app/today/TodayScreen)의 위 띠(비 한 줄 · 답 문장 · 큰 점수 · 24시간 띠)를 그대로 쓰고,
// 옷차림 옆 칸(left)만 회원 자료(플랜이 있으면 오늘 할 일 하나, §57)로 바꾼다. right 는 비워 둔다. MemberGate 가 값을 넣는다.
import { createContext, useContext, type ReactNode } from "react";

export type MemberTodaySlots = { left: ReactNode; right: ReactNode };

export const MemberTodaySlotsContext = createContext<MemberTodaySlots | null>(null);

export const useMemberTodaySlots = () => useContext(MemberTodaySlotsContext);
