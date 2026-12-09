"use client";
// 회원 화면 문지기(R5 §4-7). AppShell 이 미리 보기 화면을 이걸로 감싼다.
// - 손님(로그인이 켜진 빌드): 오늘·기록·훈련·플랜·내 정보·설정은 "로그인하고 시작해요"(REVISION §47). 모임은 목록을 그대로 보여 준다.
// - 로그인 준비 중(시험 빌드): 지금 미리 보기 그대로(children).
// - 로그인 + 가입 덜 마침: 빠진 단계로 보낸다.
// - 로그인 + 가입 마침: 예시 자료(피리)를 숨기고 내 자료 또는 빈 상태·첫 방문 모습을 보여 준다. 예시 숫자는 회원에게 보이지 않는다.
import { useEffect, useState, useSyncExternalStore } from "react";
import { IconArrowRight, IconLog, IconMe, IconMeet, IconPlan } from "@/components/icons";
import type { NavKey } from "@/components/shell/nav";
import { A } from "@/components/ui/A";
import { Button, Card, Chip, EmptyState, PageHeader, buttonClass } from "@/components/ui";
import { DEFAULT_ANSWERS, WEEKDAYS, buildPreviewPlan, kstToday, normalizeAnswers, orderedPicks, planJson, type PlanPick } from "@/data/welcome-plan";
import { getAuthBackend, saveFirstPlan, welcomeDraftKey, type MemberToday as MemberData } from "@/lib/auth";
import { adoptRegion } from "@/lib/region-store";
import { LiveMeetProvider, useLiveDb } from "@/components/meet/live";
import { MemberGoals } from "./MemberGoals";
import { MemberTemp } from "./MemberTemp";
import { useMemberView } from "./member";
import { useAuthAvailable } from "./hooks";
import { MemberTodaySlotsContext } from "./member-today-slots";

/** 회원이면 내 자료로 바꾸는 화면. 여기 없는 화면(훈련법·설정)은 원래 내용을 그대로 두고 미리 보기 띠만 사라진다. */
const SWAP: readonly NavKey[] = ["today", "log", "plan", "me", "meet", "chat"];
// 모임·톡방(§55·§56): 메뉴 칸은 둘이지만 같은 진짜 자료(실시간 대화)를 쓴다.
const MEET_PAGES: readonly NavKey[] = ["meet", "chat"];
const noSubscribe = () => () => {};
/** 로그인해야 보는 화면(§47). 로그인 값이 없는 빌드는 미리 보기로 둔다. */
const LOGIN_ONLY: readonly NavKey[] = ["today", "log", "train", "plan", "me", "settings"];
const LOGIN_COPY: Partial<Record<NavKey, string>> = {
  today: "오늘 뛰기 좋은 시간과 옷차림을 내 동네로 알려 드려요.",
  log: "달린 기록이 이곳에 한데 모여요.",
  train: "내 실력에 맞춘 훈련법을 골라 드려요.",
  plan: "목표 대회까지 주마다 할 일을 짜 드려요.",
  me: "내 기록·목표·배지를 한 곳에서 봐요.",
  settings: "알림·동네·계정을 바꿀 수 있어요.",
};

/** 손님이 회원 화면에 왔을 때(§47): 예시 미리 보기 대신 로그인 안내. 로그인 뒤 이 주소로 돌아온다. */
function LoginFirst({ page }: { page: NavKey }) {
  // 로그인 뒤 돌아올 주소(서버에서는 오늘).
  const next = useSyncExternalStore(noSubscribe, () => window.location.pathname + window.location.hash, () => "/today/");
  return (
    <div className="mb-login-first" data-page={page}>
      <EmptyState
        title="로그인하고 시작해요"
        icon={<IconMe size={28} />}
        action={<a className={buttonClass({ variant: "primary", size: "lg" })} href={`/login/?next=${encodeURIComponent(next)}`}>로그인·가입하기<IconArrowRight size={18} /></a>}
      >{`${LOGIN_COPY[page] ?? "내 자료는 로그인한 뒤에 보여요."} 카카오·네이버·Google로 3초면 가입돼요.`}</EmptyState>
      <p className="mb-login-open">로그인 없이도 <A href="/races/">대회 달력</A>·<A href="/places/">러닝 코스</A>·<A href="/meet/">모임</A>은 볼 수 있어요.</p>
    </div>
  );
}

