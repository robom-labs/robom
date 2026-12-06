"use client";
// 내 정보 › 내 목표(로그인 회원 화면): s4-me 의 MyGoals 그대로. 저장소는 goal-store 의 useGoalBackendForSession 이
// setGoalBackend(authGoalBackend)로 서버(get_signup_state 의 quiz 읽기 · save_welcome_quiz 쓰기)에 끼운다. 답이 없으면 "선택 전".
import { Card } from "@/components/ui";
import { MyGoals } from "@/components/me/MyGoals";

export function MemberGoals() {
  return (
    <Card as="section" className="mb-goals" aria-labelledby="mb-goals-h">
      <h2 className="ui-card-title" id="mb-goals-h">내 목표 <small className="ui-meta">추천 플랜 · 훈련 · 알림 요일</small></h2>
      <MyGoals />
    </Card>
  );
}
