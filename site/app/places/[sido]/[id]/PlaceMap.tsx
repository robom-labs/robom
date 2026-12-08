"use client";
// 러닝 코스 상세의 네이버 지도: 그 장소 핀 하나와 코스 선(있으면). 지도가 안 열리면 WebMap 이 그린 지도로 바꾼다.
import { WebMap, type MapLine, type MapPin } from "@/components/WebMap";

const PADDING = { top: 8, bottom: 34 };

export function PlaceMap({ pin, line, sido, label }: { pin: MapPin; line: MapLine | null; sido: string; label: string }) {
  return <WebMap pins={[pin]} selectedId={pin.id} sido={sido} fit="pins" names lines={line ? [line] : []} padding={PADDING} label={label} />;
}
