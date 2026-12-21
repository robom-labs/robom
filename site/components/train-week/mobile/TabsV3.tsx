"use client";
// 훈련 › 러닝 · 근력 · 프로그램(모바일, 시안 2판 TrainC). 줄마다 큰 그림 하나 + 이름 + ›. 누르면 상세(러닝 · 근력) 또는 고르기(프로그램).
import { useEffect, useState } from "react";
import { IconChevronLeft } from "@/components/icons";
import type { DistKey, GymItem, RunItem, TagKey, TrainWeekApi } from "@/lib/train-week/types";
import { ProgramPanel } from "../parts";
import { BottomSheet } from "./BottomSheet";
import { Track } from "./PlanV3";

const Chevron = () => <svg className="t3t-go" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;

/** 러닝: 훈련 종류마다 한 줄(이지런 · 롱런 · 템포런 · 인터벌 · …). 대표 훈련의 상세로. */
export function RunListV3({ api }: { api: TrainWeekApi }) {
  const seen = new Set<TagKey>();
  const rows: RunItem[] = [];
  for (const item of [...api.menu, ...api.library]) {
    if (seen.has(item.tag)) continue;
    seen.add(item.tag);
    rows.push(item);
  }
  const name = (item: RunItem) => api.families.find((family) => family.key === item.tag)?.name ?? item.tagName;
  return (
    <ul className="t3t-list" aria-label="러닝 훈련">
      {rows.map((item) => (
        <li key={item.tag}>
          <button type="button" className="t3t-row" onClick={() => api.select({ kind: "run", item, date: null })}>
            <Track tone={item.tone} w={96} big />
            <b>{name(item)}</b>
            <Chevron />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 근력: 그림이 있는 루틴 셋(하체 · 코어 · 종아리)을 크게, 나머지는 아래 작은 줄로. */
const GYM_ART: Record<string, { img: string; name: string }> = {
  leg: { img: "/train/mq/legs.webp", name: "하체" },
  coreA: { img: "/train/mq/core.webp", name: "코어" },
  calfA: { img: "/train/mq/calf.webp", name: "종아리" },
};
export function GymListV3({ api }: { api: TrainWeekApi }) {
  const all = api.gymGroups.flatMap((group) => group.items);
  const big = Object.keys(GYM_ART).map((id) => all.find((item) => item.id === id)).filter((item): item is GymItem => !!item);
  const rest = all.filter((item) => !GYM_ART[item.id]);
  const open = (item: GymItem) => api.select({ kind: "gym", item });
  return (
    <>
      <ul className="t3t-list" aria-label="근력 루틴">
        {big.map((item) => (
          <li key={item.id}>
            <button type="button" className="t3t-row t3t-gym" onClick={() => open(item)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 이미지 런타임이 없다. 로봄 마네킹 그림 파일만. */}
              <span className="t3t-art"><img src={GYM_ART[item.id].img} alt="" width={140} height={140} loading="lazy" /></span>
              <span className="t3t-name"><b>{GYM_ART[item.id].name}</b><small>{`${item.min}분`}</small></span>
              <Chevron />
            </button>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <ul className="t3t-more" aria-label="다른 근력 루틴">
          {rest.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => open(item)}><b>{item.name}</b><small>{`${item.min}분`}</small><Chevron /></button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** 프로그램: 하는 중이면 맨 위 「n주째」, 아래로 목표 다섯. 누르면 그 목표로 고르기 칸. */
const GOALS: readonly { dist: DistKey; weeks: number; title: string; badge: string; unit: string }[] = [
  { dist: "5k", weeks: 8, title: "처음 5km", badge: "5", unit: "km" },
  { dist: "10k", weeks: 8, title: "10km 완주", badge: "10", unit: "km" },
  { dist: "10k", weeks: 12, title: "10km 기록 단축", badge: "10", unit: "km" },
  { dist: "half", weeks: 12, title: "하프", badge: "하프", unit: "" },
  { dist: "full", weeks: 16, title: "풀코스", badge: "풀", unit: "" },
];
export function ProgramListV3({ api }: { api: TrainWeekApi }) {
  const [open, setOpen] = useState(api.program.asked);
  const on = api.program.on;
  if (open) {
    return (
      <div className="t3t-prog">
        <button type="button" className="twm-back" onClick={() => setOpen(false)}><IconChevronLeft size={18} />프로그램</button>
        <ProgramPanel api={api} layout="mobile" />
      </div>
    );
  }
  const pick = (goal: (typeof GOALS)[number]) => {
    const weeks = api.program.draft.weekChoices.includes(goal.weeks) ? goal.weeks : undefined;
    api.setDraft({ dist: goal.dist, ...(weeks ? { weeks } : {}) });
    setOpen(true);
  };
  return (
    <>
      {on && (
        <button type="button" className="t3t-now" onClick={() => setOpen(true)}>
          <Track tone="race" w={132} big label={<><b className="num">{on.now}</b><small>주째</small></>} />
          <b>{on.title}</b>
          <Chevron />
        </button>
      )}
      <ul className="t3t-list" aria-label="프로그램">
        {GOALS.map((goal) => (
          <li key={goal.title}>
            <button type="button" className="t3t-row" onClick={() => pick(goal)}>
              <Track tone="rest" w={124} big label={<><b className="num">{goal.badge}</b>{goal.unit && <small>{goal.unit}</small>}</>} />
              <span className="t3t-name"><b>{goal.title}</b><small>{`${goal.weeks}주`}</small></span>
              <Chevron />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/** 러닝 상세(시안 2판 TrainC 인터벌): 큰 고리(분) · 순서 줄(점 · 이름 · 거리나 시간 · 페이스) · 아래 [요일에 넣기] [오늘 하기]. */
export function RunDetailV3({ api, item }: { api: TrainWeekApi; item: RunItem }) {
  const [days, setDays] = useState(false);
  const [go, setGo] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const href = api.todayView.startHref;
  useEffect(() => { if (go && href) window.location.assign(href); }, [go, href]);
  useEffect(() => { if (!note) return; const id = window.setTimeout(() => setNote(null), 6000); return () => window.clearTimeout(id); }, [note]);
  const payload = { kind: "run", item } as const;
  const today = () => { if (api.isIn(payload, api.today) || api.put(payload, api.today)) setGo(true); };
  return (
    <div className="t3d">
      <h1 className="t3d-title">{item.tagName || item.name}</h1>
      <div className="t3d-ring"><Track tone={item.tone} w={320} big label={<><b className="num">{item.min}</b><small>분</small></>} /></div>
      <ol className="t3d-rows">
        {item.rows.map((row) => (
          <li key={row.n}>
            <i style={{ background: `var(--t-${row.tone})` }} aria-hidden="true" />
            <b>{row.label}</b>
            {row.sub && <small>{row.sub}</small>}
            <span className="num">{row.pace || row.effort}</span>
          </li>
        ))}
      </ol>
      <div className="t3d-dock">
        <button type="button" className="t3d-day" onClick={() => setDays(true)}>요일에 넣기</button>
        <button type="button" className="t3d-go" onClick={today}>오늘 하기</button>
      </div>
      {days && (
        <BottomSheet title="요일에 넣기" onClose={() => setDays(false)} anchor={item.key}>
          <ul className="t3p-acts" role="group" aria-label={`${item.tagName || item.name} 넣을 날`}>
            {api.dayChoices.map((choice) => (
              <li key={choice.date}>
                <button type="button" aria-label={`${Number(choice.date.slice(5, 7))}월 ${Number(choice.date.slice(8))}일 ${choice.name}요일`} disabled={api.isIn(payload, choice.date)} onClick={() => { const saved = api.put(payload, choice.date); setDays(false); if (saved) setNote(choice.isToday ? "오늘에 넣었어요" : `${choice.name}요일에 넣었어요`); }}>
                  {choice.isToday ? "오늘" : `${choice.nextWeek ? "다음 주 " : ""}${choice.name} ${Number(choice.date.slice(8))}`}
                </button>
              </li>
            ))}
          </ul>
        </BottomSheet>
      )}
      {note && <div className="t3p-toast" role="status"><span>{note}</span><button type="button" onClick={() => { api.undo(); setNote(null); }}>되돌리기</button></div>}
    </div>
  );
}
