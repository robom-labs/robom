// 가입 단계 쪽 메타데이터: 검색에 올리지 않는다(R5 §4-1 "noindex").
import type { Metadata } from "next";
import { STEP_LABELS, type WelcomeStep } from "@/lib/auth/steps";

export function welcomeMeta(step: WelcomeStep): Metadata {
  return {
    title: `처음 시작 · ${STEP_LABELS[step]}`,
    description: "로봄 처음 시작: 약관, 프로필, 질문 3개, 첫 플랜, 휴대폰 앱 안내.",
    robots: { index: false, follow: false },
  };
}
