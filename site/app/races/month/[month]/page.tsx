// 달별 대회 모아 보기(/races/month/2027-03/). 날짜가 나온 대회가 2개 이상인 달만 쪽이 있다(lib/race-collections.ts).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionNav, CollectionNote, RaceCollectionBody } from "@/components/seo/RaceCollection";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { RACES, RACES_AS_OF, RACES_TODAY } from "@/data/races";
import { RACE_MONTHS, splitRaces } from "@/lib/race-collections";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return RACE_MONTHS.map((month) => ({ month: month.key }));
}

type Params = { params: Promise<{ month: string }> };
const monthOf = (key: string) => RACE_MONTHS.find((month) => month.key === key);
const racesIn = (key: string) => RACES.filter((race) => race.date?.startsWith(key));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const month = monthOf((await params).month);
  if (!month) return {};
  const list = racesIn(month.key);
  const sidos = [...new Set(list.map((race) => race.sido))];
  return pageMeta({
    title: `${month.label} 마라톤 대회 일정 ${list.length}개`,
    description: `${month.label}에 열리는 달리기 대회 ${list.length}개(${sidos.slice(0, 5).join("·")}${sidos.length > 5 ? " 등" : ""}). 날짜·장소·종목과 접수 상태를 한눈에, 공식 사이트로 확인한 날짜만 담았어요.`,
    path: `/races/month/${month.key}/`,
  });
}

export default async function RaceMonthPage({ params }: Params) {
  const month = monthOf((await params).month);
  if (!month) notFound();
  const list = racesIn(month.key);
  const { upcoming } = splitRaces(list, RACES_TODAY);
  const path = `/races/month/${month.key}/`;
  return (
    <AppShell active="races">
      <PageHeader breadcrumb={[{ label: "대회", href: "/races/" }, { label: month.label }]} title={`${month.label} 마라톤 대회`} meta={`대회 ${list.length}개 · 다가오는 대회 ${upcoming.length}개`} />
      <p className="cx-intro">{month.label}에 열리는 전국 달리기 대회예요. 카드를 누르면 접수 일정·코스·참가비와 공식 사이트 링크가 있어요.</p>
      <RaceCollectionBody races={list} today={RACES_TODAY} empty={`${month.label} 대회는 모두 끝났어요. 아래 모아 보기에서 다른 달을 골라 보세요.`} />
      <CollectionNav current={path} />
      <CollectionNote asOf={RACES_AS_OF} today={RACES_TODAY} />
      <JsonLd graph={[
        { "@type": "ItemList", "@id": `${SITE_ORIGIN}${path}#list`, name: `${month.label} 마라톤 대회`, numberOfItems: list.length, itemListElement: list.map((race, index) => ({ "@type": "ListItem", position: index + 1, name: race.name, url: `${SITE_ORIGIN}/races/${race.id}/` })) },
        breadcrumbList([{ name: "대회", path: "/races/" }, { name: month.label, path }]),
      ]} />
    </AppShell>
  );
}
