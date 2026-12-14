// ⑲ 19-F1 동네 · 위치 저장 키 한 곳. 방침(data/legal.ts "브라우저 저장소" 표)과 맞추는 시험(tests/region-keys-policy.test.mjs)이 이 목록을 본다.
// 모두 "robom:region:" · "robom:loc:" 로 시작 → 로그아웃 때 지워진다(lib/auth/session forgetThisBrowser). 어느 키에도 좌표를 두지 않는다
// (이 탭의 약 100m 점 robom:loc:here 만 예외 — sessionStorage · 30분 · 탭을 닫으면 사라짐).
export const HOME_KEY = "robom:region:v1"; //           local   내 동네(시·군·구 열쇠)
export const HOME_DONG_KEY = "robom:region:dong:v1"; // local   내 동네의 동(id · 이름) — 스위치 켜짐일 때만
export const LOC_RECORD_KEY = "robom:loc:v3"; //         local   "위치 쓰지 않기" · 거절 기록(이름 · 좌표 없음)
export const LOC_OLD_KEYS = ["robom:loc:v2", "robom:loc:v1", "robom:loc:v1:asked"] as const; // local 옛 키: 읽고 지우기만(옮기기)
export const HERE_KEY = "robom:loc:here"; //            session 이 탭에서 찾은 점(약 100m) · 구 · (켜짐이면) 동 · 30분
export const VIEW_KEY = "robom:loc:view"; //            session 이 탭의 보기(지금 위치 · 전국)
export const ASKED_KEY = "robom:loc:asked"; //          session 알약 아래 띠를 이 탭에서 닫았나
export const AUTO_KEY = "robom:loc:auto"; //            session 조용히 찾은 때 — 스위치 켜짐일 때만
export const LOC_TERMS_KEY = "robom:loc:terms:v1"; //   local   위치 약관 동의(판 · 때) — 스위치 켜짐일 때만

export type RegionStoreKey = { key: string; storage: "local" | "session" };

/** 스위치 loc.auto 가 꺼져 있어도 쓰는 키(쓰기 · 지우기). #231 방침은 이 목록만 적는다. 옛 키는 지우기만 하므로 뺐다(LOC_OLD_KEYS). */
export const KEYS_WHEN_OFF: readonly RegionStoreKey[] = [
  { key: HOME_KEY, storage: "local" },
  { key: LOC_RECORD_KEY, storage: "local" },
  { key: HERE_KEY, storage: "session" },
  { key: VIEW_KEY, storage: "session" },
  { key: ASKED_KEY, storage: "session" },
];

/** 스위치가 켜졌을 때만 쓰는 키(켜는 날 방침에 더할 것). */
export const KEYS_WHEN_ON_ONLY: readonly RegionStoreKey[] = [
  { key: HOME_DONG_KEY, storage: "local" },
  { key: LOC_TERMS_KEY, storage: "local" },
  { key: AUTO_KEY, storage: "session" },
];