type Session = { date: string; day: number; title: string; minutes: number; detail: string };
function sessionsOf(data: MemberData): Session[] {
  const plan = data.plan?.plan as { week1?: Session[] } | undefined;
  return Array.isArray(plan?.week1) ? plan!.week1 : [];
}
function kstIso() {
  return new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
}

/** L2 "플랜 고르기 3개"(§39): 원하는 사람만. 서버에 저장된 질문 답(목표 순서·요일)으로 짠다(§15-3). 없으면 이 브라우저 초안. */
/** 플랜 고르기 3개(§39). 오늘 화면에서는 뺐다(§57) — 플랜 화면 "플랜 시작하기"가 쓸 수 있게 남겨 둔다. */
export function PlanPicker({ userId, quiz }: { userId: string | null; quiz: unknown }) {
  const [busy, setBusy] = useState<PlanPick | null>(null);
  const [failed, setFailed] = useState(false);
  const answers = (() => {
    if (quiz) return normalizeAnswers(quiz);
    try { const raw = userId && typeof window !== "undefined" ? window.localStorage.getItem(welcomeDraftKey(userId)) : null; if (raw) return normalizeAnswers(JSON.parse(raw).answers); } catch { /* 기본 요일 */ }
    return DEFAULT_ANSWERS;
  })();
  async function pick(key: PlanPick) {
    setBusy(key);
    setFailed(false);
    const plan = buildPreviewPlan(answers, kstToday(), key);
    const backend = await getAuthBackend();
    const error = backend ? await saveFirstPlan(backend, { title: plan.name, startOn: plan.startOn, endOn: plan.endOn, engineVersion: plan.engineVersion, plan: planJson(plan) }) : { message: "no backend" };
    if (error) { setBusy(null); setFailed(true); return; }
    window.location.reload();
  }
  return (
    <>
      <ul className="mb-picks" id="plan-pick">
        {orderedPicks(answers.goals).map((item) => (
          <li key={item.key}>
            <button type="button" onClick={() => void pick(item.key)} disabled={Boolean(busy)} aria-busy={busy === item.key || undefined}>
              <b>{item.title}</b><small>{busy === item.key ? "만드는 중" : item.sub}</small>{busy === item.key ? <span className="au-spin" aria-hidden="true" /> : <IconArrowRight size={16} />}
            </button>
          </li>
        ))}
      </ul>
      {failed && <p className="wc-err" role="alert">저장 실패 · 다시 선택</p>}
    </>
  );
}

/** 오늘(§57): 위 칸(답 문장 · 점수 카드)과 옷차림·날씨는 오늘 화면(TodayScreen) 그대로. 회원 플랜이 있으면 오른쪽 칸에 오늘(다음) 할 일 하나.
 *  "처음 할 일"·플랜 고르기·휴대폰 칸은 뺐다(오늘 화면은 오늘 할 일만). 플랜 시작은 플랜 화면에서. */
function memberTodaySlots(data: MemberData) {
  const sessions = sessionsOf(data);
  const today = kstIso();
  const next = sessions.find((item) => item.date >= today) ?? null;
  const isToday = next?.date === today;
  const left = data.plan && next ? (
    <Card as="section" className="mb-first" aria-labelledby="mb-first-h">
      <p className="mb-cap"><Chip tone="coral">{isToday ? "오늘" : `${WEEKDAYS[next.day]}요일`}</Chip>{data.plan.title}</p>
      <h2 id="mb-first-h">{next.title}</h2>
      <p className="mb-detail"><b className="num">{next.minutes}</b>분 · {next.detail}</p>
    </Card>
  ) : null;
  return { left, right: null };
}

