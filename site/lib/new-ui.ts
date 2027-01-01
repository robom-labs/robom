// 새 화면(/m/)으로 넘기기. 스위치는 lib/site.ts 의 NEW_UI_ON 하나.
// - 첫 화면 여덟 곳(/, /today/, /train/, /plan/, /races/, /places/, /meet/, /me/)과 옛 기능 화면(설정 · 기록 · 게시판 · 톡방 · 새 플랜)에 온 사람을 /m/#<자리> 로 넘긴다.
// - 옛 거르기나 자리가 붙은 주소(/races/?region=, /train/#program)도 넘긴다(378: 옛 화면이 드러나던 것). 톡방 하나(?room=)는 그 방으로, 오늘 시작(?run=)은 시작 화면으로.
// - 그대로 두는 것: 검색 로봇, 읽는 쪽(대회 하나 · 장소 하나 · 도구 · 사전 등), 로그인 값, 톡방 신고(?report= 는 옛 톡방에만 있음), 시험용 window.__robomStay.
// - 로그인 콜백(/auth/…)과 가입 단계(/welcome/…)는 목록에 없어 그대로다. 끝나고 /today/ 로 오면 그때 넘어간다.
// 스크립트는 worker/index.ts 가 <head> 바로 뒤에 끼운다(아무것도 그리기 전). 쪽 사이 이동은 모두 보통 링크라 이것으로 다 넘어간다.

/** 옛 첫 화면 → 새 화면 자리. */
export const NEW_UI_ROUTES: Readonly<Record<string, string>> = {
  "/": "today", "/today/": "today", "/train/": "train", "/plan/": "train", "/races/": "race", "/places/": "course", "/meet/": "meet", "/me/": "me",
};

/** 검색 로봇 · 미리 보기 로봇, 그리고 옛 로봄 앱(RobomApp/1.x, 105판까지): 앱이 제 하단바에 옛 화면을 담아 단추 줄이 겹친다. 새 앱은 RobomApp/2.x 로 오고 사람과 같게 넘긴다. "CUBOT" 은 휴대폰 이름이라 먼저 지운다. 카카오톡 · 다음 앱 안 브라우저는 사람이다. */
const BOTS = /bot|crawl|spider|slurp|yeti|daumoa|scrap|facebookexternalhit|lighthouse|pagespeed|google-inspectiontool|robomapp\/1\./i;
/** 넘기지 않는 이름: 로그인이 돌아올 때 쓰는 값과, 옛 톡방에만 있는 신고. */
const KEEP_KEYS = /^(code|state|error\w*|access_token|refresh_token|token\w*|type|provider\w*|next|report)$/;
/** 옛 기능 화면(그 아래 주소까지) → 새 화면 자리 [휴대폰, PC 와 태블릿]. */
export const NEW_UI_OLD: Readonly<Record<string, readonly [string, string]>> = {
  "/settings/": ["me", "set"], "/log/": ["me", "rec"], "/board/": ["meet", "gather"], "/meet/chat/": ["meet", "talk"], "/plan/new/": ["train", "train"],
};
/** 넘김 스크립트를 끼울 주소인가(worker/index.ts · scripts/prerender-static.mjs). */
export const newUiHas = (path: string): boolean => Object.hasOwn(NEW_UI_ROUTES, path) || Object.keys(NEW_UI_OLD).some((old) => path.startsWith(old));

/** 휴대폰인가(새 화면의 KIND 와 같은 규칙): 손가락으로 누르고 화면의 짧은 변이 600 아래. */
export const NEW_UI_PHONE = '(matchMedia("(pointer:coarse)").matches&&Math.min(screen.width,screen.height)<600)';

