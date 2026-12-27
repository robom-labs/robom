"use client";
// 로그인 상태 한곳: 화면은 useSession() 으로 읽는다. 서버 렌더(정적 HTML)에서는 늘 "loading"이라
// 첫 화면은 로그인 전 모습 그대로 그려지고, 브라우저가 붙은 뒤 바뀐다.
import { useSyncExternalStore } from "react";
import { getAuthBackend, type AuthUser } from "./backend";
import { LAST_PROVIDER_KEY, NEXT_KEY, PENDING_PROVIDER_KEY, SESSION_STORAGE_KEY } from "./config";
import { safeNext } from "./steps";
import type { ProviderInfo } from "./providers";

export type SessionStatus = "loading" | "unconfigured" | "signed-out" | "signed-in";
export type SessionSnapshot = { status: SessionStatus; user: AuthUser | null };

const LOADING: SessionSnapshot = { status: "loading", user: null };
let snapshot: SessionSnapshot = LOADING;
let started = false;
const listeners = new Set<() => void>();

function set(next: SessionSnapshot) {
  if (next.status === snapshot.status && next.user?.id === snapshot.user?.id && next.user?.provider === snapshot.user?.provider) return;
  snapshot = next;
  // 깜빡임 막기 표시(AppShell 의 작은 스크립트가 처음 켠 값)를 실제 상태에 맞춘다.
  if (typeof document !== "undefined") {
    if (next.status === "signed-in") document.documentElement.dataset.member = "1";
    else if (next.status !== "loading") delete document.documentElement.dataset.member;
  }
  listeners.forEach((listener) => listener());
}

async function refresh() {
  const backend = await getAuthBackend();
  if (!backend) return set({ status: "unconfigured", user: null });
  try {
    const user = await backend.getUser();
    if (user) settleOwner(user.id);
    set(user ? { status: "signed-in", user } : { status: "signed-out", user: null });
  } catch {
    set({ status: "signed-out", user: null });
  }
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  void getAuthBackend().then((backend) => {
    backend?.onChange(() => void refresh());
    return refresh();
  });
  // 로봄 앱 안 웹 화면(UA 에 RobomApp/)일 때만: 앱이 로그인을 넘겨줄 함수를 연다. 보통 브라우저는 이 묶음을 받지도 않는다.
  if (/\bRobomApp\/\d/.test(window.navigator.userAgent)) {
    void import("./app-handoff").then(({ installAppHandoff }) => installAppHandoff({
      win: window as unknown as Parameters<typeof installAppHandoff>[0]["win"],
      getBackend: getAuthBackend,
      currentUserId: () => snapshot.user?.id ?? null,
      forgetPerson: () => forgetThisBrowser(false),
      refresh,
    })).catch(() => { /* 못 열어도 손님 화면 그대로 */ });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => listeners.delete(listener);
}

export function useSession(): SessionSnapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => LOADING);
}

/** 이벤트를 기다리지 않고 지금 상태를 한 번 확인한다(콜백·가입 단계에서 쓴다). */
export async function currentSession(): Promise<SessionSnapshot> {
  start();
  await refresh();
  return snapshot;
}

