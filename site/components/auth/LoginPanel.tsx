"use client";
// /login/ 오른쪽 카드: 카카오 · 네이버 · Google 버튼과 상태(연결 중·취소·오류·다른 브라우저·저장 막힘·다른 방법으로 가입된 계정).
// 빌드에 로그인 값이 없으면 버튼을 잠그고 "로그인 준비 중"을 그대로 알린다(날짜는 말하지 않음).
import { useEffect, useState, useSyncExternalStore } from "react";
import { IconArrowRight, IconClose, IconInfo, IconLock } from "@/components/icons";
import { A, Button, Chip } from "@/components/ui";
import { PROVIDERS, callbackDestination, getAuthBackend, getOnboardingStep, loginErrorFrom, providerInfo, safeNext, stepPath, type LoginError, type ProviderInfo, type ProviderKey } from "@/lib/auth";
import { LAST_PROVIDER_KEY, PENDING_PROVIDER_KEY } from "@/lib/auth/config";
import { signInWith, signOut, useSession } from "@/lib/auth/session";
import { mailto } from "@/lib/site";
import { useAuthAvailable, useInAppBrowser, useQueryParam } from "./hooks";
import { ProviderMark } from "./ProviderMark";

const never = () => () => {};
function readStorage(key: string, kind: "local" | "session" = "local") {
  try { return (kind === "local" ? window.localStorage : window.sessionStorage).getItem(key); } catch { return null; }
}

function Notice({ tone, title, children, action }: { tone: "info" | "error"; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="au-notice" data-tone={tone} role={tone === "error" ? "alert" : "status"}>
      <span className="au-notice-ic" aria-hidden="true">{tone === "error" ? "!" : <IconClose size={14} strokeWidth={2.4} />}</span>
      <div><b>{title}</b>{children && <p>{children}</p>}</div>
      {action}
    </div>
  );
}

