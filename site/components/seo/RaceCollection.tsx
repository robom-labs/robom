// 대회 모아 보기 쪽의 공통 부품(서버에서 그린다 → 첫 HTML 에 진짜 대회 링크가 들어간다, SEO_PLAN 5-6).
// 카드는 대회 목록·첫 화면과 같은 RaceCard. 날짜 발표 전 대회는 짧은 줄 목록(지난 대회 날만 적고 날짜를 지어내지 않는다).
import type { ReactNode } from "react";
import { RaceCard } from "@/components/RaceCard";
import { A, SectionTitle } from "@/components/ui";
import { toRow, type Race } from "@/data/races";
import { formatDay, formatFullDay } from "@/lib/dates";
import { RACE_DISTANCES, RACE_MONTHS, RACE_REGIONS, splitRaces } from "@/lib/race-collections";
import "./collections.css";

const placeText = (race: Pick<Race, "sido" | "city">) => `${race.sido}${race.city ? ` ${race.city}` : ""}`;

/** 대회 카드 격자(다가오는 대회). */
export function RaceGrid({ races, today }: { races: readonly Race[]; today: string }) {
  return <div className="cx-grid">{races.map((race) => <RaceCard key={race.id} race={toRow(race)} today={today} />)}</div>;
}

/** 짧은 줄 목록: 이름(링크) + 날짜·지역 한 줄. */
export function RaceLinkList({ races, show = "date" }: { races: readonly Race[]; show?: "date" | "prev" }) {
  return (
    <ul className="cx-list">
      {races.map((race) => (
        <li key={race.id}>
          <A href={`/races/${race.id}/`}>{race.name}</A>
          <span>
            {show === "date" && race.date ? formatFullDay(race.date) : race.prevDate ? `지난 대회 ${formatFullDay(race.prevDate)}` : "날짜 발표 전"}
            {" · "}{placeText(race)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 한 묶음(달·지역·거리)의 대회를 다가오는 · 날짜 발표 전 · 끝난 순서로. 비면 그렇다고 적는다. */
export function RaceCollectionBody({ races, today, empty }: { races: readonly Race[]; today: string; empty: string }) {
  const { upcoming, ended, tba } = splitRaces(races, today);
  return (
    <>
      <section className="cx-sec" aria-labelledby="cx-up">
        <SectionTitle id="cx-up">다가오는 대회 <span className="cx-n">{upcoming.length}개</span></SectionTitle>
        {upcoming.length ? <RaceGrid races={upcoming} today={today} /> : <p className="cx-empty">{empty}</p>}
      </section>
      {tba.length > 0 && (
        <section className="cx-sec" aria-labelledby="cx-tba">
          <SectionTitle id="cx-tba">날짜 발표 전 <span className="cx-n">{tba.length}개</span></SectionTitle>
          <p className="cx-lead">올해 날짜가 아직 안 나온 대회예요. 지난 대회 날만 적고, 날짜가 나오면 공식 사이트로 확인해 바로 올려요.</p>
          <RaceLinkList races={tba} show="prev" />
        </section>
      )}
      {ended.length > 0 && (
        <section className="cx-sec" aria-labelledby="cx-end">
          <SectionTitle id="cx-end">끝난 대회 <span className="cx-n">{ended.length}개</span></SectionTitle>
          <RaceLinkList races={ended} />
        </section>
      )}
    </>
  );
}

/** 다른 모아 보기로 가는 길(달·지역·거리·이번 주말·도구). 지금 쪽은 aria-current. */
export function CollectionNav({ current }: { current?: string }) {
  const link = (href: string, label: ReactNode, key = href) => (
    <A key={key} className="cx-chip" href={href} aria-current={current === href ? "page" : undefined}>{label}</A>
  );
  return (
    <nav className="cx-nav" aria-label="대회 모아 보기">
      <h2 className="cx-nav-t">대회 모아 보기</h2>
      <div className="cx-nav-row">
        <span className="cx-nav-k">바로</span>
        <div>{link("/races/weekend/", "이번 주말")}{link("/races/", "전국 대회 달력")}</div>
      </div>
      <div className="cx-nav-row">
        <span className="cx-nav-k">거리</span>
        <div>{RACE_DISTANCES.map((item) => link(`/races/distance/${item.key}/`, item.label))}</div>
      </div>
      <div className="cx-nav-row">
        <span className="cx-nav-k">달</span>
        <div>{RACE_MONTHS.map((month) => link(`/races/month/${month.key}/`, <><small>{month.key.slice(2, 4)}년</small>{Number(month.key.slice(5))}월</>))}</div>
      </div>
      <div className="cx-nav-row">
        <span className="cx-nav-k">지역</span>
        <div>{RACE_REGIONS.map(({ sido }) => link(`/races/region/${sido.slug}/`, sido.name))}</div>
      </div>
      <div className="cx-nav-row">
        <span className="cx-nav-k">도구</span>
        <div>{link("/tools/pace/", "페이스 계산기")}{link("/guide/what-to-wear/", "기온별 러닝 복장")}{link("/places/", "전국 러닝 코스")}</div>
      </div>
    </nav>
  );
}

/** 자료 기준 한 줄(모든 모아 보기 쪽 같은 모양). */
export function CollectionNote({ asOf, today }: { asOf: string; today: string }) {
  return <p className="cx-note">자료 기준일 {formatFullDay(asOf)} · {formatDay(today)} 기준으로 다가오는 대회와 끝난 대회를 나눔 · 공식 사이트로 확인한 날짜만</p>;
}