/** 넘길 새 주소. 넘기지 않으면 null. 아래 스크립트와 같은 규칙인지 tests/new-ui.test.mjs 가 본다. */
export function newUiTarget(at: { pathname: string; search: string; hash: string }, userAgent: string, wide = false, pcOn = false): string | null {
  const path = at.pathname.endsWith("/") ? at.pathname : `${at.pathname}/`;
  if (wide && !pcOn) return null; // PC 와 태블릿은 lib/site.ts 의 NEW_UI_PC_ON 이 켜질 때만
  if (BOTS.test(userAgent.replace(/cubot/gi, ""))) return null;
  let place = Object.hasOwn(NEW_UI_ROUTES, path) ? NEW_UI_ROUTES[path] : null;
  for (const [old, to] of Object.entries(NEW_UI_OLD)) if (path.startsWith(old)) place = to[wide ? 1 : 0];
  if (!place) return null;
  for (const [key, value] of [...new URLSearchParams(at.search), ...new URLSearchParams(at.hash.slice(1))]) {
    if (KEEP_KEYS.test(key)) return null;
    if (key === "room" && /^[\w-]{1,80}$/.test(value)) place = `room=${value}`;
    if (key === "run" && !wide) place = "start";
  }
  return `/m/#${place}`;
}

/** newUiTarget 과 같은 규칙(옛 브라우저도 읽는 글로): 주소를 주면 새 자리, 아니면 빈 글. */
const RULE = (pcOn: boolean) => `function(l){var w=!${NEW_UI_PHONE},p=l.pathname,r=${JSON.stringify(NEW_UI_ROUTES)},o=${JSON.stringify(NEW_UI_OLD)},t="",k,q,i,v;if(${pcOn ? "" : "w||"}window.__robomStay||${BOTS}.test(navigator.userAgent.replace(/cubot/gi,"")))return"";if(p.slice(-1)!=="/")p+="/";if(Object.prototype.hasOwnProperty.call(r,p))t=r[p];for(k in o)if(p.indexOf(k)===0)t=o[k][w?1:0];if(!t)return"";q=(l.search.slice(1)+"&"+l.hash.slice(1)).split("&");for(i=0;i<q.length;i++)if(q[i]){k=q[i].split("=")[0];v=q[i].slice(k.length+1);if(${KEEP_KEYS}.test(k))return"";if(k==="room"&&/^[\\w-]{1,80}$/.test(v))t="room="+v;if(k==="run"&&!w)t="start"}return"/m/#"+t}`;
/** <head> 맨 앞. 넘어가는 1~2초 동안 옛 화면이 비치지 않게 가리고, 못 넘어가면 6초 뒤 다시 보인다. */
export const newUiScript = (pcOn: boolean) => `try{(function(){var f=${RULE(pcOn)},t=f(location);if(!t)return;location.replace(t);var d=document.documentElement.style;d.visibility="hidden";setTimeout(function(){d.visibility=""},6000)})()}catch(e){}`;
/** 읽는 쪽에서 옛 화면으로 가는 연결을 누르면 거치지 않고 바로 새 화면으로. 주소는 그대로 두어 검색 로봇은 전과 같은 길을 읽는다. */
export const newUiLinkScript = (pcOn: boolean) => `try{(function(){var f=${RULE(pcOn)};addEventListener("click",function(e){if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!e.target.closest)return;var a=e.target.closest("a[href]");if(!a||a.target||a.origin!==location.origin||a.hasAttribute("download"))return;var t=f(a);if(t){e.preventDefault();location.href=t}})})()}catch(e){}`;

/** 새 화면이 이 기기에 두는 설정(방침 8번 표 · 로그아웃 때 지움). 화면 쪽 글자는 scripts/ui-swaps.mjs 의 EVERY 가 이 이름으로 바꾼다. */
export const NEW_UI_STORE_KEY = "robom:ui:v1";
/** 하던 달리기(앱이 꺼져도 이어 하기). 좌표는 없고, 끝내면 지운다. */
export const NEW_UI_RUN_KEY = "robom:ui:run:v1";
/** 하던 헬스(새로 고쳐도 이어 하기). 끝내면 지운다. */
export const NEW_UI_GYM_KEY = "robom:ui:gym:v1";
/** 즐겨 쓰는 · 최근에 쓴 이모티콘. */
export const NEW_UI_STICKER_KEY = "robom:ui:stk:v1";
/** 고른 테마 이름만. 화면 취향이라 로그아웃해도 남긴다(PERSON_KEYS 에 넣지 않음). */
export const NEW_UI_THEME_KEY = "robom:theme:v1";
