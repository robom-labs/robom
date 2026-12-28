// 쪽마다 고유한 제목·설명·대표 주소(canonical)·공유 정보(OG)를 만든다.
import type { Metadata } from "next";
import { tidyDescription, tidyTitle } from "./seo-text";
import { OG_IMAGE, SITE_NAME } from "./site";

/** 대회 새 소식 RSS(scripts/race-feed.mjs 가 프리렌더 때 굽는다). 대회 쪽 머리에 알림 링크로 단다. */
export const RACE_FEED_PATH = "/races/feed.xml";

/** image: 그 쪽만의 대표 그림(코스 사진 등). 없으면 로봄 그림. */
export function pageMeta({ title: rawTitle, description: rawDescription, path, index = true, absoluteTitle = false, feed = false, image = OG_IMAGE }: { title: string; description: string; path: string; index?: boolean; absoluteTitle?: boolean; feed?: boolean; image?: { url: string; width: number; height: number; alt: string } }): Metadata {
  const title = tidyTitle(rawTitle);
  const description = tidyDescription(rawDescription);
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path, ...(feed ? { types: { "application/rss+xml": [{ url: RACE_FEED_PATH, title: "로봄, 전국 마라톤 대회 일정 새 소식" }] } } : {}) },
    openGraph: { title: fullTitle, description, url: path, siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

/** 빵부스러기 구조화 데이터(BreadcrumbList). 첫 칸은 늘 로봄 첫 화면. items 의 path 는 / 로 끝나는 사이트 주소. */
export function breadcrumbList(items: readonly { name: string; path: string }[]) {
  const origin = "https://robom.kr";
  const all = [{ name: SITE_NAME, path: "/" }, ...items];
  return {
    "@type": "BreadcrumbList",
    "@id": `${origin}${all.at(-1)!.path}#breadcrumb`,
    itemListElement: all.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: `${origin}${item.path}` })),
  };
}

/** <script type="application/ld+json"> 에 넣을 글. 자료(대회 이름 등)에 `</script>`·`<!--` 가 섞여 와도 스크립트 밖으로 못 나가게
 *  < > & 와 줄 나눔 문자(U+2028·2029)를 유니코드 이스케이프(예: \u003c)로 바꾼다(JSON 뜻은 그대로). 어떤 객체든 받는다(S3). */
export function jsonLdSafe(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** 쪽 하나의 @graph 묶음 글(jsonLdSafe 로 막음). */
export function jsonLdText(graph: readonly object[]) {
  return jsonLdSafe({ "@context": "https://schema.org", "@graph": graph });
}
