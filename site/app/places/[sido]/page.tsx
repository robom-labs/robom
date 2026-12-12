// 시·도별 러닝 코스. 시·도마다 정적 쪽 하나(/places/busan/). 찾기 결과는 /places/busan/#장소 로 들어온다.
// 맨 위 지역 바로가기: 전국 + 16개 시·도(행정 순서 고정, 같은 크기, 개수 작게). 카드는 찾기 화면과 같은 틀(종류·지역 · 코스 길이 · 한 줄 설명, §54).
// 대개편 6+7 1단계: 카드 사진 자료는 서버에서 곳마다 만들어 넘긴다(사진 출처 묶음을 화면 스크립트에 싣지 않음), 사진은 보일 때만 받는다.
// v2 6+7 1차: 작은 카드(사진 1장, 찾기 화면 카드와 같은 틀) · 20곳씩 더 보기(RegionList) — 폰 쪽 길이 60,000px → 8,000px 아래(2-1 B-3).
// 쪽 아래 작은 글(자료 기준일·후기 준비 중)은 두지 않는다 — 설정 맨 아래 "자료 안내". 그린 지도 출처만 지도 바로 아래에 작게.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconMap } from "@/components/icons";
import { KOREA_MAP_CREDIT } from "@/components/KoreaMap";
import { AppShell } from "@/components/shell";
import { A, Button, Card, PageHeader } from "@/components/ui";
import { amenitiesOf } from "@/data/place-info-data";
import { PLACES, placesOf, placesOn, type Place } from "@/data/places";
import { placeSummary } from "@/data/place-summary";
import { SIDO, SIDO_ALIASES, sidoBySlug, type Sido } from "@/data/regions";
import { todayInKorea } from "@/lib/dates";
import { breadcrumbList, jsonLdSafe, pageMeta } from "@/lib/seo";
import { placePath } from "@/lib/race-collections";
import { SITE_ORIGIN } from "@/lib/site";
import { KIND_COLOR, KIND_FILTERS, KIND_GLYPH, KindLabel, kindIconOf, kindName } from "../kinds";
import { lenOf, thumbOf } from "../card-data";
import { NaverPhotosLink } from "../PlacePhotos";
import { PlaceThumb } from "../thumb";
import { LengthLine } from "../units";
import { RegionList } from "./RegionList";
import { RegionMap } from "./RegionMap";
import "../places.css";

export const dynamicParams = false;

export function generateStaticParams() {
  // 행정구역이 바뀌기 전 주소(/places/gwangju/ 등)도 같은 내용으로 만들고, canonical 은 새 주소로 둔다.
  return [...SIDO.map((sido) => sido.slug), ...Object.keys(SIDO_ALIASES)].map((slug) => ({ sido: slug }));
}

type Params = { params: Promise<{ sido: string }> };

/** 그 지역에 있는 종류를 많은 순서로. */
function kindsOf(places: readonly Place[]) {
  return KIND_FILTERS.map((filter) => ({ kind: filter.id, items: places.filter((place) => kindName(place.kind) === filter.id) }))
    .filter((group) => group.items.length)
    .sort((a, b) => b.items.length - a.items.length);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = (await params).sido;
  const sido = sidoBySlug(slug);
  if (!sido) return {};
  const places = placesOn(todayInKorea(), placesOf(sido.name)); // 철 따라 실내인 곳은 굽는 날 기준(매일 다시 굽기)
  const names = places.slice(0, 3).map((place) => place.name).join(", ");
  const kinds = kindsOf(places).slice(0, 3).map((group) => group.kind).join("·");
  return pageMeta({
    title: `${sido.name} 러닝 코스 ${places.length}곳 · ${kinds}`,
    description: `${sido.fullName} 러닝 코스 ${places.length}곳. ${names}${places.length > 3 ? " 등" : ""} · ${kinds} 코스의 길이·화장실·주차와 네이버 지도 코스 선.`,
    path: `/places/${sido.slug}/`,
    ...(slug !== sido.slug ? { index: false } : {}),
  });
}

