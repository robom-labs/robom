// 대회: 공식 사이트로 확인한 전국 달리기 대회를 목록·달력·지도로 본다(누구나, 가입 없이).
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { RACE_ROWS, RACES, RACES_AS_OF, RACES_TODAY, registrationState, upcomingRaces } from "@/data/races";
import { SIDO } from "@/data/regions";
import { scheduleYear } from "@/lib/race-seo";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_ORIGIN } from "@/lib/site";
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
      <JsonLd graph={[list, breadcrumbList([{ name: "대회", path: "/races/" }])]} />
    </AppShell>
  );
}