function MemberEmpty({ page, data }: { page: NavKey; data: MemberData }) {
  if (page === "plan") {
    return (
      <>
        <PageHeader title="플랜" />
        <Card>
          {data.plan ? (
            <EmptyState icon={<IconPlan size={28} />} title={data.plan.title} action={<Button variant="primary" href="/today/">오늘 훈련 보기</Button>}>
              {data.plan.startOn.replaceAll("-", ".")} ~ {data.plan.endOn.replaceAll("-", ".")} · 주간 계획은 휴대폰 앱과 함께
            </EmptyState>
          ) : (
            <EmptyState icon={<IconPlan size={28} />} title="아직 플랜이 없어요" action={<Button variant="primary" href="/plan/new/">플랜 고르기</Button>}>첫 5K · 10K 60분 · 하프 중 하나</EmptyState>
          )}
        </Card>
      </>
    );
  }
  if (page === "me") {
    return (
      <>
        <PageHeader title="내 정보" />
        <Card>
          <EmptyState icon={<IconMe size={28} />} title={`${data.nickname ?? "러너"} · Lv. 1`} action={<Button variant="primary" href="/settings/">설정 · 계정</Button>}>
            {data.regionLabel ? `${data.regionLabel} 러너 · ` : ""}레벨·배지·러닝 온도는 첫 달리기 뒤
          </EmptyState>
        </Card>
        <MemberGoals />
        <MemberTemp />
      </>
    );
  }
  if (MEET_PAGES.includes(page)) {
    return (
      <>
        <PageHeader title="모임" />
        <Card><EmptyState icon={<IconMeet size={28} />} title="아직 들어간 모임이 없어요" action={<Button variant="primary" href="/places/">내 동네 러닝 코스 보기</Button>}>모임·톡방은 휴대폰 앱과 함께</EmptyState></Card>
      </>
    );
  }
  return (
    <>
      <PageHeader title="기록" />
      <Card><EmptyState icon={<IconLog size={28} />} title="아직 기록이 없어요" action={<Button variant="primary" href="/today/">오늘 보기</Button>}>앱으로 달린 기록이 여기에</EmptyState></Card>
    </>
  );
}

export function MemberGate({ page, children }: { page: NavKey; children: React.ReactNode }) {
  const view = useMemberView();
  const liveDb = useLiveDb();
  const authAvailable = useAuthAvailable();

  useEffect(() => {
    if (view.status === "incomplete") window.location.replace(view.redirect);
    // 이 브라우저에서 동네를 안 골랐으면 가입 때 고른 내 동네로(§1-3 "기본은 늘 내 동네").
    if (view.status === "member") adoptRegion(view.data.regionLabel);
  }, [view]);

  if (view.status === "member" && page === "today") {
    // 오늘은 화면 틀(위 띠·오른쪽 옷차림·날씨)을 그대로 두고 회원 칸만 넣는다(§4-17).
    return <div key="member" className="mb-view" data-page={page}><MemberTodaySlotsContext.Provider value={memberTodaySlots(view.data)}>{children}</MemberTodaySlotsContext.Provider></div>;
  }
  // 16단계: 서버 값이 있는 빌드의 회원은 모임·톡방을 진짜 자료로(같은 화면, 미리 보기 띠·예시 자료 없음).
  if (view.status === "member" && MEET_PAGES.includes(page) && liveDb && view.data.userId) {
    return (
      <div key="member-live" className="mb-view mb-live" data-page={page}>
        <LiveMeetProvider db={liveDb} user={{ id: view.data.userId, nickname: view.data.nickname, regionLabel: view.data.regionLabel }}>{children}</LiveMeetProvider>
      </div>
    );
  }
  if (view.status === "member" && MEET_PAGES.includes(page) && liveDb === undefined) {
    return <div key="member-wait" className="mb-view" data-page={page}><PageHeader title="모임" /><p className="mb-hello" role="status">불러오는 중</p></div>;
  }
  if (view.status === "member" && SWAP.includes(page)) {
    return <div key="member" className="mb-view" data-page={page}><MemberEmpty page={page} data={view.data} /></div>;
  }
  if (authAvailable && view.status === "guest" && LOGIN_ONLY.includes(page)) {
    return <div key="login-first" className="mb-view" data-page={page}><LoginFirst page={page} /></div>;
  }
  // 손님(로그인 준비 중 빌드) 또는 확인 중: 미리 보기. 이 브라우저에 세션 표시가 있으면 확인이 끝날 때까지 예시 자료를 가린다(CSS .mb-preview).
  return <div key="preview" className="mb-preview" data-swap={SWAP.includes(page) || undefined}>{children}</div>;
}
