// 로그인 설정: 빌드할 때 넣는 공개 값 두 개(주소·공개 열쇠)만 쓴다. 값은 저장소에 적지 않는다(R5 §1-1).
// 값이 없으면(미리 보기 빌드) 로그인 버튼은 "로그인 준비 중"으로 잠기고, 회원 화면은 지금처럼 미리 보기로 동작한다.
// 비밀 열쇠(service role)는 이 사이트 어디에도 두지 않는다.

/** Supabase 프로젝트 주소. 예: https://<ref>.supabase.co */
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
/** 공개용 열쇠(anon / publishable). 잠금 규칙(RLS)이 지키므로 공개돼도 되는 값이다. */
export const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "").trim();

/** 네이버(custom:naver) 버튼. Supabase에 공급자를 만들기 전이면 빌드 값 NEXT_PUBLIC_AUTH_NAVER=0 으로 버튼을 아예 그리지 않는다(R5 §1-3 D안). */
export const NAVER_ENABLED = (process.env.NEXT_PUBLIC_AUTH_NAVER ?? "1") !== "0";

function looksLikeSupabaseUrl(value: string) {
  return /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+\/?$/i.test(value) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(value);
}

/** 빌드에 로그인 값이 들어 있나. 서버 렌더(정적 HTML)와 브라우저가 같은 답을 낸다. */
export const AUTH_CONFIGURED = looksLikeSupabaseUrl(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20;

/** 세션을 두는 브라우저 저장 이름. 첫 화면의 작은 스크립트가 이 이름으로 "로그인했었나"만 본다(값은 읽지 않는다). */
export const SESSION_STORAGE_KEY = "robom-auth";
/** 지난번에 쓴 로그인 방법(개인정보 아님, 로그아웃해도 남김). */
export const LAST_PROVIDER_KEY = "robom:last-provider";
/** 로그인 뒤 돌아갈 곳(주소창에 싣지 않고 이 탭에만 둔다). */
export const NEXT_KEY = "robom:auth-next";
/** 지금 누른 로그인 방법(콜백에서 last-provider 로 옮긴다). */
export const PENDING_PROVIDER_KEY = "robom:auth-pending";
/** 질문 답 초안. 사용자 id 를 붙여 브라우저를 같이 쓰는 사람끼리 섞이지 않게 한다. */
export const welcomeDraftKey = (userId: string) => `robom:welcome-draft:v1:${userId}`;
