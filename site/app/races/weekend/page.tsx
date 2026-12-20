// 이번 주말 대회(/races/weekend/). 주소는 하나, 안의 대회는 굽는 날(사이트를 3시간마다 다시 구움) 기준 이번 주말 · 다음 주말.
// 3시간마다 바뀌는 것은 "이번 주말"과 접수 상태 계산뿐 — 대회 정보를 3시간마다 다시 확인하는 것은 아니다(12/9 점검 "틀린 3시간마다").
import type { Metadata } from "next";
import { CollectionNav, RaceGrid } from "@/components/seo/RaceCollection";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { A, PageHeader, SectionTitle } from "@/components/ui";
import { RACES_TODAY } from "@/data/races";
import { formatDay } from "@/lib/dates";
import { racesOnWeekend, weekendsFrom } from "@/lib/race-collections";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";

const PATH = "/races/weekend/";
const [thisWeekend, nextWeekend] = weekendsFrom(RACES_TODAY);
const thisRaces = racesOnWeekend(thisWeekend, RACES_TODAY);
const nextRaces = racesOnWeekend(nextWeekend, RACES_TODAY);
const span = (weekend: { sat: string; sun: string }) => `${formatDay(weekend.sat)}~${formatDay(weekend.sun)}`;

export const metadata: Metadata = pageMeta({
  title: `이번 주말 마라톤 대회 ${thisRaces.length}개 · ${span(thisWeekend)}`,
  description: `이번 주말(${span(thisWeekend)}) 전국 달리기 대회 ${thisRaces.length}개와 다음 주말 ${nextRaces.length}개. 출발 장소·종목·접수 상태를 한눈에. 접수 상태는 3시간마다 다시 계산하고, 대회 날짜는 공식 사이트에서 확인한 것만 담았어요.`,
  path: PATH,
});

function Weekend({ id, title, weekend, races }: { id: string; title: string; weekend: { sat: string; sun: string }; races: ReturnType<typeof racesOnWeekend> }) {
  return (
    <section className="cx-sec" aria-labelledby={id}>
      <SectionTitle id={id}>{title} <span className="cx-when">{span(weekend)}</span> <span className="cx-n">{races.length}개</span></SectionTitle>
      {races.length
        ? <RaceGrid races={races} today={RACES_TODAY} />
        : <p className="cx-empty" data-copy="empty">이 주말에 날짜가 나온 대회는 없어요. <A href="/races/">전국 대회 달력</A>에서 다른 날을 찾아보세요.</p>}
    </section>
  );
}

export default function RaceWeekendPage() {
  const all = [...thisRaces, ...nextRaces];
  return (
    <AppShell active="races">
      <PageHeader breadcrumb={[{ label: "대회", href: "/races/" }, { label: "이번 주말" }]} title="이번 주말 마라톤 대회" meta={`${formatDay(RACES_TODAY)} 기준 · 이번 주말 ${thisRaces.length}개 · 다음 주말 ${nextRaces.length}개`} />
      <p className="cx-intro">주말에 나갈 대회를 찾나요? 이번 주말과 다음 주말에 열리는 전국 대회예요. 접수가 끝난 대회도 응원하러 가거나 내년을 준비할 수 있게 함께 보여 줘요.</p>
      <Weekend id="cx-this" title="이번 주말" weekend={thisWeekend} races={thisRaces} />
      <Weekend id="cx-next" title="다음 주말" weekend={nextWeekend} races={nextRaces} />
      <CollectionNav current={PATH} />
      <JsonLd graph={[
        { "@type": "ItemList", "@id": `${SITE_ORIGIN}${PATH}#list`, name: "이번 주말 마라톤 대회", numberOfItems: all.length, itemListElement: all.map((race, index) => ({ "@type": "ListItem", position: index + 1, name: race.name, url: `${SITE_ORIGIN}/races/${race.id}/` })) },
        breadcrumbList([{ name: "대회", path: "/races/" }, { name: "이번 주말", path: PATH }]),
      ]} />
    </AppShell>
  );
}
