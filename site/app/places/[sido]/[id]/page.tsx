// 러닝 코스 한 곳(/places/busan/gwangalli-beach/). 258곳 모두 같은 모양: 지도(네이버) · 코스 · 사진 · 지금 러닝 점수 · 안내 7줄 · 가까운 대회 · 같은 지역 코스.
// 시·도 쪽의 카드(#장소)는 그대로 두고, 카드 이름이 이 쪽으로 온다(SEO_PLAN 5-8). 자료에 없는 것은 지어내지 않는다. 쪽 아래 자료 기준일·후기 준비 중 글은 두지 않는다(§54, 설정 맨 아래 "자료 안내").
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconArrowRight, IconExternal, IconRoute } from "@/components/icons";
import { KOREA_MAP_CREDIT } from "@/components/KoreaMap";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { A, Card, PageHeader, SectionTitle } from "@/components/ui";
import { amenitiesOf } from "@/data/place-info";
import { PLACES, placeArea, placesOf, type Place } from "@/data/places";
import { placeCourse } from "@/data/places-courses";
import { RACES_TODAY } from "@/data/races";
import { SIDO, distanceKm, sidoBySlug } from "@/data/regions";
import { formatDay, formatFullDay } from "@/lib/dates";
import { kmLabel, placePath, racesNearPlace } from "@/lib/race-collections";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import { CourseText, KIND_COLOR, KIND_GLYPH, KindLabel, kindIconOf, kindName } from "../../kinds";
import { placeLengthText, placeSummary, sourceLinkText } from "@/data/place-summary";
import { naverRouteUrl } from "../../naver-route";
import { CourseBox, PlaceInfoList, PlaceScore } from "../../PlacePanel";
import { PlaceGallery } from "../../PlacePhotos";
import { PlaceMap } from "./PlaceMap";
import "../../places.css";
import "@/components/seo/collections.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return PLACES.map((place) => ({ sido: SIDO.find((sido) => sido.name === place.sido)!.slug, id: place.id }));
}

type Params = { params: Promise<{ sido: string; id: string }> };

function find(slug: string, id: string) {
  const sido = sidoBySlug(slug);
  const place = PLACES.find((item) => item.id === id);
  return sido && place && place.sido === sido.name ? { sido, place } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { sido: slug, id } = await params;
  const found = find(slug, id);
  if (!found) return {};
  const { place } = found;
  const course = placeCourse(place.id);
  const length = course ? `코스 ${course.km < 10 ? course.km.toFixed(1) : Math.round(course.km)}km${course.loop ? " 한 바퀴" : ""}` : place.course ? `코스 ${place.course}` : null;
  return pageMeta({
    title: `${place.name} 러닝 코스 · ${placeArea(place)} ${place.kind}`,
    description: `${placeArea(place)} ${place.name}(${place.kind})${length ? ` · ${length}` : ""}. 개방 시간·요금·주차·화장실 안내와 네이버 지도 코스 선·길찾기, 가까운 마라톤 대회까지.`,
    path: placePath(place),
  });
}

