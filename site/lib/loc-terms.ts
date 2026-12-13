// ⑲ 19-F1 이 기기의 위치 약관 동의 기록 — 조용히 한 번 찾기(스위치 loc.auto 켜짐)의 조건.
// 웹에는 지금까지 위치 약관(LBS) 동의를 남기는 곳이 없었다(lib/auth/consents.ts: 웹 가입은 LBS 를 묻지 않음 · 서버 user_consents 의 LBS 는 앱 몫).
// 그래서 동네 칩 띠의 [내 위치 쓰기](위치기반서비스 이용약관 링크와 함께)를 누를 때만 이 기기에 판(버전)과 때를 남긴다. 좌표 · 동네 없음.
// 스위치가 꺼져 있으면 쓰지 않는다. 키가 "robom:loc:" 로 시작 → 로그아웃 때 지워진다(lib/auth/session forgetThisBrowser).
import { CONSENTS } from "@/lib/auth/consents";
import { LOC_TERMS_KEY } from "@/lib/region-keys";

/** 지금 위치 약관 판(서버 LBS 판과 같음). 판이 바뀌면 다시 묻는다. */
export const LOC_TERMS_VERSION = CONSENTS.find((item) => item.id === "LBS")?.version ?? "";
let memory: string | null = null;

/** 이 기기에 지금 판의 위치 약관 동의 기록이 있나. */
export function hasLocTerms(): boolean {
  if (typeof window === "undefined" || !LOC_TERMS_VERSION) return false;
  let version = memory;
  try {
    const raw = window.localStorage.getItem(LOC_TERMS_KEY);
    if (raw) version = (JSON.parse(raw) as { v?: unknown }).v as string;
  } catch { /* 저장 막힘: 메모리 값 */ }
  return version === LOC_TERMS_VERSION;
}

/** [내 위치 쓰기]를 눌렀을 때만(약관 링크가 같은 띠에 있음). */
export function acceptLocTerms(now = Date.now()): void {
  memory = LOC_TERMS_VERSION;
  try { window.localStorage.setItem(LOC_TERMS_KEY, JSON.stringify({ v: LOC_TERMS_VERSION, at: now })); } catch { /* 이번 화면에서만 */ }
}

/** 로그아웃 뒤 메모리도 처음으로. */
export function forgetLocTerms(): void {
  memory = null;
}
