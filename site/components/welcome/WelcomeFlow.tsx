"use client";
// 가입 단계 한 화면: 틀(WelcomeFrame) 안에 그 단계를 넣는다. 정적 HTML 에는 "확인하는 중"만 구워지고,
// 브라우저가 로그인 상태를 확인한 뒤 단계가 그려진다(로그인 값이 없는 빌드면 "로그인 준비 중").
import type { WelcomeStep } from "@/lib/auth";
import { AppStep } from "./AppStep";
import { WelcomeProvider } from "./context";
import { PlanStep } from "./PlanStep";
import { ProfileStep } from "./ProfileStep";
import { QuizStep, type QuizRace } from "./QuizStep";
import { TermsStep } from "./TermsStep";
import { WelcomeFrame } from "./WelcomeFrame";

export function WelcomeFlow({ step, races = [] }: { step: WelcomeStep; races?: QuizRace[] }) {
  return (
    <WelcomeProvider step={step}>
      <WelcomeFrame wide={step === "quiz" || step === "plan"}>
        {step === "terms" && <TermsStep />}
        {step === "profile" && <ProfileStep />}
        {step === "quiz" && <QuizStep races={races} />}
        {step === "plan" && <PlanStep />}
        {step === "app" && <AppStep />}
      </WelcomeFrame>
    </WelcomeProvider>
  );
}
