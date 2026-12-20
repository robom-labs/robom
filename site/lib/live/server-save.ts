// 새 서버 저장 스위치(3차 배포 묶음 4 · 방침 30일 전 알림).
// 방침 30일 알림 시행일에 서버 방이 켬 — 그 전엔 기기에만.
// 꺼져 있으면 묶음 4 의 새 서버 호출(플랜 진행 · 내가 만든 훈련 · 앱 기록 올리기 · 블록 줄 맞추기 · 쉬는 날)은
// 쓰기도 받아 오기도 부르지 않아요. 이미 main 에 있던 호출(로그인 · 날씨 · 모임 등)은 이 값을 보지 않아요.
export const SERVER_SAVE_ON = false;

/** 같은 아이디로 이어 보기(프로그램 · 지금 기록과 목표 · 훈련 화면 설정 · 훈련 기록 요약 — lib/account-sync). 공지가 따로라 시행일도 달라요:
 *  data/legal.ts SAME_ID_NOTICE 시행일에 서버 방이 켜요. 그 전에는 SERVER_SAVE_ON 이 켜져도 이쪽은 기기에만. */
export const SAME_ID_ON = false;

// 운영자 먼저 켜기(12/21 피리님): 시행일 전에는 서버가 is_admin() 으로 확인한 운영자 본인 계정만 켜져요(components/account/AccountSync).
// 다른 회원은 SERVER_SAVE_ON 이 켜질 때까지 지금처럼 기기에만. 로그아웃하면 바로 꺼져요. 이 값은 어디에도 저장하지 않아요.
let operator = false;
/** 지금 이 기기와 계정이 맞춰졌나(마지막 맞추기가 끝까지 됨). 화면의 "폰과 이어짐 · PC와 이어짐"은 이때만. */
let synced = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

/** 운영자 본인 확인 결과를 알려요(AccountSync 만 불러요). */
export function setOperatorSave(on: boolean): void {
  if (operator === on) return;
  operator = on;
  if (!on) synced = false;
  tell();
}
export function setAccountSynced(on: boolean): void {
  if (synced === on) return;
  synced = on;
  tell();
}
export const accountSynced = () => serverSaveOn() && sameIdOn() && synced;

/** 새 서버 저장 · 받아 오기를 불러도 되나요? 묶음 4 의 새 호출은 모두 이것만 봐요. */
export function serverSaveOn(): boolean {
  return SERVER_SAVE_ON || operator;
}

/** 프로그램 · 기록과 목표 · 기록 요약까지 이어도 되나요? */
export const sameIdOn = () => SAME_ID_ON || operator;

export function subscribeServerSave(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
