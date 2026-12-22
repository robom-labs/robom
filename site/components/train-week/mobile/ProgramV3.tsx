"use client";
// 시안 2판 TrainD(휴대폰 프로그램): 상세(주마다 한 칸인 큰 고리 · 단계 넷) → 시작할 때(대회 날 · 일주일에 · 요일) → 진행 중(n주째 · 단계 펼침 · 주 고르기 · 요일 줄) → 그만두기(아래 판에서 한 번 더 물음).
import { useState, type ReactNode } from "react";
import { IconCalendar, IconCheck, IconChevronLeft, IconClose, IconFlag, IconMore } from "@/components/icons";
import { stadium } from "@/components/train/track-geometry";
import { DAY_SETS } from "@/lib/plan-engine";
import type { DistKey, ProgramWeek, TrainWeekApi } from "@/lib/train-week/types";
import { BottomSheet } from "./BottomSheet";

type Phase = ProgramWeek["phase"];
const PHASES: readonly Phase[] = ["base", "speed", "race", "taper"];
const PH_NAME: Record<Phase, string> = { base: "기초", speed: "쌓기", race: "다지기", taper: "조절" };
const PH_COLOR: Record<Phase, string> = { base: "var(--ph-1)", speed: "var(--ph-2)", race: "var(--ph-3)", taper: "var(--ph-4)" };
export const DIST_NAME: Record<DistKey, string> = { "5k": "5km", "10k": "10km", half: "하프", full: "풀코스" };
// 프로그램 엔진의 요일 번호는 월요일부터(0 = 월 … 6 = 일).
const DAY_NAME = ["월", "화", "수", "목", "금", "토", "일"];
const MON_FIRST = [0, 1, 2, 3, 4, 5, 6];

/** 목록 고리용 단계 나눔(기초 35% · 쌓기 35% · 다지기 나머지 · 조절 1주). */
export function phaseSplit(weeks: number): Phase[] {
  const base = Math.round(weeks * 0.35);
  const speed = Math.round(weeks * 0.35);
  const race = Math.max(1, weeks - base - speed - 1);
  return [...Array(base).fill("base"), ...Array(speed).fill("speed"), ...Array(race).fill("race"), "taper"] as Phase[];
}

/** 주마다 한 칸인 트랙 한 바퀴(아래 가운데에서 출발). 단계마다 밝은 회색 → 먹색. */
export function PhaseRing({ phases, w, label, done = 0 }: { phases: readonly Phase[]; w: number; label?: ReactNode; /** 지난 주 수(옅게) */ done?: number }) {
  const h = Math.round(w * 0.5);
  const sw = Math.max(6, Math.round(w * 0.085));
  const R0 = (h - sw) / 2;
  const geo = stadium(w / 2, h / 2, Math.max(0, w - sw - 2 * R0), R0);
  const n = Math.max(1, phases.length);
  const gap = Math.min(0.012, 0.3 / n);
  return (
    <span className="t3-track" style={{ width: w, height: h }} aria-hidden="true">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} rx={R0} fill="var(--t-easy-tint)" />
        {phases.map((phase, index) => (
          <path key={index} d={geo.arc(index / n + gap / 2, (index + 1) / n - gap / 2, R0)} fill="none" stroke={PH_COLOR[phase]} strokeWidth={sw} opacity={index < done ? 0.35 : 1} />
        ))}
        <path d={`M${w / 2} ${h - sw * 1.1} V${h}`} stroke="var(--navy)" strokeWidth={w > 200 ? 3 : 1.8} />
      </svg>
      {label != null && <span className="t3-track-in">{label}</span>}
    </span>
  );
}

const groupsOf = (weeks: readonly ProgramWeek[]) => PHASES.map((phase) => ({ phase, weeks: weeks.filter((week) => week.phase === phase) })).filter((group) => group.weeks.length > 0);
const dayOf = (iso: string) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;
const batchim = (word: string) => { const code = word.charCodeAt(word.length - 1) - 0xac00; return code >= 0 && code <= 11171 && code % 28 !== 0; };

function Head({ title, back, onBack, tools }: { title: string; back: "back" | "close"; onBack: () => void; tools?: ReactNode }) {
  return (
    <div className="t3d-head t3g-head">
      <button type="button" className="twm-back twm-back--icon" data-twm-first="" onClick={onBack} aria-label={back === "close" ? "닫기" : "프로그램 목록으로"}>
        {back === "close" ? <IconClose size={22} /> : <IconChevronLeft size={22} />}
      </button>
      <h1 className="t3d-title">{title}</h1>
      {tools}
    </div>
  );
}

