// 화면을 그리기 전에 도는 아주 작은 스크립트 두 개(R5 §4-2 "/"). 세션 값은 읽지 않고 "있나"만 본다.
// - MemberHint: 회원 화면에서 세션 표시가 있으면 확인이 끝날 때까지 예시 자료를 가린다(깜빡임 막기).
// - SignedInRedirect: 로그인했던 브라우저가 첫 화면에 오면 바로 /today/ 로(로그인 화면·소개를 다시 보여 주지 않음).
// 세션이 만료됐으면 /today/ 가 다시 확인해 손님 미리 보기로 보여 준다. 자바스크립트가 꺼져 있으면 아무 일도 없다.
import { SESSION_STORAGE_KEY } from "@/lib/auth/config";

/** 로그인 표시가 있는지 보는 식(값은 읽지 않는다). */
export const SIGNED_IN = `localStorage.getItem(${JSON.stringify(SESSION_STORAGE_KEY)})`;

export function MemberHint() {
  return <script dangerouslySetInnerHTML={{ __html: `try{if(${SIGNED_IN})document.documentElement.dataset.member="1"}catch(e){}` }} />;
}

/** 머리 맨 앞(스타일·글꼴보다 먼저 — worker/index.ts 가 <head> 바로 뒤에 끼움)에서 도는 첫 화면 넘김: "/" 에서만, 세션 표시가 있으면 /today/ 로.
 *  몸 안에 두면 앞선 스타일을 다 받은 뒤에야 돌아 회원이 첫 화면을 잠깐 보고(깜빡임), 웹킷 시험이 멈췄다(12/11 #139·#157 CI). */
export const SIGNED_IN_HOME_SCRIPT = `try{if(location.pathname==="/"&&${SIGNED_IN})location.replace("/today/")}catch(e){}`;

export function SignedInRedirect({ to = "/today/" }: { to?: string }) {
  return <script dangerouslySetInnerHTML={{ __html: `try{if(${SIGNED_IN})location.replace(${JSON.stringify(to)})}catch(e){}` }} />;
}