/** 같은 시·도에서 가까운 코스 4곳. */
function nearbyPlaces(place: Place) {
  return placesOf(place.sido).filter((item) => item.id !== place.id)
    .map((item) => ({ item, km: distanceKm(place, item) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);
}

export default async function PlaceDetailPage({ params }: Params) {
  const { sido: slug, id } = await params;
  const found = find(slug, id);
  if (!found) notFound();
  const { sido, place } = found;
  const course = placeCourse(place.id);
  const pin = { id: place.id, lat: place.lat, lng: place.lng, label: place.name, caption: place.name, color: KIND_COLOR[kindIconOf(place.kind)], glyph: KIND_GLYPH[kindIconOf(place.kind)], rank: 1, amenities: amenitiesOf(place) };
  const races = racesNearPlace(place, RACES_TODAY);
  const near = nearbyPlaces(place);
  const path = placePath(place);

  return (
    <AppShell active="places">
      <PageHeader
        breadcrumb={[{ label: "러닝 코스", href: "/places/" }, { label: sido.name, href: `/places/${sido.slug}/` }, { label: place.name }]}
        title={place.name}
        meta={<span className="cx-place-meta"><KindLabel kind={place.kind} /><span>{placeArea(place)}</span><span>{placeLengthText(place)}</span>{place.course && <CourseText text={place.course} />}</span>}
        action={<A className="ui-btn ui-btn--primary" href={naverRouteUrl(place)}><IconRoute size={17} />네이버 지도 길찾기<IconExternal size={15} /></A>}
      />

      <div className="cx-place">
        <div className="cx-place-main">
          <Card flush className="pl-r-map cx-place-map">
            <PlaceMap pin={pin} line={course ? { id: place.id, path: course.path, credit: course.credit } : null} sido={sido.name} label={`${place.name} 지도${course ? " · 코스 선" : ""}`} />
          </Card>
          <p className="pl-note pl-r-credit">{KOREA_MAP_CREDIT}</p>
          <p className="cx-place-say">{placeSummary(place)}</p>
          <CourseBox place={place} />
          <PlaceGallery place={place} />
        </div>
        <div className="cx-place-side">
          <PlaceScore place={place} />
          <PlaceInfoList place={place} />
        </div>
      </div>

      <section className="cx-sec" aria-labelledby="cx-races-t">
        <SectionTitle id="cx-races-t">가까운 대회</SectionTitle>
        {races.length ? (
          <>
            <p className="cx-lead">이곳에서 50km 안에서 열리는 다가오는 대회예요({formatDay(RACES_TODAY)} 기준). 거리는 출발 장소, 모르면 시·군·구 가운데까지 곧은 거리예요.</p>
            <ul className="cx-list">
              {races.map(({ race, km, basis }) => (
                <li key={race.id}>
                  <A href={`/races/${race.id}/`}>{race.name}</A>
                  <span>{formatFullDay(race.date!)} · {race.sido}{race.city ? ` ${race.city}` : ""} · {basis === "venue" ? "출발 장소까지" : `${race.city} 가운데까지`} {kmLabel(km)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="cx-empty">50km 안에서 날짜가 나온 다가오는 대회는 아직 없어요.</p>}
        <p className="cx-more"><A href={`/races/region/${sido.slug}/`}>{sido.name} 대회 모아 보기<IconArrowRight size={15} /></A></p>
      </section>

      {near.length > 0 && (
        <section className="cx-sec" aria-labelledby="cx-near-t">
          <SectionTitle id="cx-near-t">가까운 러닝 코스</SectionTitle>
          <ul className="cx-list">
            {near.map(({ item, km }) => (
              <li key={item.id}>
                <A href={placePath(item)}>{item.name}</A>
                <span>{kindName(item.kind)} · {placeArea(item)} · 여기서 {kmLabel(km)}</span>
              </li>
            ))}
          </ul>
          <p className="cx-more"><A href={`/places/${sido.slug}/`}>{sido.name} 러닝 코스 {placesOf(sido.name).length}곳 모두<IconArrowRight size={15} /></A></p>
        </section>
      )}

      {place.sourceUrl && <p className="cx-note"><A href={place.sourceUrl}>{sourceLinkText(place.sourceUrl)}<IconExternal size={13} /></A></p>}

      <JsonLd graph={[
        {
          "@type": "Place", "@id": `${SITE_ORIGIN}${path}#place`, name: place.name, url: `${SITE_ORIGIN}${path}`,
          address: { "@type": "PostalAddress", addressCountry: "KR", addressRegion: sido.fullName, addressLocality: place.city },
          geo: { "@type": "GeoCoordinates", latitude: place.lat, longitude: place.lng },
          hasMap: naverRouteUrl(place),
        },
        breadcrumbList([{ name: "러닝 코스", path: "/places/" }, { name: sido.name, path: `/places/${sido.slug}/` }, { name: place.name, path }]),
      ]} />
    </AppShell>
  );
}
