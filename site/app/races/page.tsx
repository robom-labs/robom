// 대회: 공식 사이트로 확인한 전국 달리기 대회를 목록·달력·지도로 본다(누구나, 가입 없이).
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { RACE_ROWS, RACES, RACES_AS_OF, RACES_TODAY, registrationState, upcomingRaces } from "@/data/races";
import { SIDO } from "@/data/regions";
import { scheduleYear } from "@/lib/race-seo";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_ORIGIN } from "@/lib/site";
import { CollectionNav, RaceLinkList } from "@/components/seo/RaceCollection";
import { monthLabel } from "@/lib/dates";
import { splitRaces } from "@/lib/race-collections";
import { RacesBrowser } from "./RacesBrowser";
import "./races.css";

const dated = RACES.filter((race) => race.date);
// 굽는 날 기준 숫자(3시간마다 다시 굽는다). 날짜가 나온 대회와 날짜 발표 전 대회를 나눠 정직하게 적는다.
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
      <RacesBrowser rows={[...RACE_ROWS]} asOf={RACES_AS_OF} />
      <RaceIndex />
      <JsonLd graph={[list, breadcrumbList([{ name: "대회", path: "/races/" }])]} />
    </AppShell>
  );
}

/**
 * 서버에서 그리는 대회 전체 목록(자바스크립트 없이도 읽히고, 검색엔진이 모든 대회 쪽을 찾게 — SEO_PLAN 5-6).
 * 위의 달력·목록·지도는 브라우저에서 오늘 날짜로 다시 그리므로, 여기는 접어 둔 목록과 모아 보기 길잡이만 둔다.
 */
function RaceIndex() {
  const { upcoming, tba } = splitRaces(RACES, RACES_TODAY);
  const months = [...new Set(upcoming.map((race) => race.date!.slice(0, 7)))];
  return (
    <section className="cx-index" aria-labelledby="cx-index-t">
      <h2 id="cx-index-t" className="sr-only">대회 전체 목록과 모아 보기</h2>
      <CollectionNav current="/races/" />
      <details className="cx-fold">
        <summary>날짜가 나온 다가오는 대회 <b className="num">{upcoming.length}</b>개 모두 보기</summary>
        {months.map((key) => (
          <div key={key} className="cx-fold-group">
            <h3>{monthLabel(key)}</h3>
            <RaceLinkList races={upcoming.filter((race) => race.date!.startsWith(key))} />
          </div>
        ))}
      </details>
      <details className="cx-fold">
        <summary>날짜 발표 전 대회 <b className="num">{tba.length}</b>개 모두 보기</summary>
        <div className="cx-fold-group"><RaceLinkList races={tba} show="prev" /></div>
      </details>
    </section>
  );
}
