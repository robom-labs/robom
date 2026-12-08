// 대회: 공식 사이트로 확인한 전국 달리기 대회를 목록·달력·지도로 본다(누구나, 가입 없이).
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { RACE_ROWS, RACES, RACES_AS_OF } from "@/data/races";
import { SIDO } from "@/data/regions";
import { pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import { RacesBrowser } from "./RacesBrowser";
import "./races.css";

const dated = RACES.filter((race) => race.date);

export const metadata: Metadata = pageMeta({
  title: "전국 마라톤·달리기 대회 달력",
  description: `전국 ${SIDO.length}개 시·도의 마라톤·하프·10K·트레일 대회 ${RACES.length}개를 날짜, 지역, 거리, 접수 상태로 찾아보세요. 공식 사이트로 확인한 날짜와 참가비만 담았어요.`,
  path: "/races/",
  feed: true,
});

export default function RacesPage() {
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${SITE_ORIGIN}/races/#list`,
    name: "전국 달리기 대회",
    numberOfItems: dated.length,
    itemListElement: dated.map((race, index) => ({ "@type": "ListItem", position: index + 1, name: race.name, url: `${SITE_ORIGIN}/races/${race.id}/` })),
  };
  return (
    <AppShell active="races">
      <RacesBrowser rows={[...RACE_ROWS]} asOf={RACES_AS_OF} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(list) }} />
    </AppShell>
  );
}
