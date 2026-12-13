"use client";
// 아래 "플랜 고르기": 목표별 갤러리(추천·5K·10K·하프·풀·평소·헬스). 고르면 맞춤 플랜 만들기에 그 값이 채워진다.
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) 헬스는 주차표가 있는 6개만 보인다 — 나머지는 이름뿐이라 숨긴다.
import { useState } from "react";
import { A, Chip, DistanceChip, PremiumChip, SectionTitle, buttonClass } from "@/components/ui";
import { DAY_SETS, formatTime, goalTitles, type GoalKey } from "@/data/plan-maker";
import { GALLERY, GYM_GALLERY, MY_LEVEL, PREVIEW_ANSWERS, levelRange, previewAnswers, recommendFor, type GalleryGroup, type GalleryPlan, type GymPlan } from "@/data/plan";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { LOCKS_ON, shownGymPlans } from "@/lib/unlock";

type Filter = "rec" | GalleryGroup | "헬스";
const GYM_SHOWN = shownGymPlans(GYM_GALLERY);
const GROUPS: readonly GalleryGroup[] = ["5K", "10K", "하프", "풀", "평소"];
const DIST_GROUP = { "5K": "5k", "10K": "10k", 하프: "half", 풀: "full", 평소: "etc" } as const;
const BASE_KM: Record<GalleryGroup, number> = { "5K": 20, "10K": 26, 하프: 30, 풀: 38, 평소: 22 };

/** 주마다 거리 모양: 4주마다 가벼운 주, 끝 2주는 줄이기(갤러리 그림용). */
function shape(weeks: number, perWeek: number, group: GalleryGroup) {
  const base = BASE_KM[group] * Math.pow(perWeek / 4, 0.8);
  const list: number[] = [];
  let level = base;
  for (let i = 0; i < weeks; i += 1) {
    if (i >= weeks - 2) { list.push(-(weeks - i)); continue; }
    if (i % 4 === 3) list.push(level * 0.85);
    else { if (i > 0) level = Math.min(base * 1.35, level * 1.05); list.push(level); }
  }
  const peak = Math.max(...list);
  return list.map((value) => (value === -2 ? peak * 0.75 : value === -1 ? peak * 0.5 : value)).map((value) => Math.round((value / peak) * 100));
}

/** 이름의 목표 기록(초). "깨기"·"서브"는 그 시간 안이 목표라 1초 뺀다(50분 깨기 → 49:59). 시간이 없으면 완주(null). */
function goalOf(name: string): number | null {
  let match = /(\d+):(\d+)(?: 깨기)?$/.exec(name);
  if (match) return Number(match[1]) * 3600 + Number(match[2]) * 60 - 1;
  match = /(\d+)시간 깨기$/.exec(name) ?? /서브 (\d+)$/.exec(name);
  if (match) return Number(match[1]) * 3600 - 1;
  match = /(\d+)분 깨기$/.exec(name);
  if (match) return Number(match[1]) * 60 - 1;
  return null;
}

/** 맞춤 플랜 만들기로 넘기는 값: 거리·목표 기록·기간·가입 목표·요일(주 횟수가 같으면 가입 요일, 아니면 기본 묶음)·등급.
 *  가입 요일은 미리 보기 시계로 민 요일(previewAnswers)을 넘긴다. */
export function makerHref(plan: GalleryPlan, answerDays: readonly number[] = PREVIEW_ANSWERS.weekdays) {
  const dist = plan.group === "평소" ? "10K" : plan.group;
  const seconds = plan.group === "평소" ? null : goalOf(plan.name);
  const goal = seconds === null ? "none" : formatTime(seconds);
  const level = Math.min(3, Math.max(0, Math.max(plan.min, Math.min(plan.max, PREVIEW_ANSWERS.level))));
  const count = Math.min(6, Math.max(3, plan.perWeek));
  const weekdays = answerDays.length === count ? answerDays : DAY_SETS[count];
  const params = new URLSearchParams({ dist, goal, mode: "period", weeks: String(plan.weeks), days: weekdays.join(","), level: String(level), goals: PREVIEW_ANSWERS.goals.join(",") });
  return `/plan/new/?${params.toString()}`;
}

