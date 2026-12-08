// 러닝 코스(예전 이름 "좋은 장소", 주소는 /places/ 그대로): 전국 달리기 장소를 지도와 목록으로 찾는 쪽(화면을 꽉 채운다). 시·도별 쪽은 [sido]/page.tsx.
import type { Metadata } from "next";
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PLACES } from "@/data/places";
import { SIDO } from "@/data/regions";
import { pageMeta } from "@/lib/seo";
import { PlacesBrowser } from "./PlacesBrowser";
import "./places.css";

// 검색 제목: 사람들이 찾는 말 "러닝 코스" + 곳 수(SEO_PLAN 4-1).
export const metadata: Metadata = pageMeta({
  title: `전국 러닝 코스 ${PLACES.length}곳 · 지도로 찾는 동네 달리기 장소`,
  description: `전국 ${SIDO.length}개 시·도 러닝 코스 ${PLACES.length}곳. 한강공원 · 광안리 · 수성못 · 갑천 · 태화강 등 트랙 · 강변 · 하천 · 바다 · 공원 · 호수 · 언덕 · 숲길 · 둘레길 · 성곽길 · 실내 코스를 네이버 지도의 코스 선과 함께, 내 위치에서 가까운 순으로.`,
  path: "/places/",
});

export default function PlacesPage() {
  return (
    <AppShell active="places" bleed>
      <PlacesBrowser />
      <BreadcrumbLd items={[{ name: "러닝 코스", path: "/places/" }]} />
    </AppShell>
  );
}
