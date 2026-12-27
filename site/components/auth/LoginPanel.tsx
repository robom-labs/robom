"use client";
// /login/ 오른쪽 카드: 카카오 · 네이버 · Google 버튼과 상태(연결 중·취소·오류·다른 브라우저·저장 막힘·다른 방법으로 가입된 계정).
// 빌드에 로그인 값이 없으면 버튼을 잠그고 "로그인 준비 중"을 그대로 알린다(날짜는 말하지 않음).
import { useEffect, useState, useSyncExternalStore } from "react";
import { IconArrowRight, IconClose, IconInfo, IconLock } from "@/components/icons";
import { A, Button, Chip } from "@/components/ui";
import { PROVIDERS, callbackDestination, getAuthBackend, getOnboardingStep, loginErrorFrom, providerInfo, safeNext, stepPath, type LoginError, type ProviderInfo, type ProviderKey } from "@/lib/auth";
import { LAST_PROVIDER_KEY, PENDING_PROVIDER_KEY } from "@/lib/auth/config";
import { PROVIDER_NAMES } from "@/lib/auth/providers";
import { signInWith, signOut, useSession } from "@/lib/auth/session";
import { mailto } from "@/lib/site";
import { useAuthAvailable, useInAppBrowser, useQueryParam } from "./hooks";
import { useLeaveAsk } from "./LeaveAsk";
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

/** where="home": 첫 화면 오른쪽 "로봄 시작하기" 카드(REVISION §47). 제목은 h2, 둘러보기 버튼 없음. */
export function LoginPanel({ where = "login" }: { where?: "login" | "home" }) {
  const Title = where === "home" ? "h2" : "h1";
  const available = useAuthAvailable();
  const session = useSession();
  const errorParam = loginErrorFrom(useQueryParam("e"));
  const nextParam = safeNext(useQueryParam("next"));
  const otherParam = providerInfo(useQueryParam("p"));
  const lastProvider = useSyncExternalStore(never, () => readStorage(LAST_PROVIDER_KEY), () => null) as ProviderKey | null;
  const pending = useSyncExternalStore(never, () => readStorage(PENDING_PROVIDER_KEY, "session"), () => null);
  const inApp = useInAppBrowser();
  const [connecting, setConnecting] = useState<ProviderKey | null>(null);
  const [localError, setLocalError] = useState<LoginError | null>(null), leave = useLeaveAsk();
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
      <div className="lgi-card au-card" data-state="unconfigured">
        <Chip tone="coral"><IconLock size={13} />로그인 준비 중</Chip>
        <Title id="lgi-title">로봄 시작하기</Title>
        <p className="au-sub">{where === "home" ? `${PROVIDER_NAMES}로 3초 가입` : "지금은 가입 없이 둘러보기"}</p>
        <div className="au-sso">
          {PROVIDERS.map((item) => (
            <button key={item.key} type="button" className="au-btn" data-p={item.key} aria-disabled="true" disabled>
              <span className="au-btn-mark"><ProviderMark provider={item.key} /></span>
              <span>{item.label}</span>
              <span className="au-btn-end"><IconLock size={16} /></span>
            </button>
          ))}
        </div>
        {where === "login" && <>
        <p className="lgi-or"><span>지금 볼 수 있는 곳</span></p>
        <div className="lgi-go">
          <Button variant="primary" size="lg" href="/today/">미리 보기 둘러보기<IconArrowRight size={18} /></Button>
          <Button size="lg" href="/races/">대회 보기</Button>
        </div>
        </>}
        <p className="lgi-legal"><A href="/terms/">이용약관</A><A href="/privacy/">개인정보 처리방침</A></p>
      </div>
    );
  }

  if (error === "other-provider" && otherParam && session.status === "signed-in") {
    return (
      <div className="lgi-card au-card" data-state="other-provider">
        <Title id="lgi-title">이미 가입한 계정이 있어요</Title>
        <p className="au-sub">이 브라우저의 지난 로그인 · {otherParam.name} · 기록 그대로</p>
        <div className="au-sso">
          <button type="button" className="au-btn" data-p={otherParam.key} data-busy={connecting === otherParam.key || undefined} onClick={() => leave.ask(() => void continueWith(otherParam))} disabled={Boolean(connecting)}>
            <span className="au-btn-mark"><ProviderMark provider={otherParam.key} /></span>
            <span>{connecting === otherParam.key ? <><span className="au-spin" aria-hidden="true" />{otherParam.name} 연결 중</> : `${otherParam.name}로 계속하기`}</span>
            <span className="au-btn-end" />
          </button>
        </div>
        <p className="au-alt"><A href="/welcome/terms/">이 계정으로 새로 시작</A></p>
        {leave.sheet}
        <p className="au-foot">다른 로그인 방법 연결 · 설정 › 계정</p>
      </div>
    );
  }

  const pendingInfo = providerInfo(pending);
  return (
    <div className="lgi-card au-card" data-state={connecting ? "connecting" : error ?? "ready"}>
      <Title id="lgi-title">로봄 시작하기</Title>
      <p className="au-pill"><svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>휴대폰 앱과 같은 계정</p>

      {error === "cancelled" && <Notice tone="info" title={`${pendingInfo ? `${pendingInfo.name} ` : ""}로그인 취소`}>다른 방법도 가능</Notice>}
      {error === "error" && (
        <Notice tone="error" title={`${pendingInfo ? `${pendingInfo.name} ` : ""}연결 실패`} action={pendingInfo ? <button type="button" className="au-retry" onClick={() => void start(pendingInfo)}>다시 시도</button> : undefined}>
          잠시 뒤 다시 · <a href={mailto("로봄 로그인 문의")}>문의하기</a>
        </Notice>
      )}
      {error === "other-browser" && <Notice tone="error" title="처음 연 브라우저에서 다시 시도">다른 앱·브라우저로 넘어가면 이어 가기 불가</Notice>}
      {error === "full" && <Notice tone="error" title="저장 공간이 부족해요">이 브라우저에 다른 계정의 기록이 있어요. 그 계정으로 로그인하거나 다른 브라우저로 여세요.</Notice>}
      {error === "storage" && <Notice tone="error" title="이 브라우저는 로그인 저장 불가">비공개 창 · 사이트 저장 꺼짐 · 보통 창에서 열기</Notice>}
      {error === "deleted" && <Notice tone="error" title="탈퇴 요청한 계정">보통 15분 안 삭제 · 되살리기 없음 · <a href={mailto("로봄 계정 탈퇴 문의")}>문의하기</a></Notice>}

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
              {item.key === "google" && inApp && <p className="au-inapp"><IconInfo size={14} />앱 안 브라우저는 Google 로그인 불가 · Chrome·Safari에서 열기</p>}
            </div>
          );
        })}
      </div>
      {connecting && (
        <p className="au-wait" role="status">{providerInfo(connecting)?.name} 창이 안 보이면 <button type="button" onClick={() => { const info = providerInfo(connecting); setConnecting(null); if (info) void start(info); }}>다시 열기</button><span aria-hidden="true">|</span><button type="button" onClick={() => setConnecting(null)}>취소</button></p>
      )}
      <p className="au-foot">처음이면 가입 · 있으면 로그인 · 비밀번호 없음</p>
      <p className="lgi-legal"><A href="/terms/">이용약관</A><A href="/privacy/">개인정보 처리방침</A></p>
    </div>
  );
}
