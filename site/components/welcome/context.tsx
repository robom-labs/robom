"use client";
// 가입 4단계가 같이 쓰는 것: 로그인 창구, 내 가입 상태, 질문 답 초안(브라우저), 다음 단계로 가기.
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_ANSWERS, normalizeAnswers, type QuizAnswers } from "@/data/welcome-plan";
import { getAuthBackend, getOnboardingStep, guardStep, nextStep, stepPath, welcomeDraftKey, type AuthBackend, type AuthUser, type SignupState, type WelcomeStep } from "@/lib/auth";
import { NEXT_KEY } from "@/lib/auth/config";
import { safeNext } from "@/lib/auth/steps";

export type WelcomeDraft = { answers: QuizAnswers; nickname?: string; regionKey?: string };
const EMPTY_DRAFT: WelcomeDraft = { answers: DEFAULT_ANSWERS };

export type WelcomePhase = "loading" | "unconfigured" | "leaving" | "ready" | "error";

type Ctx = {
  step: WelcomeStep;
  phase: WelcomePhase;
  backend: AuthBackend | null;
  user: AuthUser | null;
  state: SignupState | null;
  draft: WelcomeDraft;
  setDraft: (update: (draft: WelcomeDraft) => WelcomeDraft) => void;
  saved: boolean;
  markSaved: () => void;
  /** 서버 상태를 다시 읽는다(저장 뒤). */
  reload: () => Promise<SignupState | null>;
  /** 다음 단계(또는 다 끝나면 오늘·원래 가려던 곳)로. */
  goNext: (from?: WelcomeStep) => void;
  go: (path: string) => void;
};

const WelcomeContext = createContext<Ctx | null>(null);
export function useWelcome() {
  const ctx = useContext(WelcomeContext);
  if (!ctx) throw new Error("useWelcome outside WelcomeProvider");
  return ctx;
}

// 초안 저장소: 사용자마다 다른 열쇠, 같은 탭 안에서는 바로 반영.
const draftListeners = new Set<() => void>();
const draftCache = new Map<string, WelcomeDraft>();
function readDraft(userId: string | null): WelcomeDraft {
  if (!userId) return EMPTY_DRAFT;
  if (draftCache.has(userId)) return draftCache.get(userId)!;
  let draft = EMPTY_DRAFT;
  try {
    const raw = window.localStorage.getItem(welcomeDraftKey(userId));
    if (raw) { const parsed = JSON.parse(raw) as WelcomeDraft; draft = { ...EMPTY_DRAFT, ...parsed, answers: parsed.answers ? normalizeAnswers(parsed.answers) : DEFAULT_ANSWERS }; }
  } catch { /* 처음 */ }
  draftCache.set(userId, draft);
  return draft;
}
function writeDraft(userId: string, draft: WelcomeDraft) {
  draftCache.set(userId, draft);
  try { window.localStorage.setItem(welcomeDraftKey(userId), JSON.stringify(draft)); } catch { /* 이 화면에서만 유지 */ }
  draftListeners.forEach((listener) => listener());
}

export function finishTarget() {
  try { const next = safeNext(window.sessionStorage.getItem(NEXT_KEY)); if (next) { window.sessionStorage.removeItem(NEXT_KEY); return next; } } catch { /* 없음 */ }
  return "/today/";
}

export function WelcomeProvider({ step, children }: { step: WelcomeStep; children: React.ReactNode }) {
  const [phase, setPhase] = useState<WelcomePhase>("loading");
  const [backend, setBackend] = useState<AuthBackend | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [state, setState] = useState<SignupState | null>(null);
  const [saved, setSaved] = useState(false);
  const userId = user?.id ?? null;
  const draft = useSyncExternalStore(
    (listener) => { draftListeners.add(listener); return () => draftListeners.delete(listener); },
    () => readDraft(userId),
    () => EMPTY_DRAFT,
  );

  const go = useCallback((path: string) => { setPhase("leaving"); window.location.assign(path); }, []);

  useEffect(() => {
    let live = true;
    void (async () => {
      const found = await getAuthBackend();
      if (!live) return;
      if (!found) return setPhase("unconfigured");
      const me = await found.getUser().catch(() => null);
      if (!me) { setPhase("leaving"); window.location.replace("/login/"); return; }
      const result = await getOnboardingStep(found).catch(() => null);
      if (!live) return;
      if (!result) return setPhase("error");
      const redirect = guardStep(step, result.state);
      if (redirect === "member") { setPhase("leaving"); window.location.replace(result.state.deletionPending ? "/login/?e=deleted" : "/today/"); return; }
      // 약관이 바뀐 기존 회원(프로필 있음·약관 판 없음)은 guardStep 이 약관 화면에 그대로 둔다. 끝나면 원래 가려던 곳으로.
      // 질문까지 끝낸 회원이 약관·프로필을 다시 열면 질문으로 끌고 가지 않고 휴대폰 안내(안 봤으면) 또는 오늘로(대개편 10 · measure).
      if (redirect === "quiz" && result.state.quizOk) { setPhase("leaving"); window.location.replace(result.state.appSeen ? "/today/" : stepPath("app")); return; }
      if (redirect) { setPhase("leaving"); window.location.replace(stepPath(redirect)); return; }
      setBackend(found); setUser(me); setState(result.state); setPhase("ready");
    })();
    return () => { live = false; };
  }, [step]);

  const value: Ctx = {
    step, phase, backend, user, state, draft, saved,
    setDraft: (update) => { if (userId) { writeDraft(userId, update(readDraft(userId))); setSaved(true); } },
    markSaved: () => setSaved(true),
    reload: async () => {
      if (!backend) return null;
      const result = await getOnboardingStep(backend).catch(() => null);
      if (result) setState(result.state);
      return result?.state ?? null;
    },
    goNext: (from = step) => {
      const after = nextStep(from);
      go(after ? stepPath(after) : finishTarget());
    },
    go,
  };
  return <WelcomeContext.Provider value={value}>{children}</WelcomeContext.Provider>;
}
