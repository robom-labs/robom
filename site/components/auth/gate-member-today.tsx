"use client";
// 오늘(§57) 회원 칸: 위 칸(답 문장 · 점수 카드)과 옷차림·날씨는 오늘 화면(TodayScreen) 그대로. 회원 플랜이 있으면 오른쪽 칸에 오늘(다음) 할 일 하나.
// "처음 할 일"·플랜 고르기·휴대폰 칸은 뺐다(오늘 화면은 오늘 할 일만). 플랜 시작은 플랜 화면에서. MemberGate 에서 나눔(v2 틀 1차).
import { Card, Chip } from "@/components/ui";
import { WEEKDAYS } from "@/data/welcome-plan";
import type { MemberToday as MemberData } from "@/lib/auth";
import { kstIso, sessionsOf } from "./gate-member-sessions";

export function memberTodaySlots(data: MemberData) {
  const sessions = sessionsOf(data);
  const today = kstIso();
  const next = sessions.find((item) => item.date >= today) ?? null;
  const isToday = next?.date === today;
  const left = data.plan && next ? (
    <Card as="section" className="mb-first" aria-labelledby="mb-first-h">
      <p className="mb-cap"><Chip tone="coral">{isToday ? "오늘" : `${WEEKDAYS[next.day]}요일`}</Chip>{data.plan.title}</p>
      <h2 id="mb-first-h">{next.title}</h2>
      <p className="mb-detail"><b className="num">{next.minutes}</b>분 · {next.detail}</p>
    </Card>
  ) : null;
  return { left, right: null };
}
