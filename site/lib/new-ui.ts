// 새 화면(/m/)으로 넘기기. 스위치는 lib/site.ts 의 NEW_UI_ON 하나.
// - 첫 화면 여덟 곳(/, /today/, /train/, /plan/, /races/, /places/, /meet/, /me/)에 온 사람만 /m/#<자리> 로 넘긴다.
// - 그대로 두는 것: 검색 로봇, 깊은 주소(대회 하나 · 장소 하나 · 설정 등), 뜻이 있는 ? 나 # 가 붙은 주소(로그인 값 · 거르기 · 자리), 시험용 window.__robomStay.
// - 로그인 콜백(/auth/…)과 가입 단계(/welcome/…)는 목록에 없어 그대로다. 끝나고 /today/ 로 오면 그때 넘어간다.
// 스크립트는 worker/index.ts 가 <head> 바로 뒤에 끼운다(아무것도 그리기 전). 쪽 사이 이동은 모두 보통 링크라 이것으로 다 넘어간다.

/** 옛 첫 화면 → 새 화면 자리. */
export const NEW_UI_ROUTES: Readonly<Record<string, string>> = {
  "/": "today", "/today/": "today", "/train/": "train", "/plan/": "train", "/races/": "race", "/places/": "course", "/meet/": "meet", "/me/": "me",
};

/** 검색 로봇 · 미리 보기 로봇, 그리고 옛 로봄 앱(RobomApp/1.x, 105판까지): 앱이 제 하단바에 옛 화면을 담아 단추 줄이 겹친다. 새 앱은 RobomApp/2.x 로 오고 사람과 같게 넘긴다. "CUBOT" 은 휴대폰 이름이라 먼저 지운다. 카카오톡 · 다음 앱 안 브라우저는 사람이다. */
const BOTS = /bot|crawl|spider|slurp|yeti|daumoa|scrap|facebookexternalhit|lighthouse|pagespeed|google-inspectiontool|robomapp\/1\./i;
/** 광고 · 공유가 붙이는 꼬리표뿐인 ? 는 없는 것과 같다. */
const TAGS = /^(utm_\w+|fbclid|gclid|gbraid|wbraid|dclid|msclkid|ttclid|twclid|srsltid|_ga|_gl|n_\w+|NaPm|kakao\w*|igshid|igsh|ref|source|si)$/;
/** 첫 화면(/)에는 거르기가 없다: 로그인이 돌아올 때 쓰는 이름이 아니면 무엇이 붙어 와도 넘긴다(네이버와 카카오톡이 모르는 꼬리표를 붙여 옛 화면에 머물던 것). */
const LOGIN_KEYS = /^(code|state|error\w*|access_token|refresh_token|token\w*|type|provider\w*|next)$/;

/** 휴대폰인가(새 화면의 KIND 와 같은 규칙): 손가락으로 누르고 화면의 짧은 변이 600 아래. */
export const NEW_UI_PHONE = '(matchMedia("(pointer:coarse)").matches&&Math.min(screen.width,screen.height)<600)';

/** PC 와 태블릿에서만 더 넘기는 옛 톡방 목록(휴대폰은 옛 화면 그대로). */
export const NEW_UI_PC_TALK = "/meet/chat/";

/** 넘길 새 주소. 넘기지 않으면 null. 아래 스크립트와 같은 규칙인지 tests/new-ui.test.mjs 가 본다. */
export function newUiTarget(at: { pathname: string; search: string; hash: string }, userAgent: string, wide = false, pcOn = false): string | null {
  const path = at.pathname.endsWith("/") ? at.pathname : `${at.pathname}/`;
  const place = Object.hasOwn(NEW_UI_ROUTES, path) ? NEW_UI_ROUTES[path] : wide && pcOn && path === NEW_UI_PC_TALK ? "talk" : null;
  if (wide && !pcOn) return null; // PC 와 태블릿은 lib/site.ts 의 NEW_UI_PC_ON 이 켜질 때만
  if (!place || at.hash.length > 1 || BOTS.test(userAgent.replace(/cubot/gi, ""))) return null;
  for (const key of new URLSearchParams(at.search).keys()) if (path === "/" ? LOGIN_KEYS.test(key) : !TAGS.test(key)) return null;
  return `/m/#${place}`;
}

/** newUiTarget 과 같은 규칙의 <head> 스크립트(옛 브라우저도 읽는 글로). 넘어가는 1~2초 동안 옛 화면이 비치지 않게 가리고, 못 넘어가면 6초 뒤 다시 보인다. */
export const newUiScript = (pcOn: boolean) => `try{(function(){${pcOn ? "" : `if(!${NEW_UI_PHONE})return;`}var l=location,p=l.pathname,r=${JSON.stringify(NEW_UI_ROUTES)},t,q;if(p.slice(-1)!=="/")p+="/";t=Object.prototype.hasOwnProperty.call(r,p)?r[p]:0;${pcOn ? `if(!t&&p===${JSON.stringify(NEW_UI_PC_TALK)}&&!${NEW_UI_PHONE})t="talk";` : ""}if(!t||window.__robomStay||l.hash.length>1||${BOTS}.test(navigator.userAgent.replace(/cubot/gi,"")))return;q=l.search.slice(1).split("&");for(var i=0;i<q.length;i++)if(q[i]){var k=q[i].split("=")[0];if(p==="/"?${LOGIN_KEYS}.test(k):!${TAGS}.test(k))return}l.replace("/m/#"+t);var d=document.documentElement.style;d.visibility="hidden";setTimeout(function(){d.visibility=""},6000)})()}catch(e){}`;

/** 새 화면이 이 기기에 두는 설정(방침 8번 표 · 로그아웃 때 지움). 화면 쪽 글자는 scripts/ui-swaps.mjs 의 EVERY 가 이 이름으로 바꾼다. */
export const NEW_UI_STORE_KEY = "robom:ui:v1";
/** 하던 달리기(앱이 꺼져도 이어 하기). 좌표는 없고, 끝내면 지운다. */
export const NEW_UI_RUN_KEY = "robom:ui:run:v1";
/** 즐겨 쓰는 · 최근에 쓴 이모티콘. */
export const NEW_UI_STICKER_KEY = "robom:ui:stk:v1";
/** 고른 테마 이름만. 화면 취향이라 로그아웃해도 남긴다(PERSON_KEYS 에 넣지 않음). */
export const NEW_UI_THEME_KEY = "robom:theme:v1";
