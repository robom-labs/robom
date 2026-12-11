"use client";
// 회원 빈 화면(예시 자료 대신): 내 정보 · 모임 · 기록. 내 플랜은 MemberPlan. MemberGate 에서 나눔(v2 틀 1차) — 글·버튼은 그대로.
import { Suspense, lazy } from "react";
import { IconLog, IconMe, IconMeet } from "@/components/icons";
import type { NavKey } from "@/components/shell/nav";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import type { MemberToday as MemberData } from "@/lib/auth";
import { MemberGoals } from "./MemberGoals";
import { ruleOf } from "./page-rules";
import { MemberPlan } from "./GateMemberPlan";

// 러닝 온도 칸은 그 화면의 회원에게만 — 늦게 받아 모든 쪽에 실리지 않게(대개편 0-B).
const MemberTemp = lazy(() => import("../MemberTemp").then((mod) => ({ default: mod.MemberTemp })));

function MeEmpty({ data }: { data: MemberData }) {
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

function MeetEmpty() {
  return (
    <>
      <PageHeader title="모임" />
      <Card><EmptyState icon={<IconMeet size={28} />} title="아직 들어간 모임이 없어요" action={<Button variant="primary" href="/places/">내 동네 러닝 코스 보기</Button>}>모임·톡방은 휴대폰 앱과 함께</EmptyState></Card>
    </>
  );
}

function LogEmpty() {
  return (
    <>
      <PageHeader title="기록" />
      <Card><EmptyState icon={<IconLog size={28} />} title="아직 기록이 없어요" action={<Button variant="primary" href="/today/">오늘 보기</Button>}>앱으로 달린 기록이 여기에</EmptyState></Card>
    </>
  );
}

export function MemberEmpty({ page, data }: { page: NavKey; data: MemberData }) {
  if (page === "plan") return <MemberPlan data={data} />;
  if (page === "me") return <MeEmpty data={data} />;
  if (ruleOf(page).live) return <MeetEmpty />;
  return <LogEmpty />;
}
