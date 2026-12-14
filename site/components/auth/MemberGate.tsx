"use client";
// 회원 화면 문지기(R5 §4-7). AppShell 이 미리 보기 화면을 이걸로 감싼다. 여기는 "누구에게 무엇을"만 고르고,
// 화면 조각은 같은 폴더 Gate*·gate-* 파일에 화면별로 둔다(v2 틀 1차, 하위 폴더 없이 — 열쇠 검사가 이 폴더 파일을 다 읽는다):
// GateLoginFirst(손님 로그인 안내) · gate-member-today(오늘 회원 칸) · GateMemberPlan(내 플랜) · GateMemberEmpty(내 정보·모임·기록 빈 화면).
// - 쪽마다 손님·회원 규칙은 page-rules.ts 표 하나(대개편 0-B): 오늘·훈련·도구·사전·모임은 손님도 그대로, 기록·내 정보·설정은 로그인 안내.
//   손님이 저장하려 하면 그때 로그인 시트(LoginSheet · useRequireLogin). 확인 중(로그인 표시 있음)이면 예시 대신 뼈대.
// - 로그인 준비 중(시험 빌드): 지금 미리 보기 그대로(children).
// - 로그인 + 가입 덜 마침: 빠진 단계로 보낸다.
// - 로그인 + 가입 마침: 예시 자료(피리)를 숨기고 내 자료 또는 빈 상태·첫 방문 모습을 보여 준다. 예시 숫자는 회원에게 보이지 않는다.
import { Suspense, lazy, useEffect, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/ds";
import type { NavKey } from "@/components/shell/nav";
import { PageHeader } from "@/components/ui";
import { adoptRegion } from "@/lib/region-store";
import { useLiveDb } from "@/components/meet/live-db";
import { useMemberView } from "./member";
import { useAuthAvailable } from "./hooks";
import { ruleOf } from "./page-rules";
import { MemberTodaySlotsContext } from "./member-today-slots";
import { LoginFirst } from "./GateLoginFirst";
import { MemberEmpty } from "./GateMemberEmpty";
import { memberTodaySlots } from "./gate-member-today";

const noSubscribe = () => () => {};
// 모임 실시간 자료는 그 화면의 회원에게만 — 늦게 받아 모든 쪽에 모임 코드·장소 목록이 실리지 않게(대개편 0-B).
const LiveMeetProvider = lazy(() => import("@/components/meet/live").then((mod) => ({ default: mod.LiveMeetProvider })));
/** 이 브라우저에 로그인 표시가 있나(SessionHint 가 그리기 전에 붙임). 서버·첫 렌더는 false. */
const hinted = () => document.documentElement.dataset.member === "1";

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
  // 손님(로그인 준비 중 빌드) 또는 확인 중: 미리 보기. 이 브라우저에 세션 표시가 있으면 확인이 끝날 때까지 예시 자료를 가린다(CSS .mb-preview).
  return <div key="preview" className="mb-preview" data-swap={rule.member === "mine" || undefined}>{children}</div>;
}
