"use client";
// 처음 오늘: 가입 때 고른 목표(§15-3, 여러 개)로 플랜 고르기 3개 순서를 정한다.
// 로그인한 회원은 서버에 저장된 답(get_signup_state 의 quiz.goals), 아니면 가입 초안(robom:welcome-draft:v1:<id>, answers.goals[]).
// 둘 다 없으면 null(미리 보기 러너).
import { useSyncExternalStore } from "react";
import { useMemberView } from "@/components/auth/member";

const PREFIX = "robom:welcome-draft:v1:";
const noop = () => () => {};

function readGoals(): string {
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key?.startsWith(PREFIX)) continue;
      const draft = JSON.parse(window.localStorage.getItem(key) ?? "null") as { answers?: { goals?: unknown; goal?: unknown } } | null;
      const answers = draft?.answers ?? {};
      const goals = Array.isArray(answers.goals) ? answers.goals : typeof answers.goal === "string" ? [answers.goal] : [];
      return JSON.stringify(goals.filter((goal): goal is string => typeof goal === "string"));
    }
  } catch { /* 저장이 막혀 있으면 미리 보기 */ }
  return "";
}

/** 가입 목표 목록(고른 차례). 가입 초안이 없으면 null. */
export function useSignupGoals(): string[] | null {
  const view = useMemberView();
  const raw = useSyncExternalStore(noop, readGoals, () => "");
  if (view.status === "member") {
    const quiz = view.data.state.quiz as { goals?: unknown; goal?: unknown } | null | undefined;
    const goals = Array.isArray(quiz?.goals) ? quiz.goals : typeof quiz?.goal === "string" ? [quiz.goal] : null;
    if (goals) return goals.filter((goal): goal is string => typeof goal === "string");
  }
  return raw ? (JSON.parse(raw) as string[]) : null;
}

export type PlanPick = { key: string; title: string; sub: string; tag: string };

const PICKS: Record<string, PlanPick> = {
  race: { key: "race", title: "대회 맞춤 플랜", sub: "대회 날까지 거꾸로", tag: "대회" },
  "5k": { key: "5k", title: "첫 5K", sub: "걷뛰기부터 8주", tag: "완주" },
  "10k": { key: "10k", title: "10K 60분", sub: "30분 달리면 8주", tag: "완주" },
  record: { key: "record", title: "10K 기록 줄이기", sub: "기록 예측 · 페이스 구간", tag: "기록" },
  health: { key: "health", title: "걷뛰기 건강", sub: "심박 구간 · 주 3회", tag: "건강" },
  diet: { key: "diet", title: "걷뛰기 + 헬스", sub: "헬스·식단 연결 · 주 4회", tag: "다이어트" },
  half: { key: "half", title: "하프", sub: "10K 달리면 12주", tag: "" },
};
const BY_GOAL: Record<string, string[]> = { race: ["race"], finish: ["5k", "10k"], record: ["record"], health: ["health"], diet: ["diet"] };

/** 고른 목표 차례대로 플랜을 놓고, 모자라면 기본(첫 5K · 10K 60분 · 하프)으로 3개를 채운다. */
export function firstPlanPicks(goals: readonly string[]): PlanPick[] {
  const keys = [...goals.flatMap((goal) => BY_GOAL[goal] ?? []), "5k", "10k", "half"];
  return [...new Set(keys)].slice(0, 3).map((key) => ({ ...PICKS[key], tag: goals.length ? PICKS[key].tag : "" }));
}
