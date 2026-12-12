// 회원 플랜 1주차 할 일 읽기(오늘 칸 · 내 플랜 칸이 같이 쓴다). MemberGate 에서 나눔(v2 틀 1차).
import type { MemberToday as MemberData } from "@/lib/auth";

export type Session = { date: string; day: number; title: string; minutes: number; detail: string };

export function sessionsOf(data: MemberData): Session[] {
  const plan = data.plan?.plan as { week1?: Session[] } | undefined;
  return Array.isArray(plan?.week1) ? plan!.week1 : [];
}

export function kstIso() {
  return new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
}
