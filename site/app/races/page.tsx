// 대회: 공식 사이트로 확인한 전국 달리기 대회를 목록·달력·지도로 본다(누구나, 가입 없이).
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { RACES, RACES_TODAY, registrationState, toRow, upcomingRaces } from "@/data/races";
import { SIDO } from "@/data/regions";
import { scheduleYear } from "@/lib/race-seo";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_ORIGIN } from "@/lib/site";
import { A } from "@/components/ui";
import { RaceLinkList } from "@/components/seo/RaceCollection";
import { monthLabel } from "@/lib/dates";
import { RACE_DISTANCES, RACE_MONTHS, splitRaces } from "@/lib/race-collections";
import { RacesBrowser } from "./RacesBrowser";
import "./races.css";
import "./race-v3.css";
import "@/components/train-week/mobile/mobile.css";
import "@/components/train-week/mobile/plan-v3.css";

const dated = RACES.filter((race) => race.date);
// 굽는 날 기준 숫자(사이트를 3시간마다 다시 구워 접수 상태만 새로 계산한다 — 대회 정보는 공식 사이트에서 확인한 날짜 그대로).
// 날짜가 나온 대회와 날짜 발표 전 대회를 나눠 정직하게 적는다.
const coming = upcomingRaces(RACES, RACES_TODAY);
const tba = RACES.filter((race) => !race.date).length;
const openNow = coming.filter((race) => registrationState(race, RACES_TODAY).key === "open").length;

export const metadata: Metadata = pageMeta({
  title: `${scheduleYear(RACES_TODAY)} 마라톤 대회 일정 · 전국 접수 달력`,
  description: `날짜가 나온 다가오는 대회 ${coming.length}개(지금 접수 중 ${openNow}개)와 날짜 발표 전 대회 ${tba}개, 전국 ${SIDO.length}개 시·도 ${RACES.length}개. 풀·하프·10K·트레일을 날짜·지역·거리로 찾고, 공식 사이트로 확인한 날짜만 담았어요.`,
  path: "/races/",
  feed: true,
});

export default function RacesPage() {
  const list = {
    "@type": "ItemList",
    "@id": `${SITE_ORIGIN}/races/#list`,
    name: "전국 달리기 대회",
    numberOfItems: dated.length,
    itemListElement: dated.map((race, index) => ({ "@type": "ListItem", position: index + 1, name: race.name, url: `${SITE_ORIGIN}/races/${race.id}/` })),
  };
  return (
    <AppShell active="races">
      {/* 목록 줄 + 공식 사이트에서 확인한 날(자료의 checked 칸 · 대회마다 "확인한 날" 표시, 대개편 5 1단계). */}
      <RacesBrowser rows={RACES.map((race) => ({ ...toRow(race), checked: race.checked }))} />
      <RaceIndex />
      <JsonLd graph={[list, breadcrumbList([{ name: "대회", path: "/races/" }])]} />
    </AppShell>
  );
}

/**
 * 서버에서 그리는 대회 전체 목록(자바스크립트 없이도 읽히고, 검색엔진이 모든 대회 쪽을 찾게 — SEO_PLAN 5-6).
 * §53: 예전 "대회 모아 보기" 칩 판(바로·거리·달·지역·도구)은 없애고, 접어 둔 두 묶음만 둔다.
 * 날짜 발표 전 대회는 여기 한 곳에만(위 목록에서 따로 단추를 두지 않음). 도구 링크는 "러닝 도구" 메뉴(§56)로 옮김.
 */
function RaceIndex() {
  const { upcoming, tba } = splitRaces(RACES, RACES_TODAY);
  const months = [...new Set(upcoming.map((race) => race.date!.slice(0, 7)))];
  return (
    <section className="cx-index rc-index" aria-labelledby="cx-index-t">
      <h2 id="cx-index-t" className="sr-only">대회 전체 목록</h2>
      <details className="cx-fold">
        <summary>날짜 발표 전 대회 <b className="num">{tba.length}</b>개</summary>
        <div className="cx-fold-group"><RaceLinkList races={tba} show="prev" /></div>
      </details>
      <details className="cx-fold">
        <summary>다가오는 대회 전체 <b className="num">{upcoming.length}</b>개</summary>
        <p className="rc-index-links">
          <span>모아 보기</span>
          <A href="/races/weekend/">이번 주말</A>
          {RACE_DISTANCES.map((item) => <A key={item.key} href={`/races/distance/${item.key}/`}>{item.label}</A>)}
          {RACE_MONTHS.map((item) => <A key={item.key} href={`/races/month/${item.key}/`}>{item.label}</A>)}
        </p>
        {months.map((key) => (
          <div key={key} className="cx-fold-group">
            <h3>{monthLabel(key)}</h3>
            <RaceLinkList races={upcoming.filter((race) => race.date!.startsWith(key))} />
          </div>
        ))}
      </details>
    </section>
  );
}
