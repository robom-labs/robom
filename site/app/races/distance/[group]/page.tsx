// 거리별 대회 모아 보기(/races/distance/half/). 풀·하프·10K·5K·트레일 5가지.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionNav, CollectionNote, RaceCollectionBody } from "@/components/seo/RaceCollection";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { A, PageHeader } from "@/components/ui";
import { RACES, RACES_AS_OF, RACES_TODAY } from "@/data/races";
import { RACE_DISTANCES, hasDistance, splitRaces } from "@/lib/race-collections";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return RACE_DISTANCES.map((item) => ({ group: item.key }));
}

type Params = { params: Promise<{ group: string }> };
const groupOf = (key: string) => RACE_DISTANCES.find((item) => item.key === key);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const group = groupOf((await params).group);
  if (!group) return {};
  const list = RACES.filter((race) => hasDistance(race, group.key));
  const { upcoming } = splitRaces(list, RACES_TODAY);
  return pageMeta({
    title: `${group.title} 일정 ${list.length}개 · 전국`,
    description: `${group.about} ${list.length}개를 전국에서 모았어요. 날짜가 나온 다가오는 대회 ${upcoming.length}개를 가까운 날부터, 접수 상태와 지역까지 공식 사이트로 확인한 것만.`,
    path: `/races/distance/${group.key}/`,
  });
}

export default async function RaceDistancePage({ params }: Params) {
  const group = groupOf((await params).group);
  if (!group) notFound();
  const list = RACES.filter((race) => hasDistance(race, group.key));
  const { upcoming } = splitRaces(list, RACES_TODAY);
  const path = `/races/distance/${group.key}/`;
  return (
    <AppShell active="races">
      <PageHeader breadcrumb={[{ label: "대회", href: "/races/" }, { label: group.label }]} title={group.title} meta={`대회 ${list.length}개 · 다가오는 대회 ${upcoming.length}개`} />
      <p className="cx-intro">{group.about}를 전국에서 모았어요. 목표 기록이 있다면 <A href="/tools/pace/">페이스 계산기</A>로 구간마다 지나는 시각을 미리 볼 수 있어요.</p>
      <RaceCollectionBody races={list} today={RACES_TODAY} empty={`날짜가 나온 다가오는 ${group.label} 대회는 아직 없어요. 날짜가 나오면 공식 사이트로 확인해 바로 올려요.`} />
      <CollectionNav current={path} />
      <CollectionNote asOf={RACES_AS_OF} today={RACES_TODAY} />
      <JsonLd graph={[
        { "@type": "ItemList", "@id": `${SITE_ORIGIN}${path}#list`, name: group.title, numberOfItems: list.length, itemListElement: list.map((race, index) => ({ "@type": "ListItem", position: index + 1, name: race.name, url: `${SITE_ORIGIN}/races/${race.id}/` })) },
        breadcrumbList([{ name: "대회", path: "/races/" }, { name: group.label, path }]),
      ]} />
    </AppShell>
  );
}
