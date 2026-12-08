// 지역별 대회 모아 보기(/races/region/seoul/). 대회가 하나라도 있는 시·도만 쪽이 있다. 같은 지역 러닝 코스로도 잇는다.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionNav, CollectionNote, RaceCollectionBody } from "@/components/seo/RaceCollection";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { A, PageHeader } from "@/components/ui";
import { placesOf } from "@/data/places";
import { RACES, RACES_AS_OF, RACES_TODAY } from "@/data/races";
import { RACE_REGIONS, splitRaces } from "@/lib/race-collections";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return RACE_REGIONS.map(({ sido }) => ({ sido: sido.slug }));
}

type Params = { params: Promise<{ sido: string }> };
const regionOf = (slug: string) => RACE_REGIONS.find(({ sido }) => sido.slug === slug)?.sido;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const sido = regionOf((await params).sido);
  if (!sido) return {};
  const list = RACES.filter((race) => race.sido === sido.name);
  const { upcoming, tba } = splitRaces(list, RACES_TODAY);
  return pageMeta({
    title: `${sido.name} 마라톤 대회 일정 ${list.length}개`,
    description: `${sido.fullName}에서 열리는 달리기 대회 ${list.length}개. 날짜가 나온 다가오는 대회 ${upcoming.length}개와 날짜 발표 전 ${tba.length}개를 접수 상태·종목과 함께, 공식 사이트로 확인한 날짜만 담았어요.`,
    path: `/races/region/${sido.slug}/`,
  });
}

export default async function RaceRegionPage({ params }: Params) {
  const sido = regionOf((await params).sido);
  if (!sido) notFound();
  const list = RACES.filter((race) => race.sido === sido.name);
  const { upcoming } = splitRaces(list, RACES_TODAY);
  const path = `/races/region/${sido.slug}/`;
  const placeCount = placesOf(sido.name).length;
  return (
    <AppShell active="races">
      <PageHeader breadcrumb={[{ label: "대회", href: "/races/" }, { label: `${sido.name} 대회` }]} title={`${sido.name} 마라톤 대회`} meta={`대회 ${list.length}개 · 다가오는 대회 ${upcoming.length}개`} />
      <p className="cx-intro">
        {sido.fullName}에서 열리는 달리기 대회예요.
        {placeCount > 0 && <> 대회 전에 몸 풀 곳은 <A href={`/places/${sido.slug}/`}>{sido.name} 러닝 코스 {placeCount}곳</A>에서 찾아보세요.</>}
      </p>
      <RaceCollectionBody races={list} today={RACES_TODAY} empty={`${sido.name}에서 날짜가 나온 다가오는 대회는 아직 없어요. 날짜가 나오면 공식 사이트로 확인해 바로 올려요.`} />
      <CollectionNav current={path} />
      <CollectionNote asOf={RACES_AS_OF} today={RACES_TODAY} />
      <JsonLd graph={[
        { "@type": "ItemList", "@id": `${SITE_ORIGIN}${path}#list`, name: `${sido.name} 마라톤 대회`, numberOfItems: list.length, itemListElement: list.map((race, index) => ({ "@type": "ListItem", position: index + 1, name: race.name, url: `${SITE_ORIGIN}/races/${race.id}/` })) },
        breadcrumbList([{ name: "대회", path: "/races/" }, { name: `${sido.name} 대회`, path }]),
      ]} />
    </AppShell>
  );
}