/** 상세: 큰 고리(주 수) · 단계 줄(펼치면 주마다 거리) · [시작]. */
export function ProgramDetailV3({ title, weeks, onBack, onStart }: { title: string; weeks: readonly ProgramWeek[]; onBack: () => void; onStart: () => void }) {
  const [open, setOpen] = useState<Phase | null>(null);
  return (
    <div className="t3d t3g" data-part="program-panel">
      <Head title={title} back="back" onBack={onBack} />
      <div className="t3d-ring"><PhaseRing phases={weeks.map((week) => week.phase)} w={320} label={<><b className="num">{weeks.length}</b><small>주</small></>} /></div>
      <ul className="t3g-phases">
        {groupsOf(weeks).map((group) => (
          <li key={group.phase}>
            <button type="button" className="t3g-ph-head" aria-expanded={open === group.phase} onClick={() => setOpen(open === group.phase ? null : group.phase)}>
              <i style={{ background: PH_COLOR[group.phase] }} aria-hidden="true" /><b>{PH_NAME[group.phase]}</b><span className="num">{group.weeks.length}주</span><Fold />
            </button>
            {open === group.phase && (
              <ol className="t3g-wk">
                {group.weeks.map((week) => <li key={week.n}><b>{week.n}주</b><span className="num">{week.range}</span><span className="num">{Math.round(week.km)}km</span></li>)}
              </ol>
            )}
          </li>
        ))}
      </ul>
      <div className="t3d-dock"><button type="button" className="t3d-go t3g-wide" onClick={onStart}>시작</button></div>
    </div>
  );
}

/** 시작할 때: 대회 날(있으면) · 다른 날짜(기간) · 일주일에 · 요일(고른 요일 아래 그날 훈련) · [시작]. */
export function ProgramStartV3({ api, title, weeks, onClose, onDone }: { api: TrainWeekApi; title: string; weeks: readonly ProgramWeek[]; onClose: () => void; onDone: () => void }) {
  const draft = api.program.draft;
  const race = draft.race;
  const byRace = draft.period.kind === "race";
  const [other, setOther] = useState(!race);
  const days = draft.days;
  // 요일 아래 그날 훈련: 첫 주는 중간부터일 수 있어 러닝이 가장 많은 주를 봐요.
  const runs = (week: ProgramWeek) => week.days.filter((day) => day.run).length;
  const sample = weeks.reduce<ProgramWeek | undefined>((best, week) => (!best || runs(week) > runs(best) ? week : best), undefined);
  const kindOn = (weekday: number) => {
    const day = sample?.days.find((each) => dayOf(each.date) === weekday);
    if (day?.run) return { name: day.run.tagName || day.run.name, color: `var(--t-${day.run.tone})` };
    if (day?.gym) return { name: "근력", color: "var(--t-strength)" };
    return null;
  };
  const toggle = (weekday: number) => {
    const on = days.includes(weekday);
    if (on && days.length <= 3) return;
    if (!on && days.length >= 6) return;
    api.setDraft({ days: on ? days.filter((day) => day !== weekday) : [...days, weekday] });
  };
  const dday = race ? Math.round((Date.parse(`${race.date}T00:00:00Z`) - Date.parse(`${api.today}T00:00:00Z`)) / 864e5) : 0;
  return (
    <div className="t3d t3g" data-part="program-panel">
      <Head title={title} back="close" onBack={onClose} />
      {race && (
        <button type="button" className="t3g-race" aria-pressed={byRace} onClick={() => { api.setDraft({ race: true }); setOther(false); }}>
          <span className="t3g-race-top"><IconFlag size={18} /><span>{race.name || "내 대회"}</span><b className="num">D-{dday}</b></span>
          <span className="t3g-race-date"><b className="num">{Number(race.date.slice(5, 7))}</b>월 <b className="num">{Number(race.date.slice(8, 10))}</b>일</span>
          {byRace && <span className="t3g-ok"><IconCheck size={20} strokeWidth={2.6} /></span>}
        </button>
      )}
      {race && (
        <button type="button" className="t3g-other" aria-expanded={other} onClick={() => setOther(!other)}>
          <IconCalendar size={20} /><span>다른 날짜</span><Fold />
        </button>
      )}
      {other && (
        <div className="t3g-chips" role="group" aria-label="기간">
          {draft.weekChoices.map((weeksN) => (
            <button key={weeksN} type="button" aria-pressed={!byRace && draft.period.kind === "weeks" && draft.period.weeks === weeksN} onClick={() => api.setDraft({ weeks: weeksN })}>{weeksN}주</button>
          ))}
        </div>
      )}
      <h2 className="t3g-cap">일주일에</h2>
      <div className="t3g-chips t3g-chips--round" role="group" aria-label="일주일에">
        {[3, 4, 5, 6].map((count) => (
          <button key={count} type="button" aria-pressed={days.length === count} onClick={() => api.setDraft({ days: [...DAY_SETS[count]] })}>{count}일</button>
        ))}
      </div>
      <h2 className="t3g-cap">요일</h2>
      <div className="t3g-week" role="group" aria-label="달리는 요일">
        {MON_FIRST.map((weekday) => {
          const on = days.includes(weekday);
          const kind = on ? kindOn(weekday) : null;
          return (
            <div key={weekday} className="t3g-wd">
              <button type="button" aria-pressed={on} onClick={() => toggle(weekday)} aria-label={`${DAY_NAME[weekday]}요일`}>{DAY_NAME[weekday]}</button>
              {kind && <span><i style={{ background: kind.color }} aria-hidden="true" />{kind.name}</span>}
            </div>
          );
        })}
      </div>
      {draft.problem && <p className="t3g-problem" role="status">{draft.problem}</p>}
      <div className="t3d-dock"><button type="button" className="t3d-go t3g-wide" disabled={!!draft.problem} onClick={() => { api.register(); onDone(); }}>시작</button></div>
    </div>
  );
}

