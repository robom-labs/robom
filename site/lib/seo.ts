// 쪽마다 고유한 제목·설명·대표 주소(canonical)·공유 정보(OG)를 만든다.
import type { Metadata } from "next";
import { SITE_NAME } from "./site";

export function pageMeta({ title, description, path, index = true, absoluteTitle = false }: { title: string; description: string; path: string; index?: boolean; absoluteTitle?: boolean }): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle, description, url: path, siteName: SITE_NAME, locale: "ko_KR", type: "website", images: [{ url: "/og.png", width: 1200, height: 630, alt: "로봄 · 러닝 코치" }] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: ["/og.png"] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