function storageWorks() {
  try {
    const probe = "robom:probe";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    window.sessionStorage.setItem(probe, "1");
    window.sessionStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export type SignInOutcome = { ok: true } | { ok: false; reason: "unconfigured" | "storage" | "error" };

/** 공급자 화면으로 보낸다. 돌아올 곳(next)은 주소창이 아니라 이 탭에 적어 둔다. */
export async function signInWith(provider: ProviderInfo, next?: string | null): Promise<SignInOutcome> {
  const backend = await getAuthBackend();
  if (!backend) return { ok: false, reason: "unconfigured" };
  if (!storageWorks()) return { ok: false, reason: "storage" };
  const target = safeNext(next);
  if (target) window.sessionStorage.setItem(NEXT_KEY, target);
  else window.sessionStorage.removeItem(NEXT_KEY);
  window.sessionStorage.setItem(PENDING_PROVIDER_KEY, provider.key);
  const { error } = await backend.signInWithOAuth(provider, `${window.location.origin}/auth/callback/`);
  return error ? { ok: false, reason: "error" } : { ok: true };
}

// S9(대개편 0-B): 같은 컴퓨터를 다음 사람이 쓸 때 앞사람 것이 남지 않게, 로그아웃하면 "사람에 딸린" 저장을 지운다.
// 지난번 로그인 방법(robom:last-provider, 개인정보 아님)과 통계 동의·날씨 캐시처럼 사람과 상관없는 값은 남긴다.
const PERSON_KEYS = [
  "robom:welcome-draft:", "robom:me-goals:", "robom:my-race:", "robom:my-race-distance:", "robom:race-alerts:",
  "robom:chat-stealth:", "robom:meet-preview-rooms:", "robom:display:", "robom:insights:", "robom:premium-notify:",
  "robom:train-pick", "robom:region:", "robom:loc:", "robom:settings-hash", "robom:log-url", "robom.outfit.who", "robom.carry.",
  // 계산기 값(robom:tool:<도구>:v1 — 몸무게·나이·심박), 기기 훈련 기록 · 날짜별 블록 줄 · 멈춘 자리(방침 8번 표).
  "robom:tool:", "robom:log:", "robom:days:", "robom:seq:",
  // 근력 자리 · 도구(robom:strength:setup:v1) · 따라 하기 최근 목록(robom:kit:recent:v1) — 21-P2.
  "robom:strength:", "robom:kit:",
  // 쉬는 날(robom:rest:v1) · 블록 줄 맞춤 기억(robom:days-sync:v1, "robom:days:" 로는 안 잡힘). 남으면 같은 브라우저의 다음 사람이 로그인할 때
  // 앞사람의 안 보낸 쉬는 날이 새 계정으로 올라갈 수 있다(방침 8번 표 · 서버 저장을 켜기 전에 넣음).
  "robom:rest:", "robom:days-sync:",
  "robom:owner:", // 이 기기에 둔 것이 누구 것인지(아래 settleOwner)
  // 내 플랜(robom:plan:v2) · 내 몸 값(robom:me:v1 — 몸무게·나이·심박·최근 기록·수준) · 오늘 끝낸 블록(robom:today-done:v1).
  // 남으면 같은 기기의 다음 사람에게 앞사람 플랜 · 몸 값이 보인다(방침 8번 표 · tests/storage-keys-policy 가 코드의 모든 키를 본다).
  "robom:plan:", "robom:me:", "robom:today-done:", "robom:meet-find:",
  // 훈련 화면 설정(robom:train-week:v1 — 기록 방식 · 목표 · 주 몇 번 · 오늘 시간 · 준비 운동과 마무리 · 오늘 고른 훈련표).
  "robom:train-week:",
  // 초보 길(robom:easy:v1 — 고른 수준 · 시작한 날 · 한 날과 느낌) · 러닝 여권 도장(robom:passport:v1 — 받은 날 · 간 km).
  "robom:easy:", "robom:passport:",
  // 옛 이름(코드에서는 안 쓰지만 예전에 이 기기에 남았을 수 있는 사람 값): 사전 체험 분석 칸(지금 robom:insights:taste:v1) · 내 수준(지금 robom:me:v1 fitLevel).
  "robom:train:taste:", "robom:level:",
  "robom:cert-draft", // ⑳ 인증 글 쓰던 것(카드 · 제목 · 이 기기에만 · 3일)
  "robom:board-draft", "robom:board-list", // 게시판 글 쓰던 것 · 목록에서 보던 자리(이 탭)
  "robom:ui:", // 새 화면(/m/): 설정과 쓰다 만 글(robom:ui:v1) · 지금 하는 달리기(robom:ui:run:v1) · 이모티콘 즐겨찾기(robom:ui:stk:v1).
  "robom.me.photo", // 내 사진(동그라미, data URL · 이 기기에만). 남으면 다음 사람에게 앞사람 사진이 보인다.
  "robom.talk.", // 톡 창(robom.talk.dock.v1 — 연 방 · 자리) · 치던 글(robom.talk.drafts.v1). 남으면 다음 사람에게 앞사람 방 · 치던 글이 보인다.
];
/** 이 기기에 둔 것이 누구 것인지(회원 번호). 로그아웃 없이 로그인이 풀린 뒤 다른 계정으로 들어오면 앞사람 것을 먼저 지우려고 둔다. */
const OWNER_KEY = "robom:owner:v1";
const isPersonKey = (key: string) => key === SESSION_STORAGE_KEY || PERSON_KEYS.some((prefix) => key.startsWith(prefix));

/** 이 브라우저에서 사람에 딸린 저장을 지운다. all = 계정을 지울 때: robom 저장을 모두(지난 로그인 방법·통계 id 포함). */
export function forgetThisBrowser(all = false) { forget(all); }

/** 로그인한 사람이 이 기기에 둔 것의 주인과 다르면 앞사람 것을 지우고 시작한다(지금 로그인과 돌아갈 곳은 그대로). 손님이 쓰던 것은 처음 로그인한 사람 것이 된다. */
function settleOwner(user: string) {
  try {
    const last = window.localStorage.getItem(OWNER_KEY);
    if (last === user) return;
    if (last) forget(false, user);
    else window.localStorage.setItem(OWNER_KEY, user);
  } catch { /* 저장 막힘 */ }
}

/** next = 지금 막 로그인한 다른 사람: 그 사람의 로그인은 남기고 주인만 바꾼다. */
function forget(all: boolean, next?: string) {
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      for (let index = store.length - 1; index >= 0; index -= 1) {
        const key = store.key(index);
        if (!key || (next && (key === SESSION_STORAGE_KEY || key === NEXT_KEY || key === PENDING_PROVIDER_KEY))) continue;
        if (all ? key.startsWith("robom") : isPersonKey(key) || key === NEXT_KEY || key === PENDING_PROVIDER_KEY) store.removeItem(key);
      }
    }
    if (next) window.localStorage.setItem(OWNER_KEY, next);
  } catch { /* 저장 막힘 */ }
  // 이 화면 메모리의 동네·현재 위치(이 창에서 찾은 점 포함, lib/region-store)도 처음으로.
  try { window.dispatchEvent(new Event("robom:forget")); } catch { /* 서버 */ }
}

/** 로그아웃: 이 브라우저(local) 또는 모든 기기(global). 사람에 딸린 저장은 지우고, 지난번 로그인 방법은 남긴다(R5 §4-4). */
export async function signOut(scope: "local" | "global" = "local") {
  const backend = await getAuthBackend();
  try { await backend?.signOut(scope); } catch { /* 서버가 안 받아도 이 브라우저에서는 지운다 */ }
  forgetThisBrowser(false);
  await refresh();
}

export function readLastProvider(): string | null {
  try { return window.localStorage.getItem(LAST_PROVIDER_KEY); } catch { return null; }
}
