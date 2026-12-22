"use client";
// 대회(시안 2판 RaceA): [대회 | 코스] → 내 대회 D-day 카드 → [필터] [달력] [지도] [내 대회] → 해마다 묶은 목록(날짜 · 이름 · 거리 · 종).
// 종을 누르면 알림 켬/끔 + 아래 「알림을 켰어요 되돌리기」. 필터 = 지역 · 종목 · 달 → [보기].
import { useEffect, useState, type ReactNode } from "react";
import { A } from "@/components/ui";
import { BottomSheet } from "@/components/train-week/mobile/BottomSheet";
import { DISTANCE_GROUPS, type DistanceGroup, type RaceRow } from "@/data/races";
import { daysUntil, weekday } from "@/lib/dates";
import type { Badge } from "./race-status";

type Row = RaceRow & { badge: Badge };

/** 지역 칩(시안): 전국 · 서울 · 경기 · 인천 · 강원 · 충청 · 전라 · 경상 · 제주. 묶음은 시·도 여럿. */
export const AREAS: readonly { name: string; sido: readonly string[] }[] = [
  { name: "서울", sido: ["서울"] }, { name: "경기", sido: ["경기"] }, { name: "인천", sido: ["인천"] }, { name: "강원", sido: ["강원"] },
  { name: "충청", sido: ["대전", "세종", "충북", "충남"] }, { name: "전라", sido: ["광주", "전북", "전남"] },
  { name: "경상", sido: ["부산", "대구", "울산", "경북", "경남"] }, { name: "제주", sido: ["제주"] },
];
export const inArea = (area: string | null, sido: string) => !area || (AREAS.find((item) => item.name === area)?.sido.includes(sido) ?? true);

