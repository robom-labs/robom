"use client";
// 첫 화면 05 "달리기 장소 지도": 진짜 장소 자료를 시·도별 숫자 핀으로 보여 주는 작은 전국 지도.
// 네이버 지도(열쇠가 있을 때, 없으면 그린 지도) — 긴 쪽 안의 지도라 휠은 쪽 스크롤(⌘/Ctrl+휠·누른 뒤 확대, §15-19).
// 숫자 핀은 서로 겹치지 않게 벌리고, 왼쪽 위 장소 카드 밑으로 들어가지 않게 그만큼 비워 둔다.
import { useMemo } from "react";
import { sidoBubblePoint } from "../KoreaMap";
import { WebMap, type MapPin } from "../WebMap";

/** 왼쪽 위 장소 카드(.ld-place)가 덮는 자리(px). */
const PADDING = { top: 104 };

export function PlacesMini({ counts }: { counts: { sido: string; slug: string; count: number }[] }) {
  const pins = useMemo<MapPin[]>(() => counts.flatMap((item) => {
    const point = sidoBubblePoint(item.sido);
    return point ? [{ id: item.slug, lat: point.lat, lng: point.lng, label: `${item.sido} ${item.count}곳`, count: item.count, caption: item.sido }] : [];
  }), [counts]);
  return (
    <WebMap
      pins={pins}
      fit="korea"
      names={false}
      padding={PADDING}
      label={`전국 달리기 장소 지도. ${counts.map((item) => `${item.sido} ${item.count}곳`).join(", ")}`}
      onSelect={(slug) => window.location.assign(`/places/${slug}/`)}
    />
  );
}
