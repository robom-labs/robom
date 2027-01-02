"use client";
// 회원 화면 문지기(R5 §4-7). AppShell 이 미리 보기 화면을 이걸로 감싼다.
// - 쪽마다 손님·회원 규칙은 page-rules.ts 표 하나(대개편 0-B): 오늘·훈련·도구·사전·모임은 손님도 그대로, 기록·내 정보·설정은 로그인 안내.
//   손님이 저장하려 하면 그때 로그인 시트(LoginSheet · useRequireLogin). 확인 중(로그인 표시 있음)이면 예시 대신 뼈대.
// - 로그인 준비 중(시험 빌드): 지금 미리 보기 그대로(children).
// - 로그인 + 가입 덜 마침: 빠진 단계로 보낸다.
// - 로그인 + 가입 마침: 예시 자료(피리)를 숨기고 내 자료 또는 빈 상태·첫 방문 모습을 보여 준다. 예시 숫자는 회원에게 보이지 않는다.
import { Suspense, lazy, useEffect, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/ds";
import { IconArrowRight, IconLog, IconMe, IconMeet, IconPlan } from "@/components/icons";
import type { NavKey } from "@/components/shell/nav";
import { A } from "@/components/ui/A";
import { Button, Card, Chip, EmptyState, PageHeader, buttonClass } from "@/components/ui";
import { WEEKDAYS, PLAN_ENGINE_VERSION } from "@/data/welcome-plan";
import { getAuthBackend, saveFirstPlan, type MemberToday as MemberData } from "@/lib/auth";
import { AUTH_CONFIGURED } from "@/lib/auth/config";
import { PROVIDER_NAMES } from "@/lib/auth/providers";
import { adoptRegion } from "@/lib/region-store";
import { useLiveDb } from "@/components/meet/live-db";
import { PlanStart, startPlanJson, type StartChoice } from "@/components/plan/PlanStart";
import type { MadePlan } from "@/data/plan-maker";
import { MemberGoals } from "./MemberGoals";
import { useMemberView } from "./member";
import { useAuthAvailable } from "./hooks";
import { ruleOf } from "./page-rules";
import { MemberTodaySlotsContext } from "./member-today-slots";

const noSubscribe = () => () => {};
// 모임 실시간 자료·러닝 온도 칸은 그 화면의 회원에게만 — 늦게 받아 모든 쪽에 모임 코드·장소 목록이 실리지 않게(대개편 0-B).
const LiveMeetProvider = lazy(() => import("@/components/meet/live").then((mod) => ({ default: mod.LiveMeetProvider })));
const MemberTemp = lazy(() => import("./MemberTemp").then((mod) => ({ default: mod.MemberTemp })));
/** 이 브라우저에 로그인 표시가 있나(SessionHint 가 그리기 전에 붙임). 서버·첫 렌더는 false. */
const hinted = () => document.documentElement.dataset.member === "1";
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
      >{`${LOGIN_COPY[page] ?? "내 자료는 로그인한 뒤에 보여요."} ${PROVIDER_NAMES}로 3초면 가입돼요.`}</EmptyState>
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

/** 플랜 시작하기(§57): 고른 플랜을 저장하고 이 화면(/plan/)을 다시 연다. 오늘로 보내지 않는다. */
async function saveStartPlan(plan: MadePlan, choice: StartChoice) {
  const backend = await getAuthBackend();
  const error = backend ? await saveFirstPlan(backend, { title: plan.name, startOn: plan.start, endOn: plan.end, engineVersion: PLAN_ENGINE_VERSION, plan: startPlanJson(plan, choice) }) : { message: "no backend" };
  if (error) return false;
  window.location.reload();
  return true;
}

/** 내 플랜(회원): 이름 · 기간 · 이번 주 할 일. 주간 달력 전체는 §51 순서대로 다음에. */
function MemberPlan({ data }: { data: MemberData }) {
  const plan = data.plan!;
  const week = sessionsOf(data);
  const today = kstIso();
  return (
    <Card as="section" className="plan-mine" aria-labelledby="plan-mine-title">
      <span className="plan-go-icon" aria-hidden="true"><IconPlan size={28} /></span>
      <div>
        <h2 id="plan-mine-title">{plan.title}</h2>
        <p className="num">{plan.startOn.replaceAll("-", ".")} ~ {plan.endOn.replaceAll("-", ".")}</p>
      </div>
      {week.length > 0 && (
        <ul className="plan-mine-week" aria-label="1주차 할 일">
          {week.map((s) => (
            <li key={s.date} className={s.date === today ? "is-today" : s.date < today ? "is-past" : ""}>
              <span className="num">{Number(s.date.slice(5, 7))}/{Number(s.date.slice(8, 10))} {WEEKDAYS[s.day]}</span>
              <b>{s.title}</b>
              <small>{s.minutes}분 · {s.detail}</small>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function MemberEmpty({ page, data }: { page: NavKey; data: MemberData }) {
  if (page === "plan") {
    return (
      <>
        <PageHeader title="플랜" />
        {data.plan ? <MemberPlan data={data} /> : <PlanStart onStart={saveStartPlan} />}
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
        <Suspense fallback={null}><MemberTemp /></Suspense>
      </>
    );
  }
  if (ruleOf(page).live) {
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
  const isHinted = useSyncExternalStore(noSubscribe, hinted, () => false);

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
  const rule = ruleOf(page);
  if (view.status === "member" && rule.live && liveDb && view.data.userId) {
    return (
      <div key="member-live" className="mb-view mb-live" data-page={page}>
        <Suspense fallback={<Skeleton lines={4} height={240} />}>
          <LiveMeetProvider db={liveDb} user={{ id: view.data.userId, nickname: view.data.nickname, regionLabel: view.data.regionLabel }}>{children}</LiveMeetProvider>
        </Suspense>
      </div>
    );
  }
  if (view.status === "member" && rule.live && liveDb === undefined) {
    return <div key="member-wait" className="mb-view" data-page={page}><PageHeader title="모임" /><Skeleton lines={4} height={240} /></div>;
  }
  if (view.status === "member" && rule.member === "mine") {
    return <div key="member" className="mb-view" data-page={page}><MemberEmpty page={page} data={view.data} /></div>;
  }
  // 로그인 표시가 있는 브라우저가 확인 중이면 예시 자료 대신 뼈대(급한 것 4: 피리 자료가 잠깐 보이던 것).
  if (view.status === "loading" && isHinted && rule.hold) {
    return <div key="checking" className="mb-view" data-page={page}><Skeleton lines={5} height={320} label="내 자료 불러오는 중" /></div>;
  }
  if (authAvailable && view.status === "guest" && rule.guest === "login") {
    return <div key="login-first" className="mb-view" data-page={page}><LoginFirst page={page} /></div>;
  }
  // 내 정보와 설정의 예시 러너(피리)는 시험 빌드에서만(546). 서버가 만든 쪽에도 안 넣는다: 검색 로봇과 AI 가 진짜 사람의 기록으로 읽었다.
  if (AUTH_CONFIGURED && rule.guest === "login") {
    return <div key="login-wait" className="mb-view" data-page={page}>{view.status === "loading" ? <LoginFirst page={page} /> : children}</div>;
  }
  // 손님(로그인 준비 중 빌드) 또는 확인 중: 미리 보기. 이 브라우저에 세션 표시가 있으면 확인이 끝날 때까지 예시 자료를 가린다(CSS .mb-preview).
  return <div key="preview" className="mb-preview" data-swap={rule.member === "mine" || undefined}>{children}</div>;
}
