"use client";
// 내 정보 › 내 목표(로그인 회원): 가입 질문 3개 답을 서버(user_settings.settings.welcome_quiz)에서 읽고 바꾼다.
// 화면은 s4-me 의 MyGoals 그대로, 저장소만 setGoalBackend 로 서버(save_welcome_quiz)에 끼운다. 답이 없으면 빈 답("선택 전").
import { useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { MyGoals } from "@/components/me/MyGoals";
import { setGoalBackend } from "@/components/me/goal-store";
import type { GoalAnswers } from "@/data/me-goals";
import { getQuiz, saveQuiz } from "@/lib/live";
import { getRpcDb } from "@/lib/live/mode";

const EMPTY: GoalAnswers = { goals: [], level: null, days: [], raceId: null };

export function MemberGoals({ quiz }: { quiz: unknown }) {
  const [state, setState] = useState<"loading" | "ready" | "off">("loading");
  useEffect(() => {
    let alive = true;
    void getRpcDb().then((db) => {
      if (!alive) return;
      if (!db) { setState("off"); return; }
      setGoalBackend({
        load: async () => { const result = await getQuiz(db); return result.ok ? result.data : quiz ?? null; },
        save: async (payload) => (await saveQuiz(db, { goals: payload.goals, level: payload.level, days: payload.days, raceId: payload.race_id })).ok,
        empty: EMPTY,
      });
      setState("ready");
    });
    return () => { alive = false; };
  }, [quiz]);
  if (state === "off") return null;
  return (
    <Card as="section" className="mb-goals" aria-labelledby="mb-goals-h">
      <h2 className="ui-card-title" id="mb-goals-h">내 목표 <small className="ui-meta">추천 플랜 · 훈련 · 알림 요일</small></h2>
      {state === "ready" ? <MyGoals /> : <p className="mb-detail" role="status">불러오는 중</p>}
    </Card>
  );
}
