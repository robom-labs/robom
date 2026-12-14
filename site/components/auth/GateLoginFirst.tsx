"use client";
// 손님이 회원 화면(기록·내 정보·설정)에 왔을 때(§47): 예시 미리 보기 대신 로그인 안내. 로그인 뒤 이 주소로 돌아온다.
// MemberGate 에서 나눔(v2 틀 1차) — 글·모양은 그대로.
import { useSyncExternalStore } from "react";
import { IconArrowRight, IconMe } from "@/components/icons";
import type { NavKey } from "@/components/shell/nav";
import { A } from "@/components/ui/A";
import { EmptyState, buttonClass } from "@/components/ui";
import { PROVIDER_NAMES } from "@/lib/auth/providers";

const noSubscribe = () => () => {};
const LOGIN_COPY: Partial<Record<NavKey, string>> = {
  today: "오늘 뛰기 좋은 시간과 옷차림을 내 동네로 알려 드려요.",
  log: "달린 기록이 이곳에 한데 모여요.",
  train: "내 실력에 맞춘 훈련법을 골라 드려요.",
  plan: "목표 대회까지 주마다 할 일을 짜 드려요.",
  me: "내 기록·목표·배지를 한 곳에서 봐요.",
  settings: "알림·동네·계정을 바꿀 수 있어요.",
};

export function LoginFirst({ page }: { page: NavKey }) {
  // 로그인 뒤 돌아올 주소(서버에서는 오늘).
  const next = useSyncExternalStore(noSubscribe, () => window.location.pathname + window.location.hash, () => "/today/");
  return (
    <div className="mb-login-first" data-page={page}>
      <EmptyState
        title="로그인하고 시작해요"
        icon={<IconMe size={28} />}
        action={<a className={buttonClass({ variant: "primary", size: "lg" })} href={`/login/?next=${encodeURIComponent(next)}`}>로그인·가입하기<IconArrowRight size={18} /></a>}
      >{`${LOGIN_COPY[page] ?? "내 자료는 로그인한 뒤에 보여요."} ${PROVIDER_NAMES}로 3초면 가입돼요.`}</EmptyState>
      <p className="mb-login-open">로그인 없이도 <A href="/races/">대회 달력</A>·<A href="/places/">러닝 코스</A>·<A href="/meet/">모임</A>은 볼 수 있어요.</p>
    </div>
  );
}
