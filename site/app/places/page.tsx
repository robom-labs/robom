// 장소: 전국 달리기 좋은 곳을 지도와 목록으로 찾는 쪽(화면을 꽉 채운다). 시·도별 쪽은 [sido]/page.tsx.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { PLACES } from "@/data/places";
import { SIDO } from "@/data/regions";
import { pageMeta } from "@/lib/seo";
import { PlacesBrowser } from "./PlacesBrowser";
import "./places.css";

export const metadata: Metadata = pageMeta({
  title: "달리기 좋은 곳",
  description: `전국 ${SIDO.length}개 시·도의 달리기 좋은 곳 ${PLACES.length}곳. 한강공원, 광안리, 수성못 같은 강변·공원·호수·해변 코스를 지도에서 찾고 내 동네에서 가까운 순서로 볼 수 있어요.`,
  path: "/places/",
});

export default function PlacesPage() {
  return (
    <AppShell active="places" bleed>
      <PlacesBrowser />
    </AppShell>
  );
}