export function LoginPanel() {
  const available = useAuthAvailable();
  const session = useSession();
  const errorParam = loginErrorFrom(useQueryParam("e"));
  const nextParam = safeNext(useQueryParam("next"));
  const otherParam = providerInfo(useQueryParam("p"));
  const lastProvider = useSyncExternalStore(never, () => readStorage(LAST_PROVIDER_KEY), () => null) as ProviderKey | null;
  const pending = useSyncExternalStore(never, () => readStorage(PENDING_PROVIDER_KEY, "session"), () => null);
  const inApp = useInAppBrowser();
  const [connecting, setConnecting] = useState<ProviderKey | null>(null);
  const [localError, setLocalError] = useState<LoginError | null>(null);
  const error = localError ?? errorParam;

  // 이미 로그인한 사람은 로그인 화면을 다시 보지 않는다(R5 §3 규칙 9). "다른 방법으로 가입된 계정" 안내 중일 때만 머문다.
  useEffect(() => {
    if (session.status !== "signed-in" || error === "other-provider" || error === "deleted") return;
    let live = true;
    void getAuthBackend().then(async (backend) => {
      if (!backend || !live) return;
      const { state } = await getOnboardingStep(backend);
      const goal = callbackDestination(state, nextParam);
      if (!live) return;
      window.location.replace(goal.kind === "welcome" ? stepPath(goal.step) : goal.kind === "member" ? goal.path : "/login/?e=deleted");
    });
    return () => { live = false; };
  }, [session.status, error, nextParam]);

  // 공급자 창에서 돌아오지 않고 탭으로 돌아오면(뒤로 가기) 연결 중 표시를 푼다.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => { if (event.persisted) setConnecting(null); };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function start(provider: ProviderInfo) {
    if (connecting) return;
    setLocalError(null);
    setConnecting(provider.key);
    const outcome = await signInWith(provider, nextParam);
    if (!outcome.ok) {
      setConnecting(null);
      setLocalError(outcome.reason === "storage" ? "storage" : "error");
    }
  }

  async function continueWith(provider: ProviderInfo) {
    setConnecting(provider.key);
    await signOut("local");
    const outcome = await signInWith(provider, nextParam);
    if (!outcome.ok) { setConnecting(null); setLocalError("error"); }
  }

  if (!available) {
    return (
      <div className="lg-card au-card" data-state="unconfigured">
        <Chip tone="coral"><IconLock size={13} />로그인 준비 중</Chip>
        <h1 id="lg-title">로봄 시작하기</h1>
        <p className="au-sub">로그인 준비 중이에요. 지금은 가입 없이 둘러볼 수 있어요.</p>
        <div className="au-sso">
          {PROVIDERS.map((item) => (
            <button key={item.key} type="button" className="au-btn" data-p={item.key} aria-disabled="true" disabled>
              <span className="au-btn-mark"><ProviderMark provider={item.key} /></span>
              <span>{item.label}</span>
              <span className="au-btn-end"><IconLock size={16} /></span>
            </button>
          ))}
        </div>
        <p className="lg-or"><span>지금 볼 수 있는 곳</span></p>
        <div className="lg-go">
          <Button variant="primary" size="lg" href="/today/">미리 보기 둘러보기<IconArrowRight size={18} /></Button>
          <Button size="lg" href="/races/">대회 보기</Button>
        </div>
        <p className="lg-legal"><A href="/terms/">이용약관</A><A href="/privacy/">개인정보 처리방침</A></p>
      </div>
    );
  }

  if (error === "other-provider" && otherParam && session.status === "signed-in") {
    return (
      <div className="lg-card au-card" data-state="other-provider">
        <h1 id="lg-title">이미 가입한 계정이 있어요</h1>
        <p className="au-sub">이 브라우저에서는 {otherParam.name}(으)로 로그인했었어요. 전에 쓰던 방법으로 로그인하면 기록이 그대로 있어요.</p>
        <div className="au-sso">
          <button type="button" className="au-btn" data-p={otherParam.key} data-busy={connecting === otherParam.key || undefined} onClick={() => void continueWith(otherParam)} disabled={Boolean(connecting)}>
            <span className="au-btn-mark"><ProviderMark provider={otherParam.key} /></span>
            <span>{connecting === otherParam.key ? <><span className="au-spin" aria-hidden="true" />{otherParam.name} 연결 중</> : `${otherParam.name}로 계속하기`}</span>
            <span className="au-btn-end" />
          </button>
        </div>
        <p className="au-alt"><A href="/welcome/terms/">이 계정으로 새로 시작하기</A></p>
        <p className="au-foot">다른 로그인 방법 연결은 가입한 뒤 설정 › 계정에서 할 수 있어요</p>
      </div>
    );
  }

  const pendingInfo = providerInfo(pending);
  return (
    <div className="lg-card au-card" data-state={connecting ? "connecting" : error ?? "ready"}>
      <h1 id="lg-title">로봄 시작하기</h1>
      <p className="au-pill"><svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>휴대폰 앱과 같은 계정이에요</p>

      {error === "cancelled" && <Notice tone="info" title={`${pendingInfo ? `${pendingInfo.name} ` : ""}로그인을 취소했어요`}>다른 방법으로도 시작할 수 있어요</Notice>}
      {error === "error" && (
        <Notice tone="error" title={`${pendingInfo ? `${pendingInfo.name}에 ` : ""}연결하지 못했어요`} action={pendingInfo ? <button type="button" className="au-retry" onClick={() => void start(pendingInfo)}>다시 시도</button> : undefined}>
          잠깐 문제가 생겼어요. 잠시 뒤 다시 해 주세요 · <a href={mailto("로봄 로그인 문의")}>문의하기</a>
        </Notice>
      )}
      {error === "other-browser" && <Notice tone="error" title="로그인을 시작한 브라우저에서 다시 눌러 주세요">다른 앱이나 브라우저로 넘어가면 로그인을 이어 갈 수 없어요</Notice>}
      {error === "storage" && <Notice tone="error" title="이 브라우저에서는 로그인을 기억할 수 없어요">비공개 창이거나 사이트 저장이 꺼져 있어요. 보통 창에서 열어 주세요</Notice>}
      {error === "deleted" && <Notice tone="error" title="탈퇴를 요청한 계정이에요">되돌리고 싶으면 <a href={mailto("로봄 계정 탈퇴 문의")}>문의하기</a>로 알려 주세요</Notice>}

      <div className="au-sso" aria-busy={Boolean(connecting)}>
        {PROVIDERS.map((item) => {
          const busy = connecting === item.key;
          return (
            <div key={item.key} className="au-sso-row">
              <button type="button" className="au-btn" data-p={item.key} data-busy={busy || undefined} data-dim={(connecting && !busy) || undefined} disabled={Boolean(connecting)} onClick={() => void start(item)}>
                <span className="au-btn-mark"><ProviderMark provider={item.key} /></span>
                <span>{busy ? <><span className="au-spin" aria-hidden="true" />{item.name} 연결 중</> : item.label}</span>
                <span className="au-btn-end">{lastProvider === item.key && !busy && <small className="au-recent">최근 사용</small>}</span>
              </button>
              {item.key === "google" && inApp && <p className="au-inapp"><IconInfo size={14} />Google은 이 앱 안에서 로그인을 막아요. Chrome·Safari에서 열어 주세요</p>}
            </div>
          );
        })}
      </div>
      {connecting && (
        <p className="au-wait" role="status">{providerInfo(connecting)?.name} 창이 안 보이면 <button type="button" onClick={() => { const info = providerInfo(connecting); setConnecting(null); if (info) void start(info); }}>다시 열기</button><span aria-hidden="true">|</span><button type="button" onClick={() => setConnecting(null)}>취소</button></p>
      )}
      <p className="au-foot">처음이면 가입, 이미 있으면 로그인돼요 · 이메일·비밀번호는 받지 않아요</p>
      <p className="lg-legal"><A href="/terms/">이용약관</A><A href="/privacy/">개인정보 처리방침</A><A href="/today/">둘러보기만 할게요</A></p>
    </div>
  );
}
