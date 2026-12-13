// ㉒(REVISION §65-3 나): open 단계에 /premium/ · /refund/ 로 바로 들어온 사람을 곧바로 넘기는 규칙.
// 검색에 남은 옛 주소로 오면: 프리미엄 → 손님 "/" · 회원 "/today/", 환불 → "/help/". 검색에서는 빼고(noindex) 사이트맵에도 없다.
// 넘기기 전 화면(스크립트가 꺼진 브라우저용)은 로봄 러너 + [오늘로 가기] 하나 — 글 없음("준비 중 · 곧 오픈" 같은 예고 말 0).
// JSX 가 없어 단위 시험이 바로 부른다(tests/launch-phase.test.mjs).
import type { Metadata } from "next";
import { SESSION_STORAGE_KEY } from "./auth/config";
import { SITE_NAME, SITE_TAGLINE } from "./site";

export type LaunchRedirect = "premium" | "refund";

/** 넘길 곳: 회원이면 member, 손님이면 guest. */
export const LAUNCH_REDIRECT_TO: Readonly<Record<LaunchRedirect, { guest: string; member: string }>> = {
  premium: { guest: "/", member: "/today/" },
  refund: { guest: "/help/", member: "/help/" },
};

/** 화면을 그리자마자 도는 넘김 스크립트. 세션 값은 읽지 않고 "있나"만 본다(components/auth/SessionHint 와 같은 눈).
 *  window.__robomStay 가 있으면 넘기지 않는다 — 글자 맞춤 검사(e2e-fitcheck)가 넘기기 전 화면 자체를 재려고 켠다. */
export function launchRedirectScript(kind: LaunchRedirect) {
  const { guest, member } = LAUNCH_REDIRECT_TO[kind];
  const pick = guest === member
    ? JSON.stringify(guest)
    : `(function(){try{return localStorage.getItem(${JSON.stringify(SESSION_STORAGE_KEY)})?${JSON.stringify(member)}:${JSON.stringify(guest)}}catch(e){return ${JSON.stringify(guest)}}})()`;
  return `if(!window.__robomStay)location.replace(${pick})`;
}

/** 넘기는 쪽의 머리 정보: 로봄 이름 · 한 줄 소개만, 검색에서 뺌(noindex). */
export function launchRedirectMeta(path: string): Metadata {
  return {
    title: { absolute: SITE_NAME },
    description: SITE_TAGLINE,
    alternates: { canonical: path },
    robots: { index: false, follow: true },
  };
}