function structuredData(sido: Sido, places: readonly Place[]) {
  const url = `${SITE_ORIGIN}/places/${sido.slug}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        "@id": `${url}#places`,
        name: `${sido.name} 러닝 코스`,
        numberOfItems: places.length,
        itemListElement: places.map((place, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Place",
            "@id": `${url}#${place.id}`,
            name: place.name,
            url: `${SITE_ORIGIN}${placePath(place)}`,
            address: { "@type": "PostalAddress", addressCountry: "KR", addressRegion: sido.fullName, addressLocality: place.city },
            geo: { "@type": "GeoCoordinates", latitude: place.lat, longitude: place.lng },
          },
        })),
      },
      breadcrumbList([{ name: "러닝 코스", path: "/places/" }, { name: sido.name, path: `/places/${sido.slug}/` }]),
    ],
  };
}

/** 작은 카드(사진 1장 · 이름 · 종류·지역 · 코스 길이 · 한 줄 설명). 카드 전체가 그 코스 쪽 링크, 아래 한 줄은 네이버 지도 사진·리뷰(§15-21). */
function PlaceCard({ place }: { place: Place }) {
  return (
    <article className="pl-r-card" id={place.id}>
      <A className="pl-card pl-r-name" href={placePath(place)}>
        <PlaceThumb place={place} thumb={thumbOf(place)} />
        <div className="pl-card-main">
          <h2 className="pl-card-name">{place.name}</h2>
          <span className="pl-card-meta"><KindLabel kind={place.kind} /><span>{place.city}</span></span>
          <span className="pl-card-len"><LengthLine len={lenOf(place)} kind={place.kind} /></span>
          <span className="pl-card-say">{placeSummary(place)}</span>
        </div>
      </A>
      <NaverPhotosLink place={place} className="pl-r-naver" />
    </article>
  );
}

export default async function PlacesRegionPage({ params }: Params) {
  const sido = sidoBySlug((await params).sido);
  if (!sido) notFound();
  const places = placesOn(todayInKorea(), placesOf(sido.name)); // 철 따라 실내인 곳은 굽는 날 기준(매일 다시 굽기)
  const pins = places.map((place) => ({ id: place.id, lat: place.lat, lng: place.lng, label: place.name, caption: place.name, color: KIND_COLOR[kindIconOf(place.kind)], glyph: KIND_GLYPH[kindIconOf(place.kind)], rank: place.course ? 1 : 0, amenities: amenitiesOf(place) }));
  const byKind = kindsOf(places);
  // 많은 종류부터, 종류 안에서는 자료 차례 그대로(예전 종류별 묶음과 같은 차례). 20곳씩 보인다.
  const ordered = byKind.flatMap((group) => group.items);

  return (
    <AppShell active="places">
      <PageHeader
        breadcrumb={[{ label: "러닝 코스", href: "/places/" }, { label: sido.name }]}
        title={`${sido.name} 러닝 코스`}
        meta={byKind.map((group) => `${group.kind} ${group.items.length}`).join(" · ")}
        action={<Button href="/places/"><IconMap size={18} />전국 지도에서 찾기</Button>}
      />

      <nav className="pl-r-regions" aria-label="지역 바로가기">
        <A className="pl-region" href="/places/"><b>전국</b><span className="num">{PLACES.length}</span></A>
        {SIDO.map((item) => {
          const count = placesOf(item.name).length;
          return (
            <A key={item.slug} className="pl-region" href={`/places/${item.slug}/`} aria-current={item.name === sido.name ? "page" : undefined} data-zero={count ? undefined : true}>
              <b>{item.name}</b><span className="num">{count}</span>
            </A>
          );
        })}
      </nav>

      <Card flush className="pl-r-map">
        <RegionMap pins={pins} sido={sido.name} label={`${sido.name} 러닝 코스 지도. ${places.length}곳`} />
      </Card>
      {/* 휴대폰에서는 출처 글이 지도를 가리므로 지도 바로 아래에 적는다. */}
      <p className="pl-note pl-r-credit">{KOREA_MAP_CREDIT}</p>

      <section className="pl-r-group" aria-label={`${sido.name} 러닝 코스 ${places.length}곳`}>
        <RegionList ids={ordered.map((place) => place.id)}>
          {ordered.map((place) => <PlaceCard key={place.id} place={place} />)}
        </RegionList>
      </section>

      {/* 사진 저작권 표시(사진마다 아래 한 줄 + 모아 보기)는 그 자리에 작게 남긴다(§54). */}
      <p className="pl-note pl-r-photos"><A href="/places/photo-credits/">사진 출처 모아 보기</A></p>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(structuredData(sido, places)) }} />
    </AppShell>
  );
}