export function PlanGallery({ current }: { current: string | null }) {
  const [filter, setFilter] = useState<Filter>("rec");
  const answerDays = previewAnswers(usePreviewClock()).weekdays;
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "rec", label: "추천", count: 8 },
    ...GROUPS.map((group) => ({ key: group as Filter, label: group, count: GALLERY.filter((plan) => plan.group === group).length })),
    { key: "헬스", label: "헬스", count: GYM_SHOWN.length },
  ];
  const total = GALLERY.length + GYM_SHOWN.length;
  const fit = (min: number, max: number) => MY_LEVEL >= min && MY_LEVEL <= max;
  let runs: GalleryPlan[] = [];
  let gyms: GymPlan[] = [];
  const reasons = new Map<string, GoalKey | null>();
  if (filter === "rec") {
    const rec = recommendFor(PREVIEW_ANSWERS.goals, PREVIEW_ANSWERS.level, PREVIEW_ANSWERS.weekdays.length);
    rec.runs.forEach((item) => reasons.set(item.plan.name, item.goal));
    runs = rec.runs.map((item) => item.plan);
    gyms = [rec.gym];
  }
  else if (filter === "헬스") gyms = [...GYM_SHOWN];
  else { const list = GALLERY.filter((plan) => plan.group === filter); runs = [...list.filter((plan) => plan.name === current || fit(plan.min, plan.max)), ...list.filter((plan) => plan.name !== current && !fit(plan.min, plan.max))]; }

  return (
    <section className="plan-gallery" aria-labelledby="plan-gallery-title">
      <SectionTitle id="plan-gallery-title" action={<span className="ui-meta">{filter === "rec" ? `목표 ${goalTitles(PREVIEW_ANSWERS.goals)} · 주 ${PREVIEW_ANSWERS.weekdays.length}회 먼저` : "내 등급 먼저"}</span>}>플랜 고르기 <span className="plan-count num">{total}</span></SectionTitle>
      <div className="plan-gfilters" role="group" aria-label="목표">
        {filters.map((item) => <button key={item.key} type="button" className="ui-chip" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label} <span className="num">{item.count}</span></button>)}
      </div>
      <ul className="plan-gcards">
        {runs.map((plan) => {
          const mine = plan.name === current;
          const reason = reasons.get(plan.name);
          return (
            <li key={plan.name} className="ui-card plan-gcard">
              <div className="plan-g-tags">
                <DistanceChip label={plan.group} group={DIST_GROUP[plan.group]} />
                {mine && <Chip tone="green">진행 중</Chip>}
                {!mine && reason && <Chip tone="gold">{goalTitles([reason])}</Chip>}
                {!mine && !reason && fit(plan.min, plan.max) && <Chip tone="blue">내 등급</Chip>}
              </div>
              <h3>{plan.name}</h3>
              <p className="ui-meta">{plan.weeks}주 · 주 {plan.perWeek}회 · {levelRange(plan.min, plan.max)}</p>
              <span className="plan-spark" data-g={DIST_GROUP[plan.group]} aria-hidden="true">{shape(plan.weeks, plan.perWeek, plan.group).map((h, i, all) => <i key={i} className={i >= all.length - 2 ? "is-taper" : ""} style={{ height: `${h}%` }} />)}</span>
              {mine ? <A className={buttonClass({ variant: "secondary", block: true })} href="#plan-cal">달력 보기</A> : <A className={buttonClass({ variant: "secondary", block: true })} href={makerHref(plan, answerDays)}>이 플랜으로 만들기</A>}
            </li>
          );
        })}
        {gyms.map((plan) => (
          <li key={plan.name} className="ui-card plan-gcard">
            <div className="plan-g-tags">
              <Chip tone="green">헬스</Chip>
              {plan.name === "러너 엉덩이 6주" && current ? <Chip tone="green">진행 중</Chip> : fit(plan.min, plan.max) && <Chip tone="blue">내 등급</Chip>}
              {LOCKS_ON && !plan.free && <PremiumChip />}
            </div>
            <h3>{plan.name}</h3>
            <p className="ui-meta">{plan.weeks}주 · {plan.perWeek === 7 ? "매일" : `주 ${plan.perWeek}회`} · {plan.minutes}분 · {levelRange(plan.min, plan.max)}</p>
            <span className="plan-gsteps" aria-label="단계">{(plan.weeks >= 6 ? ["적응", "힘", "파워"] : plan.weeks >= 3 ? ["적응", "힘"] : ["매일 조금씩"]).map((step) => <span key={step}>{step}</span>)}</span>
            {plan.free ? <A className={buttonClass({ variant: "secondary", block: true })} href="/train/">훈련에서 보기</A> : <A className={buttonClass({ variant: "secondary", block: true })} href="/premium/">프리미엄 보기</A>}
          </li>
        ))}
      </ul>
    </section>
  );
}
