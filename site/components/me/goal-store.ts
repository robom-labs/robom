"use client";
// 내 목표 저장소. 미리 보기(로그인 전)는 이 브라우저(localStorage)에 서버와 같은 모양으로 둔다.
// 로그인이 합쳐지면 setGoalBackend 로 s4-auth 의 읽기(state.quiz)·쓰기(saveQuizAnswers → save_welcome_quiz)를 끼운다.
import { useEffect, useSyncExternalStore } from "react";
import { normalizeGoals, PREVIEW_ANSWERS, toServerShape, type GoalAnswers } from "@/data/me-goals";
import { getAuthBackend, getOnboardingStep, saveQuizAnswers } from "@/lib/auth";
import { useSession } from "@/lib/auth/session";

export const GOALS_STORAGE_KEY = "robom:me-goals:v1";
const EVENT = "robom:me-goals";

export type GoalBackend = {
  /** 서버 welcome_quiz 그대로(없으면 null). */
  load: () => Promise<unknown>;
  /** 서버 모양 { goals, level, days, race_id } 를 저장. 성공이면 true. */
  save: (payload: ReturnType<typeof toServerShape>) => Promise<boolean>;
  /** 서버에 답이 없을 때 보일 값(로그인 회원은 빈 답 — 예시 러너 답을 보이지 않는다). */
  empty?: GoalAnswers;
};

const localBackend: GoalBackend = {
  load: async () => {
    try { const raw = window.localStorage.getItem(GOALS_STORAGE_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
  },
  save: async (payload) => {
    try { window.localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(payload)); return true; } catch { return false; }
  },
};

let backend: GoalBackend = localBackend;
let current: GoalAnswers | null = null;
let loading = false;
const notify = () => window.dispatchEvent(new Event(EVENT));

export function setGoalBackend(next: GoalBackend) {
  backend = next;
  current = null;
  loading = false;
  notify();
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  if (!current && !loading) {
    loading = true;
    backend.load().then((raw) => { current = normalizeGoals(raw, backend.empty ?? PREVIEW_ANSWERS); loading = false; notify(); }).catch(() => { loading = false; });
  }
  return () => window.removeEventListener(EVENT, onChange);
}

export function useGoals(): GoalAnswers {
  return useSyncExternalStore(subscribe, () => current ?? backend.empty ?? PREVIEW_ANSWERS, () => PREVIEW_ANSWERS);
}

/** 저장. 실패하면 false(화면은 앞의 값 그대로). */
export async function saveGoals(answers: GoalAnswers): Promise<boolean> {
  const ok = await backend.save(toServerShape(answers)).catch(() => false);
  if (ok) { current = answers; notify(); }
  return ok;
}

/** 로그인한 회원: 가입 때 저장한 답(서버 welcome_quiz = get_signup_state 의 quiz)을 읽고, 고치면 save_welcome_quiz 로 저장(s4-auth). */
export const authGoalBackend: GoalBackend = {
  load: async () => {
    const auth = await getAuthBackend();
    if (!auth) return null;
    return (await getOnboardingStep(auth)).state.quiz ?? null;
  },
  save: async (payload) => {
    const auth = await getAuthBackend();
    if (!auth) return false;
    return !(await saveQuizAnswers(auth, { goals: payload.goals, level: payload.level, days: payload.days, raceId: payload.race_id, monthKm: payload.month_km }));
  },
  // 회원에게 답이 없으면 빈 답("선택 전") — 예시 러너 답을 보이지 않는다.
  empty: { goals: [], level: null, days: [], raceId: null, monthKm: null },
};

/** 로그인 상태에 맞춰 저장소를 고른다: 회원은 서버, 손님(미리 보기)은 이 브라우저. 내 목표 화면이 한 번 부른다. */
export function useGoalBackendForSession() {
  const status = useSession().status;
  useEffect(() => {
    if (status === "signed-in") setGoalBackend(authGoalBackend);
    else if (status === "signed-out" || status === "unconfigured") { if (backend !== localBackend) setGoalBackend(localBackend); }
  }, [status]);
}
