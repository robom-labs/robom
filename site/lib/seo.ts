// 쪽마다 고유한 제목·설명·대표 주소(canonical)·공유 정보(OG)를 만든다.
import type { Metadata } from "next";
import { OG_IMAGE, SITE_NAME } from "./site";

export function pageMeta({ title, description, path, index = true, absoluteTitle = false }: { title: string; description: string; path: string; index?: boolean; absoluteTitle?: boolean }): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle, description, url: path, siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [OG_IMAGE.url] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
