"use client";
// 내 자료 한 창구(대개편 0-B · code-map 3장 "고치는 구조"). 화면은 예시 러너(피리) 파일을 직접 부르지 말고 이것만 쓴다.
// - member: 로그인 회원 — 서버에서 받은 내 값(me). 모르는 값은 화면이 빈 상태·"앱에서"로 보인다. 예시 숫자는 없다.
// - example: 손님(또는 로그인 준비 중 빌드) — 예시 러너 + "미리 보기" 알림 글.
// - checking: 이 브라우저에 로그인 표시가 있는데 아직 확인 중 — 화면은 회색 뼈대. 피리 자료를 잠깐이라도 보이지 않는다(12/9 급한 것 4).
import { useSyncExternalStore } from "react";
import { useMemberView } from "@/components/auth/member";
import { PREVIEW_NOTICE, previewRunner, type PreviewRunner } from "@/data/preview-runner";
import type { MemberToday } from "@/lib/auth";

export type RunnerView =
  | { status: "checking" }
  | { status: "example"; example: PreviewRunner; notice: string }
  | { status: "member"; me: MemberToday };

const never = () => () => {};
/** SessionHint 가 첫 그림 전에 붙이는 로그인 표시. 서버·첫 렌더는 false(정적 HTML 은 손님 모습 그대로). */
const hinted = () => document.documentElement.dataset.member === "1";

export function useRunner(): RunnerView {
  const view = useMemberView();
  const hint = useSyncExternalStore(never, hinted, () => false);
  if (view.status === "member") return { status: "member", me: view.data };
  if (view.status === "incomplete" || (view.status === "loading" && hint)) return { status: "checking" };
  return { status: "example", example: previewRunner, notice: PREVIEW_NOTICE };
}

/** 예시 러너가 보여도 되는 곳(손님 미리 보기)에서만 값, 아니면 null. `const ex = exampleOf(useRunner())` */
export const exampleOf = (view: RunnerView) => (view.status === "example" ? view.example : null);
