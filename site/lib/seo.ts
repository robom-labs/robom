// 쪽마다 고유한 제목·설명·대표 주소(canonical)·공유 정보(OG)를 만든다.
import type { Metadata } from "next";
import { OG_IMAGE, SITE_NAME } from "./site";

/** 대회 새 소식 RSS(scripts/race-feed.mjs 가 프리렌더 때 굽는다). 대회 쪽 머리에 알림 링크로 단다. */
export const RACE_FEED_PATH = "/races/feed.xml";

export function pageMeta({ title, description, path, index = true, absoluteTitle = false, feed = false }: { title: string; description: string; path: string; index?: boolean; absoluteTitle?: boolean; feed?: boolean }): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path, ...(feed ? { types: { "application/rss+xml": [{ url: RACE_FEED_PATH, title: "로봄 · 전국 마라톤 대회 일정 새 소식" }] } } : {}) },
    openGraph: { title: fullTitle, description, url: path, siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [OG_IMAGE.url] },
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

/** <script type="application/ld+json"> 에 넣을 글(</script> 가 끼지 않게 < 를 바꾼다). */
export function jsonLdText(graph: readonly object[]) {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}
