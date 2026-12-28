// 로그인 문의 옛 주소 쪽 규칙(PLAN_355, 말씀 355). 스위치는 lib/site.ts 의 LOGIN_GATE_ON.
// - 밖(검색, 카톡 링크, 주소 직접)에서 온 사람: 찾아온 그 쪽은 그대로 보인다. 대회 목록과 코스 목록도 새 화면으로 넘기지 않고 여기서 보여 준다.
// - 로봄 안에서 누른 다음 쪽부터: 로그인 화면으로. 로그인하면 누른 그 자리로 돌아온다.
// - 늘 열린 곳: 로그인, 가입, 약관, 방침, 계정 삭제, 고객센터, 앱 받기. 로그인한 사람, 검색 로봇, 로봄 앱(앱이 제 문을 가진다)은 언제나 그대로.
// 사람과 로봇에게 같은 글을 보여 주므로(첫 쪽은 누구나 읽음) 검색 규칙에 어긋나지 않는다.

/** 늘 열린 주소의 앞부분. */
export const GATE_OPEN = ["/login/", "/auth/", "/welcome/", "/terms/", "/privacy/", "/account/", "/help/", "/support/", "/refund/", "/licenses/", "/open-source/", "/get/", "/admin/", "/connect/", "/m/"] as const;
/** 밖에서 바로 와도 읽을 수 있는 목록. 나머지 첫 화면(오늘, 훈련, 정모, 내 정보)은 새 화면이 제 문을 연다. */
export const GATE_LISTS = ["/races/", "/places/"] as const;
const PASS = /bot|crawl|spider|slurp|yeti|daumoa|scrap|facebookexternalhit|lighthouse|pagespeed|google-inspectiontool|robomapp\//i;

export type GateStep = "pass" | "read" | "login";
/** pass = 문이 상관없음, read = 이 쪽만 읽음(새 화면으로 넘기지 않음), login = 로그인으로. from 은 바로 앞 쪽의 주소(document.referrer). */
export function gateStep(at: { origin: string; pathname: string }, from: string, userAgent: string, signedIn: boolean, home = false): GateStep {
  const path = at.pathname.endsWith("/") ? at.pathname : `${at.pathname}/`;
  if (signedIn || PASS.test(userAgent.replace(/cubot/gi, "")) || GATE_OPEN.some((open) => path.startsWith(open)) || home) return "pass";
  const inside = from === at.origin || from.startsWith(`${at.origin}/`);
  // 로그인 화면에서 뒤로 왔거나 로그인하고 돌아온 길은 밖에서 온 것과 같게 본다.
  return inside && !from.startsWith(`${at.origin}/login/`) && !from.startsWith(`${at.origin}/auth/`) ? "login" : "read";
}

/** <head> 바로 뒤에 끼우는 같은 규칙. signedIn 은 로그인 표시가 있는지 보는 식(components/auth/SessionHint). home 은 새 화면이 문을 여는 첫 화면인지. */
export const loginGateScript = (signedIn: string, home: boolean) => home ? "" : `try{(function(){var l=location,p=l.pathname,o=l.origin,f=document.referrer,u=navigator.userAgent.replace(/cubot/gi,"");if(p.slice(-1)!=="/")p+="/";if(${signedIn}||${PASS}.test(u)||${JSON.stringify(GATE_OPEN)}.some(function(x){return p.indexOf(x)===0}))return;if((f===o||f.indexOf(o+"/")===0)&&f.indexOf(o+"/login/")!==0&&f.indexOf(o+"/auth/")!==0){window.__robomStay=1;l.replace("/login/?next="+encodeURIComponent(l.pathname+l.search+l.hash))}else if(${JSON.stringify(GATE_LISTS)}.indexOf(p)>=0)window.__robomStay=1})()}catch(e){}`;
