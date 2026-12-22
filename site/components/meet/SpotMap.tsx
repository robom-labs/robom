"use client";
// 정모 장소 지도 한 장: 네이버 지도 JS v3 위에 진짜 좌표 마커 하나. 열쇠가 없거나(봇·오프라인 포함) 못 불러오면 그린 작은 지도(MiniMap)로 남는다.
// 지도 상자가 화면에 들어왔을 때만 스크립트를 부른다(사용량 아끼기). 네이버 로고·저작권 표시는 끄지 않는다.
import { useEffect, useRef, useState } from "react";
import type { Place } from "@/data/places";
import { NAVER_KEY_ID, loadNaver, onNaverRefused, type NaverMaps } from "../WebMap";
import { attachNaverUX } from "../map/ux";
import { MiniMap } from "./parts";

type NaverMapLike = { setCenter(center: unknown): void; destroy(): void };
type MarkerLike = { setMap(map: unknown): void };

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** 모임 찾기(시안 2판 MeetD): 번호 핀 여럿. 있으면 장소 마커 대신 이것을 그려요. */
export type MapPin = { lat: number; lng: number; n: number; on?: boolean; name: string };
export function SpotMap({ place, spot, height = 150, pins, zoom = 15 }: { place: Place; spot: string; height?: number; pins?: MapPin[]; zoom?: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<NaverMapLike | null>(null);
  const markerRef = useRef<MarkerLike | null>(null);
  const pinRefs = useRef<MarkerLike[]>([]);
  const [maps, setMaps] = useState<NaverMaps | null>(null);
  const [broken, setBroken] = useState(false);

  // 1) 열쇠가 있을 때만, 화면에 들어오면 네이버 지도 스크립트를 부른다.
  useEffect(() => {
    const node = rootRef.current;
    if (!NAVER_KEY_ID || !node || typeof IntersectionObserver === "undefined") return;
    let alive = true;
    const stop = onNaverRefused(() => setBroken(true));
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadNaver().then((loaded) => { if (alive) setMaps(loaded); }).catch(() => { /* 그린 지도로 남는다 */ });
    }, { rootMargin: "120px" });
    observer.observe(node);
    return () => { alive = false; stop(); observer.disconnect(); };
  }, []);

  // 2) 지도 만들기(한 번).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!maps || !canvas || broken) return;
    let ux: ReturnType<typeof attachNaverUX> | null = null;
    try {
      mapRef.current = new maps.Map(canvas, { center: new maps.LatLng(place.lat, place.lng), zoom, minZoom: 8, scaleControl: false, zoomControl: false, mapDataControl: true });
      // 공통 움직임(§15-19): 작은 지도라 +/− 만, 휠은 쪽 스크롤(⌘/Ctrl+휠·누른 뒤 확대).
      if (rootRef.current) ux = attachNaverUX(maps, mapRef.current, rootRef.current, { wheel: "cooperative", controls: "zoom" });
    } catch {
      queueMicrotask(() => setBroken(true));
      return;
    }
    return () => {
      ux?.destroy();
      markerRef.current?.setMap(null);
      markerRef.current = null;
      for (const pin of pinRefs.current) pin.setMap(null);
      pinRefs.current = [];
      mapRef.current?.destroy();
      mapRef.current = null;
    };
    // 장소가 바뀌면 3) 에서 옮긴다. 지도는 다시 만들지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maps, broken]);

  // 3) 장소가 바뀌면 가운데와 마커를 옮긴다.
  useEffect(() => {
    const map = mapRef.current;
    if (!maps || !map || broken) return;
    const center = new maps.LatLng(place.lat, place.lng);
    map.setCenter(center);
    markerRef.current?.setMap(null);
    for (const pin of pinRefs.current) pin.setMap(null);
    pinRefs.current = [];
    if (pins?.length) {
      pinRefs.current = pins.map((pin) => new maps.Marker({ position: new maps.LatLng(pin.lat, pin.lng), map: map as never, title: pin.name, icon: { content: `<div class="mt-npin"${pin.on ? " data-on" : ""}><b>${pin.n}</b></div>`, anchor: new maps.Point(14, 34) }, zIndex: pin.on ? 120 : 100 }));
      return;
    }
    const content = `<div class="mt-nmark" title="${escapeHtml(`${place.name} ${spot}`)}"><i></i><span>${escapeHtml(spot)}</span></div>`;
    markerRef.current = new maps.Marker({ position: center, map: map as never, title: `${place.name} ${spot}`, icon: { content, anchor: new maps.Point(14, 34) }, zIndex: 100 });
  }, [maps, broken, place, spot, pins]);

  const useNaver = Boolean(maps) && !broken;
  return (
    <div ref={rootRef} className="mt-spot" style={{ height }} data-engine={useNaver ? "naver" : "drawn"}>
      {!useNaver && <MiniMap place={place} spot={spot} height={height} />}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="mt-spot-canvas" role="region" data-fitcheck-skip aria-label={`${place.name} ${spot} 네이버 지도`} hidden={!useNaver} />}
    </div>
  );
}
