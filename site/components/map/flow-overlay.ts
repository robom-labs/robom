// 네이버 지도 위 코스 선 + 달리는 방향 덧그림(v2 ⑯-5). naver.maps.OverlayView 하나에 SVG 를 얹고,
// 확대 · 축소 · 크기 바뀜(draw)마다 위도·경도 → px 로 다시 그린다 → 화살표 간격이 화면에서 늘 같다(60~80px).
// 그리는 글은 그린 지도와 같은 flowSvg(components/map/course-flow-svg). 네이버 스크립트가 OverlayView 를 주지 않으면 null(선은 폴리라인 그대로).
import { flowSvg, type FlowSvgOptions } from "./course-flow-svg";
import type { FlowShape } from "@/lib/course-flow";

type LatLngLike = { lat(): number; lng(): number };
type PointLike = { x: number; y: number };
type OverlayBase = {
  setMap(map: unknown): void;
  getPanes(): { overlayLayer: HTMLElement } | null;
  getProjection(): { fromCoordToOffset(coord: LatLngLike): PointLike } | null;
};
type MapsLike = { LatLng: new (lat: number, lng: number) => LatLngLike; OverlayView?: new () => OverlayBase };

export type FlowItem = { shape: FlowShape; options?: FlowSvgOptions };
export type FlowOverlay = { setMap(map: unknown): void };

export function addFlowOverlay(maps: unknown, map: unknown, items: readonly FlowItem[]): FlowOverlay | null {
  const m = maps as MapsLike;
  const Base = m.OverlayView;
  if (!Base || !items.length) return null;
  const box = document.createElement("div");
  box.className = "cflow-overlay";
  box.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none";
  class Flow extends Base {
    onAdd() { this.getPanes()?.overlayLayer.append(box); }
    onRemove() { box.remove(); }
    draw() {
      const projection = this.getProjection();
      if (!projection) return;
      const px = ([lat, lng]: readonly [number, number]) => { const p = projection.fromCoordToOffset(new m.LatLng(lat, lng)); return [p.x, p.y] as const; };
      box.innerHTML = `<svg width="1" height="1" style="position:absolute;left:0;top:0;overflow:visible" aria-hidden="true">${items.map((item) => flowSvg(item.shape, px, item.options)).join("")}</svg>`;
    }
  }
  try {
    const overlay = new Flow();
    overlay.setMap(map);
    return overlay;
  } catch {
    return null;
  }
}
