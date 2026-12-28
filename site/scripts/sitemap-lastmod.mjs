// 사이트맵의 lastmod(그 쪽을 마지막으로 진짜 고친 날)를 자료에서 정한다(SEO_PLAN 4-6 · 5-1).
// - 매 배포마다 날짜를 바꾸지 않는다: 구글은 날짜가 정확할 때만 믿는다. 같은 자료면 같은 날짜가 나온다(빌드 날과 무관).
// - 대회 상세 = 그 대회 checked(공식 페이지 확인한 날), 대회 목록·모음 = 대회 자료 기준일,
//   장소 = 장소·안내·코스·사진 자료 중 가장 늦은 날, 약관·방침 = 시행일. 근거가 없는 쪽(프리미엄·고객센터 등)은 lastmod 를 적지 않는다.
// - ㉒(REVISION §65-3): 사이트맵에 넣을 주소는 site-routes.mjs 의 sitemapRoutes 하나 — open 단계에는 /premium/ 이 빠진다(sitemapSkipRoutes).
import { readFile } from "node:fs/promises";

const siteRoot = new URL("..", import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, siteRoot), "utf8"));
const day = (value) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null);
const latest = (...values) => values.map(day).filter(Boolean).sort().at(-1) ?? null;

/** 사이트맵 날짜를 정하는 자료 묶음. 시험은 이 모양을 바꿔 넣어 본다. */
export async function loadSitemapData() {
  const [races, places, info, courses, photos, regions, legal] = await Promise.all([
    readJson("data/races.json"), readJson("data/places.json"), readJson("data/place-info.json"), readJson("data/places-courses.json"),
    readJson("data/place-photos.json"), readFile(new URL("data/regions.ts", siteRoot), "utf8"), readFile(new URL("data/legal.ts", siteRoot), "utf8"),
  ]);
  const sidoSlug = Object.fromEntries([...regions.matchAll(/\{ name: "([^"]+)", slug: "([a-z-]+)"/g)].map((match) => [match[1], match[2]]));
  const effective = legal.match(/LEGAL_EFFECTIVE = "(\d{4})년 (\d{1,2})월 (\d{1,2})일"/);
  return {
    races, places, info, courses, photos, sidoSlug,
    legalEffective: effective ? `${effective[1]}-${effective[2].padStart(2, "0")}-${effective[3].padStart(2, "0")}` : null,
  };
}

/** 장소 하나의 마지막 고친 날: 장소 확인일·안내 칸 확인일·코스 선·사진 자료 중 가장 늦은 날. */
export function placeLastmod(place, data) {
  const course = data.courses.courses?.[place.id];
  const photos = data.photos.photos?.[place.id];
  return latest(place.checkedAt ?? data.places.asOf, data.info.places?.[place.id]?.checked, course ? data.courses.asOf : null, photos ? data.photos.checkedAt : null);
}

/** 모든 쪽의 제목과 설명을 새로 쓴 날(PLAN_354). 이런 일을 할 때만 바꾼다: 바뀐 주소가 배포 뒤 네이버와 Bing 에 저절로 알려진다. 같은 날 다시 알려야 하면 시각까지 적는다(W3C 날짜 꼴). */
export const TEXT_REVISED = "2026-12-28T17:30:00+09:00";

/** 주소 → lastmod(YYYY-MM-DD, 글을 새로 쓴 날은 시각까지) 또는 null(적지 않음). 자료의 날과 글을 새로 쓴 날 가운데 늦은 날. */
export function lastmodOf(path, data) {
  if (path === "/privacy/" || path === "/terms/") return data.legalEffective;
  return [dataLastmodOf(path, data), path === "/premium/" ? null : TEXT_REVISED].filter(Boolean).sort().at(-1) ?? null; // 시각이 붙은 날이 같은 날보다 뒤
}

function dataLastmodOf(path, data) {
  const raceMatch = path.match(/^\/races\/([a-z0-9-]+)\/$/);
  const race = raceMatch && data.races.races.find((item) => item.id === raceMatch[1]);
  if (race) return day(race.checked) ?? day(data.races.asOf);
  if (path === "/" || path.startsWith("/races/")) return day(data.races.asOf);
  const placeMatch = path.match(/^\/places\/([a-z-]+)\/(?:([a-z0-9-]+)\/)?$/);
  if (path === "/places/" || placeMatch) {
    const sido = placeMatch && Object.entries(data.sidoSlug).find(([, slug]) => slug === placeMatch[1])?.[0];
    const pool = data.places.places.filter((place) => (!placeMatch || place.sido === sido) && (!placeMatch?.[2] || place.id === placeMatch[2]));
    return latest(...pool.map((place) => placeLastmod(place, data)));
  }
  return null;
}

/** 사이트맵 XML(순서 = 주소 목록 순서). */
export function sitemapXml(routes, data) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.map((path) => {
      const lastmod = lastmodOf(path, data);
      return `  <url><loc>https://robom.kr${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
    }),
    "</urlset>",
    "",
  ].join("\n");
}
