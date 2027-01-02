// 코스 모음(길이, 종류)의 공통 목록: 시도마다 한 묶음(PLAN_355).
import { A, SectionTitle } from "@/components/ui";
import { placeArea, type Place } from "@/data/places";
import { placeCourse } from "@/data/places-courses";
import { SITE_ORIGIN } from "@/lib/site";
import { SIDO } from "@/data/regions";

/** 아는 길이만(끝이 열린 길은 선이 중간에서 잘려 있어 모른다). */
export const kmOf = (place: Place) => { const course = placeCourse(place.id); return course && !course.open ? course.km : null; };
export const kmWord = (km: number) => `${km < 10 ? km.toFixed(1) : Math.round(km)}km`;
export const placeHref = (place: Place) => `/places/${SIDO.find((sido) => sido.name === place.sido)!.slug}/${place.id}/`;

export function PlaceGroup({ list }: { list: readonly Place[] }) {
  const areas = [...new Set(list.map((place) => place.sido))].map((sido) => ({ sido, of: list.filter((place) => place.sido === sido) }));
  return areas.map(({ sido, of }) => (
    <section key={sido} className="cx-sec" aria-labelledby={`a-${sido}`}>
      <SectionTitle id={`a-${sido}`}>{sido} <span className="cx-n">{of.length}곳</span></SectionTitle>
      <ul className="cx-list">{of.map((place) => { const km = kmOf(place); return <li key={place.id}><A href={placeHref(place)}>{place.name}</A><span>{km ? `${kmWord(km)}, ` : ""}{placeArea(place)}</span></li>; })}</ul>
    </section>
  ));
}
export const placeListLd = (name: string, path: string, list: readonly Place[]) => ({ "@type": "ItemList", "@id": `${SITE_ORIGIN}${path}#list`, name, numberOfItems: list.length, itemListElement: list.map((place, i) => ({ "@type": "ListItem", position: i + 1, name: place.name, url: `${SITE_ORIGIN}${placeHref(place)}` })) });
