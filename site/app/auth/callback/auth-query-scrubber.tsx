// 인증 query가 화면·기록·오류 보고에 오래 남지 않도록 값에 접근하지 않고 주소를 정리한다.
// 순서(R5 §1-5): 콜백 화면이 코드를 세션으로 바꾼 "다음에" scrubAuthQuery() 를 부른다.
// 로그인 값이 없는 빌드(미리 보기)에서는 AuthQueryScrubber 가 곧바로 지운다.
"use client";

import { useEffect } from "react";

export function scrubAuthQuery() {
  if (window.location.search || window.location.hash) window.history.replaceState(null, "", "/auth/callback/");
}

export function AuthQueryScrubber() {
  useEffect(() => { scrubAuthQuery(); }, []);
  return null;
}