/** 진행 중: n주째 · 단계(지금 단계가 펼쳐짐 · 주 고르기 · 월~일 줄) · ⋯ 그만두기. */
export function ProgramOnV3({ api, onBack }: { api: TrainWeekApi; onBack: () => void }) {
  const on = api.program.on;
  const weeks = api.program.weeks;
  const now = weeks.find((week) => week.now) ?? weeks[0];
  const [openPhase, setOpenPhase] = useState<Phase | null>(now?.phase ?? null);
  const [pick, setPick] = useState<number | null>(now?.n ?? null);
  const [menu, setMenu] = useState(false);
  const [ask, setAsk] = useState(false);
  if (!on) return null;
  return (
    <div className="t3d t3g" data-part="program-panel">
      <Head title={on.title} back="back" onBack={onBack} tools={(
        <span className="t3g-more">
          <button type="button" className="t3g-more-btn" aria-label="더 보기" aria-expanded={menu} onClick={() => setMenu(!menu)}><IconMore size={22} /></button>
          {menu && <span className="t3g-menu"><button type="button" onClick={() => { setMenu(false); setAsk(true); }}>그만두기</button></span>}
        </span>
      )} />
      <p className="t3g-now"><b className="num">{on.now}</b>주째</p>
      <ul className="t3g-phases">
        {groupsOf(weeks).map((group) => {
          const open = openPhase === group.phase;
          const shown = group.weeks.find((week) => week.n === pick) ?? group.weeks.find((week) => week.now) ?? group.weeks[0];
          return (
            <li key={group.phase} className="t3g-ph" data-open={open || undefined}>
              <button type="button" className="t3g-ph-head" aria-expanded={open} onClick={() => setOpenPhase(open ? null : group.phase)}>
                <i style={{ background: PH_COLOR[group.phase] }} aria-hidden="true" /><b>{PH_NAME[group.phase]}</b><span className="num">{group.weeks.length}주</span><Fold />
              </button>
              {open && (
                <div className="t3g-ph-body">
                  <div className="t3g-chips t3g-chips--round" role="group" aria-label={`${PH_NAME[group.phase]} 주`}>
                    {group.weeks.map((week) => <button key={week.n} type="button" aria-pressed={week.n === shown.n} onClick={() => setPick(week.n)}>{week.n}주</button>)}
                  </div>
                  <ol className="t3g-days">
                    {/* 그 주 날짜 차례대로(프로그램 주가 일요일에 시작하면 일요일이 맨 앞 — 지난 일요일이 맨 뒤에 붙어 "일 쉼"으로 보이던 것). */}
                    {(shown.days.length === 7 ? [...shown.days].sort((a, b) => a.date.localeCompare(b.date)).map((each) => dayOf(each.date)) : MON_FIRST).map((weekday) => {
                      const day = shown.days.find((each) => dayOf(each.date) === weekday);
                      const run = day?.run;
                      const gym = day?.gym;
                      return (
                        <li key={weekday} data-today={day?.isToday || undefined} data-done={day?.done || undefined}>
                          <b>{DAY_NAME[weekday]}</b>
                          {run ? <><i style={{ background: `var(--t-${run.tone})` }} aria-hidden="true" /><span>{run.tagName || run.name}</span><span className="num">{run.km && run.km >= 8 ? `${Math.round(run.km)}km` : `${run.min}분`}</span></>
                            : gym ? <><i style={{ background: "var(--t-strength)" }} aria-hidden="true" /><span>근력</span><span className="num">{gym.min}분</span></>
                            : <span className="t3g-rest">쉼</span>}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {ask && (
        <BottomSheet title={`${on.title}${batchim(on.title) ? "을" : "를"} 그만둘까요`} onClose={() => setAsk(false)}>
          <div className="t3g-ask">
            <button type="button" className="t3d-day" onClick={() => { setAsk(false); api.stopProgram(); onBack(); }}>그만두기</button>
            <button type="button" className="t3d-go" onClick={() => setAsk(false)}>계속하기</button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

const Fold = () => <svg className="t3g-fold" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