const Ico = ({ d, size = 16 }: { d: ReactNode; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
export const BELL = <path d="M6.25 16.25V11a5.75 5.75 0 1 1 11.5 0v5.25l1.5 1.75H4.75zM10 20.25a2 2 0 0 0 4 0" />;

/** 위 두 칸: 대회 | 코스 */
export function RaceSeg({ on }: { on: "races" | "places" }) {
  return (
    <nav className="r3-seg" aria-label="대회와 코스">
      <A href="/races/" aria-current={on === "races" ? "page" : undefined}>대회</A>
      <A href="/places/" aria-current={on === "places" ? "page" : undefined}>코스</A>
    </nav>
  );
}

/** 내 대회 D-day(내 대회 → 없으면 알림 켠 가장 가까운 대회). */
export function DdayCard({ race, today }: { race: Row | null; today: string }) {
  if (!race?.date) return null;
  const d = daysUntil(race.date, today);
  if (d < 0) return null;
  return (
    <A className="r3-dday" href={`/races/${race.id}/`}>
      <span className="r3-dday-l">
        <b>{race.name}{race.badge.key === "open" && <em className="r3-open">접수 중</em>}</b>
        <small>{+race.date.slice(5, 7)}월 {+race.date.slice(8, 10)}일 {weekday(race.date)}요일</small>
      </span>
      <b className="num r3-dday-n">{d === 0 ? "D-DAY" : `D-${d}`}</b>
    </A>
  );
}

export function ChipBar({ view, onView, filtered, onFilter, mine, onMine }: { view: string; onView: (v: "list" | "calendar" | "map") => void; filtered: boolean; onFilter: () => void; mine: boolean; onMine: () => void }) {
  return (
    <div className="r3-chips" role="group" aria-label="보기">
      <button type="button" className="r3-chip" data-on={filtered || undefined} onClick={onFilter}><Ico d={<path d="M4 6h16M7 12h10M10 18h4" />} />필터</button>
      <button type="button" className="r3-chip" aria-pressed={view === "calendar"} onClick={() => onView(view === "calendar" ? "list" : "calendar")}><Ico d={<><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M4 10h16" /></>} />달력</button>
      <button type="button" className="r3-chip" aria-pressed={view === "map"} onClick={() => onView(view === "map" ? "list" : "map")}><Ico d={<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6zM9 4v14M15 6v14" />} />지도</button>
      <button type="button" className="r3-chip" aria-pressed={mine} onClick={onMine}><Ico d={BELL} />내 대회</button>
    </div>
  );
}

/** 해마다 묶은 목록. */
export function RaceList<T extends Row>({ races, alerts, onBell, onPick, today }: { races: T[]; alerts: readonly string[]; onBell: (race: T) => void; onPick: (race: T) => void; today: string }) {
  const years: [string, T[]][] = [];
  for (const race of races) {
    const year = race.date?.slice(0, 4) ?? "날짜 발표 전";
    const last = years[years.length - 1];
    if (last && last[0] === year) last[1].push(race); else years.push([year, [race]]);
  }
  const thisYear = today.slice(0, 4);
  return (
    <div className="r3-list">
      {years.map(([year, list]) => (
        <section key={year} aria-label={`${year}${/\d/.test(year) ? "년" : ""}`}>
          {year !== thisYear && <h2 className="r3-year">{year}{/\d/.test(year) ? "년" : ""}</h2>}
          <ul>
            {list.map((race) => {
              const on = alerts.includes(race.id);
              return (
                <li key={race.id} className="r3-row">
                  <button type="button" className="r3-row-in" onClick={() => onPick(race)}>
                    <span className="r3-date">{race.date ? <><small>{+race.date.slice(5, 7)}월</small><b className="num">{+race.date.slice(8, 10)}</b></> : <small>미정</small>}</span>
                    <span className="r3-name">
                      <b>{race.name}{race.badge.key === "open" && <em className="r3-open">접수 중</em>}</b>
                      <small>{distText(race)}</small>
                    </span>
                  </button>
                  <button type="button" className="r3-bell" aria-pressed={on} aria-label={`${race.name} 접수 알림 ${on ? "끄기" : "켜기"}`} onClick={() => onBell(race)}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">{BELL}</svg>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
const DIST_NAME: Record<string, string> = { full: "풀", half: "하프", "10k": "10km", "5k": "5km" };
const distText = (race: RaceRow) => [...new Set(race.distances.map((item) => DIST_NAME[item.group] ?? item.label))].join(" ");

/** 필터: 지역 · 종목 · 달 → [보기]. */
export function FilterSheet({ area, dists, months, monthChoices, onApply, onClose }: {
  area: string | null; dists: DistanceGroup[]; months: string[]; monthChoices: string[];
  onApply: (next: { area: string | null; dists: DistanceGroup[]; months: string[] }) => void; onClose: () => void;
}) {
  const [a, setA] = useState(area);
  const [d, setD] = useState(dists);
  const [m, setM] = useState(months);
  const flip = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  return (
    <div className="twm r3-fwrap">
    <BottomSheet title="필터" onClose={onClose}>
      <div className="r3-fs">
        <p>지역</p>
        <div className="r3-fs-row">
          <button type="button" className="r3-pick" aria-pressed={!a} onClick={() => setA(null)}>전국</button>
          {AREAS.map((item) => <button key={item.name} type="button" className="r3-pick" aria-pressed={a === item.name} onClick={() => setA(a === item.name ? null : item.name)}>{item.name}</button>)}
        </div>
        <p>종목</p>
        <div className="r3-fs-row">
          {(["5k", "10k", "half", "full"] as const).map((key) => DISTANCE_GROUPS.find((group) => group.key === key)!).map((group) => <button key={group.key} type="button" className="r3-pick" aria-pressed={d.includes(group.key)} onClick={() => setD(flip(d, group.key))}>{DIST_NAME[group.key] ?? group.label}</button>)}
        </div>
        <p>달</p>
        <div className="r3-fs-row">
          {monthChoices.map((key) => <button key={key} type="button" className="r3-pick" aria-pressed={m.includes(key)} onClick={() => setM(flip(m, key))}>{+key.slice(5, 7)}월</button>)}
        </div>
        <button type="button" className="r3-go" onClick={() => { onApply({ area: a, dists: d, months: m }); onClose(); }}>보기</button>
      </div>
    </BottomSheet>
    </div>
  );
}

/** 「알림을 켰어요 되돌리기」 */
export function UndoToast({ text, onUndo, onDone }: { text: string; onUndo: () => void; onDone: () => void }) {
  useEffect(() => { const timer = window.setTimeout(onDone, 6000); return () => window.clearTimeout(timer); }, [text, onDone]);
  return <div className="t3p-toast" role="status"><span>{text}</span><button type="button" onClick={() => { onUndo(); onDone(); }}>되돌리기</button></div>;
}
