// 로그인 방법 3개. 국내 관례대로 카카오 → 네이버 → 구글 순서(R5 §3 "로봄 PC 규칙" 1).
import { NAVER_ENABLED } from "./config";

export type ProviderKey = "kakao" | "naver" | "google";

export type ProviderInfo = {
  key: ProviderKey;
  /** Supabase 가 받는 이름. 네이버는 직접 추가 로그인이라 custom:naver. */
  supabaseId: "kakao" | "google" | "custom:naver";
  name: string;
  label: string;
};

const ALL: readonly ProviderInfo[] = [
  { key: "kakao", supabaseId: "kakao", name: "카카오", label: "카카오로 시작하기" },
  { key: "naver", supabaseId: "custom:naver", name: "네이버", label: "네이버로 시작하기" },
  { key: "google", supabaseId: "google", name: "Google", label: "Google로 시작하기" },
];

export const PROVIDERS: readonly ProviderInfo[] = ALL.filter((item) => item.key !== "naver" || NAVER_ENABLED);

/** 화면 글에 쓰는 켜진 로그인 방법 이름(예: "카카오·Google"). 글에 이름을 박지 말고 이것을 쓴다 — 꺼진 방법이 글에 남지 않게. */
export const PROVIDER_NAMES = PROVIDERS.map((item) => item.name).join("·");

export function providerInfo(key: string | null | undefined): ProviderInfo | null {
  return ALL.find((item) => item.key === key) ?? null;
}

/** Supabase 신원(identity) 이름 → 우리 이름. custom:naver 처럼 앞에 붙은 말도 받는다. */
export function providerFromIdentity(name: string | null | undefined): ProviderKey | null {
  if (!name) return null;
  const bare = name.replace(/^custom:/, "");
  return bare === "kakao" || bare === "naver" || bare === "google" ? bare : null;
}
