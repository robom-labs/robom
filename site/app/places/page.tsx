// 러닝 코스(예전 이름 "좋은 장소", 주소는 /places/ 그대로): 전국 달리기 장소를 지도와 목록으로 찾는 쪽(화면을 꽉 채운다). 시·도별 쪽은 [sido]/page.tsx.
// 카드 값(길이·한 줄 설명·작은 사진·편의 점)은 여기(서버)에서 한 번 만들어 넘긴다 — 코스 선·사진 출처·안내 자료 묶음을 화면 스크립트에 싣지 않는다(대개편 6+7 1단계).
import type { Metadata } from "next";
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PLACES, placesOn } from "@/data/places";
import { SIDO } from "@/data/regions";
import { todayInKorea } from "@/lib/dates";
import { pageMeta } from "@/lib/seo";
import { placesBrowserData } from "./card-data";
import { PlacesBrowser } from "./PlacesBrowser";
import { PlacesV3 } from "./PlacesV3";
import "./places.css";
import "../races/race-v3.css";
import { RaceSeg } from "../races/RaceV3";

// 검색 제목: 사람들이 찾는 말 "러닝 코스" + 곳 수(SEO_PLAN 4-1).
export const metadata: Metadata = pageMeta({
  title: `전국 러닝 코스 ${PLACES.length}곳 · 지도로 찾는 동네 달리기 장소`,
  description: `전국 ${SIDO.length}개 시·도 러닝 코스 ${PLACES.length}곳. 한강공원 · 광안리 · 수성못 · 갑천 · 태화강 등 트랙 · 강변 · 하천 · 바다 · 공원 · 호수 · 언덕 · 숲길 · 둘레길 · 성곽길 · 실내 코스를 네이버 지도의 코스 선과 함께, 내 위치에서 가까운 순으로.`,
  path: "/places/",
});

export default function PlacesPage() {
  // 철 따라 실내인 곳은 굽는 날 기준(매일 다시 굽기, 시·도 쪽과 같음).
  const data = placesBrowserData(placesOn(todayInKorea()));
  return (
    <AppShell active="places" bleed>
      <div className="r3-seg-wrap"><RaceSeg on="places" /></div>
      <PlacesV3 cards={data.cards}>
        <PlacesBrowser cards={data.cards} lengths={data.lengths} courseCredit={data.courseCredit} />
      </PlacesV3>
      <BreadcrumbLd items={[{ name: "러닝 코스", path: "/places/" }]} />
    </AppShell>
  );
}
