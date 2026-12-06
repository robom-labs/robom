"use client";
// 대회가 열리는 시·군·구 자리를 지도에 보여 준다(정확한 출발 지점이 아니라 지역 위치다).
import type { MapPin } from "@/components/KoreaMap";
import { WebMap } from "@/components/WebMap";

export function RaceMap({ pin, sido }: { pin: MapPin; sido: string }) {
  return <WebMap pins={[pin]} selectedId={pin.id} sido={sido} fit="korea" label={`${pin.label} 위치 지도`} />;
}
