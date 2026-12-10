"use client";
// 가입 답을 화면에서 받는 훅(대개편 10). 계산·모양은 ./answers 한 곳 — 플랜 만들기(2)·오늘(1)·훈련 페이스(3)는 이것만 import 한다.
//   const answers = useSignupAnswers();            // 회원이 아니거나 답이 없으면 null
//   const seed = answers ? makerSeed(answers) : null; // 플랜 엔진 MakerInput 의 goals·level·weekdays·recent10k (+ basis10k·raceId)
import { useMemo } from "react";
import { useMemberView } from "@/components/auth/member";
import type { QuizAnswers } from "@/data/welcome-plan";
import { signupAnswers } from "./answers";

export { makerSeed, signupAnswers, MAKER_LEVEL, daysForCount, type MakerSeed } from "./answers";

/** 로그인 회원의 가입 답(서버 welcome_quiz). 손님·확인 중·답 없음이면 null — 예시 러너 값으로 채우지 않는다. */
export function useSignupAnswers(): QuizAnswers | null {
  const view = useMemberView();
  const raw = view.status === "member" ? view.data.state.quiz : null;
  // 같은 서버 값이면 같은 객체(받는 쪽 useEffect 의존성이 매번 바뀌지 않게).
  return useMemo(() => signupAnswers(raw), [raw]);
}
