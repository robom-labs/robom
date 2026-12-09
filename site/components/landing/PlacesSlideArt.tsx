"use client";
// 소개판 5장 "러닝 코스": 진짜 장소 숫자 지도. 숨긴 장에서 지도를 그리면 크기가 0이라, 그 장을 처음 열 때 그린다.
import { PlacesMini } from "./PlacesMini";
import { useSlideSeen } from "./FeatureSlider";

export function PlacesSlideArt({ counts }: { counts: { sido: string; slug: string; count: number }[] }) {
  const seen = useSlideSeen();
  return seen ? <PlacesMini counts={counts} /> : <div className="ld-map-wait" aria-hidden="true" />;
}
