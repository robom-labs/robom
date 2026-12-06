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

/** 로그아웃: 이 브라우저(local) 또는 모든 기기(global). 가입 초안은 지우고, 지난번 로그인 방법은 남긴다(R5 §4-4). */
export async function signOut(scope: "local" | "global" = "local") {
  const backend = await getAuthBackend();
  try { await backend?.signOut(scope); } catch { /* 서버가 안 받아도 이 브라우저에서는 지운다 */ }
  try {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key && (key.startsWith("robom:welcome-draft:") || key === SESSION_STORAGE_KEY)) window.localStorage.removeItem(key);
    }
    window.sessionStorage.removeItem(NEXT_KEY);
  } catch { /* 저장 막힘 */ }
  await refresh();
}

export function readLastProvider(): string | null {
  try { return window.localStorage.getItem(LAST_PROVIDER_KEY); } catch { return null; }
}
