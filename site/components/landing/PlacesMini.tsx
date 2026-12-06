"use client";
// 첫 화면 05 "달리기 장소 지도": 진짜 장소 자료를 시·도별 숫자 핀으로 보여 주는 작은 전국 지도.
import { KoreaMap, sidoLabelPoint, type MapPin } from "../KoreaMap";

export function PlacesMini({ counts }: { counts: { sido: string; slug: string; count: number }[] }) {
  const pins: MapPin[] = counts.flatMap((item) => {
    const point = sidoLabelPoint(item.sido);
    return point ? [{ id: item.slug, lat: point.lat, lng: point.lng, label: `${item.sido} ${item.count}곳`, count: item.count }] : [];
  });
  return <KoreaMap pins={pins} fit="korea" label={`전국 달리기 장소 지도. ${counts.map((item) => `${item.sido} ${item.count}곳`).join(", ")}`} onSelect={(slug) => window.location.assign(`/places/${slug}/`)} />;
}
