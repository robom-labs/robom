"use client";
// 시·도 쪽의 지도. 고른 핀은 주소의 #장소 로 기억한다: 핀을 누르면 그 장소 카드로 가고, #장소 주소로 들어오면 그 핀이 켜진다.
import { useSyncExternalStore } from "react";
import { WebMap, type MapPin } from "@/components/WebMap";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function readHash() {
  try { return decodeURIComponent(window.location.hash.slice(1)); } catch { return ""; }
}

const PADDING = { top: 8, bottom: 34 };

export function RegionMap({ pins, sido, label }: { pins: readonly MapPin[]; sido: string; label: string }) {
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const selectedId = pins.some((pin) => pin.id === hash) ? hash : null;
  return (
    <WebMap
      pins={pins}
      selectedId={selectedId}
      onSelect={(id) => window.location.replace(`#${encodeURIComponent(id)}`)}
      sido={sido}
      fit="pins"
      names
      cluster
      padding={PADDING}
      label={label}
    />
  );
}
