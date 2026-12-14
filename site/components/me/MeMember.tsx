"use client";
// 내 정보 — 로그인 회원 화면(대개편 9 · 1단계). 예시 러너(피리) 값은 한 글자도 없다: 내 닉네임·동네·플랜·목표·러닝 온도만.
// 웹에는 아직 달린 기록을 남길 길이 없어(기록은 휴대폰 앱) 레벨·배지·누적은 "첫 달리기 뒤". 빈 화면에도 할 일 하나(④-7):
// 플랜이 없으면 "첫 플랜 시작하기", 있으면 "이번 주 훈련 보기" — 둘 다 /plan/ 에서 진짜로 된다. 설정은 머리줄 보조 버튼.
import { Suspense, lazy } from "react";
import { IconChevronRight, IconPin, IconPlan } from "@/components/icons";
import { PageHeader } from "@/components/ui";
import { Button, Card } from "@/components/ui/ds";
import { A } from "@/components/ui/A";
import { MemberGoals } from "@/components/auth/MemberGoals";
import { FreeNotice } from "@/components/notice/FreeNotice";
import { badgeById } from "@/data/me-preview";
import type { MemberToday } from "@/lib/auth";
import { BadgeArt } from "./BadgeArt";
import { memberLevel } from "./level";

// 러닝 온도 칸은 서버 창구가 있는 빌드에서만 그려지고 모임 코드를 끌고 와서 늦게 받는다(0-B 와 같은 방식).
const MemberTemp = lazy(() => import("@/components/auth/MemberTemp").then((mod) => ({ default: mod.MemberTemp })));

/** 처음 받을 배지 3개(받는 법은 모든 회원에게 같다 — 예시 러너의 받은 날·진행은 쓰지 않는다). */
const FIRST_BADGES = ["f_run", "f_5k", "s_4"] as const;

type Session = { date: string; day: number; title: string; minutes: number; detail: string };
const WEEK = ["월", "화", "수", "목", "금", "토", "일"] as const;

function weekOf(me: MemberToday): Session[] {
  const plan = me.plan?.plan as { week1?: Session[] } | undefined;
  return Array.isArray(plan?.week1) ? plan!.week1.filter((s) => typeof s?.date === "string" && typeof s?.title === "string") : [];
}
const kstToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const dots = (iso: string) => iso.replaceAll("-", ". ");

export function MeMember({ me }: { me: MemberToday }) {
  const name = me.nickname?.trim() || "러너";
  const week = weekOf(me);
  const today = kstToday();
  const next = week.find((s) => s.date >= today) ?? null;
  return (
    // mb-view: 회원 화면 표시(0-B 회원 문과 같은 이름 — 다른 시험·스타일이 회원 화면을 이 이름으로 찾는다).
    <div className="me me-mine mb-view" data-runner="member">
      <PageHeader title="내 정보" meta="목표 · 플랜 · 모임에서 보이는 나" action={<Button href="/settings/" size="sm">설정</Button>} />
      <div className="me-mine-grid">
        <div className="me-mine-col">
          <Card as="section" className="me-first" aria-labelledby="me-first-name">
            <div className="me-first-who">
              <span className="me-first-ava" aria-hidden="true">{name.slice(0, 1)}</span>
              <div className="me-first-id">
                <h2 id="me-first-name">{name}</h2>
                <p className="me-first-meta">{me.regionLabel && <><IconPin size={16} /><span>{me.regionLabel}</span><span aria-hidden="true">·</span></>}<span>Lv. {memberLevel().level}</span></p>
              </div>
            </div>
            <p className="me-first-lead">레벨·배지·누적 거리는 첫 달리기를 하면 생겨요.</p>
            <h3 className="me-first-cap">처음 받을 배지</h3>
            <ul className="me-first-badges">
              {FIRST_BADGES.map((id) => {
                const badge = badgeById(id)!;
                return (
                  <li key={id}>
                    <BadgeArt badge={badge} size={48} earned={false} />
                    <span><b>{badge.name}</b><small>{badge.how}</small></span>
                  </li>
                );
              })}
            </ul>
            <div className="me-first-act">
              <Button variant="primary" size="lg" href="/plan/" iconEnd={<IconChevronRight size={18} />}>{me.plan ? "이번 주 훈련 보기" : "첫 플랜 시작하기"}</Button>
              <p className="me-first-note">달린 기록은 휴대폰 앱에서 들어와요.</p>
            </div>
          </Card>
          {me.plan && (
            <Card as="section" className="me-plan" aria-labelledby="me-plan-title">
              <div className="me-card-hd">
                <h2 className="ui-card-title" id="me-plan-title"><IconPlan size={20} />내 플랜</h2>
                <A className="me-more" href="/plan/">플랜 보기<IconChevronRight size={16} /></A>
              </div>
              <p className="me-plan-name">{me.plan.title}</p>
              <p className="me-plan-when num">{dots(me.plan.startOn)} ~ {dots(me.plan.endOn)}</p>
              {next && (
                <p className="me-plan-next">
                  <span className="me-plan-day">{next.date === today ? "오늘" : `${WEEK[next.day] ?? ""}요일`}</span>
                  <b>{next.title}</b>
                  <span className="num">{next.minutes}분</span>
                </p>
              )}
            </Card>
          )}
        </div>
        <div className="me-mine-col">
          <MemberGoals />
          <Suspense fallback={null}><MemberTemp /></Suspense>
        </div>
      </div>
      {/* ㉒ 22-W1 §65-4: 맨 아래 안내 글. */}
      <FreeNotice place="me" />
    </div>
  );
}
