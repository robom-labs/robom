"use client";
// 확인 카드의 작은 동 모양(⑲ 19-F1). 지도를 부르지 않는다(요청에 좌표가 실리므로).
// 이미 받아 둔 동 경계(lib/dong-data peekDongShapes)만 읽는다 — 이 부품 때문에 새로 받는 것 0. 없으면 아무것도 그리지 않음.
// 점 = 지금 위치(없으면 동 가운데). 좌표는 아래 SVG 계산에만 쓰고 저장 · 전송하지 않는다.
import { useSyncExternalStore } from "react";
import { peekDongShapes, subscribeDongData } from "@/lib/dong-data";
import { outlineFor } from "@/lib/dong-shape";

export function DongShape({ regionKey, dongId, at, size = 80 }: { regionKey: string; dongId: string | null; at: { lat: number; lng: number } | null; size?: number }) {
  const shapes = useSyncExternalStore(subscribeDongData, () => peekDongShapes(regionKey), () => null);
  const shape = outlineFor(shapes, dongId, at, size);
  if (!shape) return null;
  return (
    <svg className="rg-shape" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
      <path className="rg-shape-area" d={shape.d} fillRule="evenodd" strokeWidth={2} strokeLinejoin="round" />
      <circle className="rg-shape-dot" cx={shape.dot[0]} cy={shape.dot[1]} r={5} strokeWidth={2.5} />
    </svg>
  );
}
