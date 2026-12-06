"use client";
// 아래 "플랜 고르기": 목표별 갤러리(추천·5K·10K·하프·풀·평소·헬스). 고르면 맞춤 플랜 만들기에 그 값이 채워진다.
import { useState } from "react";
import { A, Chip, DistanceChip, PremiumChip, SectionTitle, buttonClass } from "@/components/ui";
import { formatTime } from "@/data/plan-maker";
import { GALLERY, GYM_GALLERY, MY_LEVEL, RECOMMENDED, levelRange, type GalleryGroup, type GalleryPlan, type GymPlan } from "@/data/plan";

type Filter = "rec" | GalleryGroup | "헬스";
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

function makerHref(plan: GalleryPlan) {
  const dist = plan.group === "평소" ? "10K" : plan.group;
  const seconds = plan.group === "평소" ? null : goalOf(plan.name);
  const goal = seconds === null ? "none" : formatTime(seconds);
  const level = Math.min(3, Math.max(0, plan.min));
  const params = new URLSearchParams({ dist, goal, mode: "period", weeks: String(plan.weeks), days: String(Math.min(6, Math.max(3, plan.perWeek))), level: String(level) });
  return `/plan/new/?${params.toString()}`;
}

export function PlanGallery({ current }: { current: string | null }) {
  const [filter, setFilter] = useState<Filter>("rec");
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "rec", label: "추천", count: RECOMMENDED.length + 1 },
    ...GROUPS.map((group) => ({ key: group as Filter, label: group, count: GALLERY.filter((plan) => plan.group === group).length })),
    { key: "헬스", label: "헬스", count: GYM_GALLERY.length },
  ];
  const total = GALLERY.length + GYM_GALLERY.length;
  const fit = (min: number, max: number) => MY_LEVEL >= min && MY_LEVEL <= max;
  let runs: GalleryPlan[] = [];
  let gyms: GymPlan[] = [];
  if (filter === "rec") { runs = RECOMMENDED.map((name) => GALLERY.find((plan) => plan.name === name)!); gyms = [GYM_GALLERY[0]]; }
  else if (filter === "헬스") gyms = [...GYM_GALLERY];
  else { const list = GALLERY.filter((plan) => plan.group === filter); runs = [...list.filter((plan) => plan.name === current || fit(plan.min, plan.max)), ...list.filter((plan) => plan.name !== current && !fit(plan.min, plan.max))]; }

  return (
    <section className="pl-gallery" aria-labelledby="pl-gallery-title">
      <SectionTitle id="pl-gallery-title" action={<span className="ui-meta">{filter === "rec" ? "추천 8 · 내 등급 먼저" : "내 등급 먼저"}</span>}>플랜 고르기 <span className="pl-count num">{total}</span></SectionTitle>
      <div className="pl-gfilters" role="group" aria-label="목표">
        {filters.map((item) => <button key={item.key} type="button" className="ui-chip" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label} <span className="num">{item.count}</span></button>)}
      </div>
      <ul className="pl-gcards">
        {runs.map((plan) => {
          const mine = plan.name === current;
          const goal = plan.name === "하프 1:55 깨기";
          return (
            <li key={plan.name} className="ui-card pl-gcard">
              <div className="pl-g-tags">
                <DistanceChip label={plan.group} group={DIST_GROUP[plan.group]} />
                {mine && <Chip tone="green">진행 중</Chip>}
                {!mine && fit(plan.min, plan.max) && <Chip tone="blue">내 등급</Chip>}
                {goal && current && <Chip tone="gold">내 목표</Chip>}
              </div>
              <h3>{plan.name}</h3>
              <p className="ui-meta">{plan.weeks}주 · 주 {plan.perWeek}회 · {levelRange(plan.min, plan.max)}</p>
              <span className="pl-spark" data-g={DIST_GROUP[plan.group]} aria-hidden="true">{shape(plan.weeks, plan.perWeek, plan.group).map((h, i, all) => <i key={i} className={i >= all.length - 2 ? "is-taper" : ""} style={{ height: `${h}%` }} />)}</span>
              {mine ? <A className={buttonClass({ variant: "secondary", block: true })} href="#pl-cal">달력 보기</A> : <A className={buttonClass({ variant: "secondary", block: true })} href={makerHref(plan)}>이 플랜으로 만들기</A>}
            </li>
          );
        })}
        {gyms.map((plan) => (
          <li key={plan.name} className="ui-card pl-gcard">
            <div className="pl-g-tags">
              <Chip tone="green">헬스</Chip>
              {plan.name === "러너 엉덩이 6주" && current ? <Chip tone="green">진행 중</Chip> : fit(plan.min, plan.max) && <Chip tone="blue">내 등급</Chip>}
              {!plan.free && <PremiumChip />}
            </div>
            <h3>{plan.name}</h3>
            <p className="ui-meta">{plan.weeks}주 · {plan.perWeek === 7 ? "매일" : `주 ${plan.perWeek}회`} · {plan.minutes}분 · {levelRange(plan.min, plan.max)}</p>
            <span className="pl-gsteps" aria-label="단계">{(plan.weeks >= 6 ? ["적응", "힘", "파워"] : plan.weeks >= 3 ? ["적응", "힘"] : ["매일 조금씩"]).map((step) => <span key={step}>{step}</span>)}</span>
            {plan.free ? <A className={buttonClass({ variant: "secondary", block: true })} href="/train/">훈련에서 보기</A> : <A className={buttonClass({ variant: "secondary", block: true })} href="/premium/">프리미엄 보기</A>}
          </li>
        ))}
      </ul>
    </section>
  );
}
