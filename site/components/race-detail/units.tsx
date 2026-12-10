"use client";
// 대회 상세의 거리 글을 표시 설정(km·마일, lib/prefs/display)대로. 서버에서 그린 HTML 은 기본값(km)이고, 브라우저에서 설정대로 바뀐다.
import { useUnits } from "@/lib/prefs/display";

/** 곧은 거리 "약 12km" · 1 아래는 "1km 안"(마일 설정이면 mi). */
export function NearKm({ km }: { km: number }) {
  const u = useUnits();
  if (km < 1) return <>{u.prefs.unit === "mile" ? "0.6mi 안" : "1km 안"}</>;
  return <>약 {u.kmText(km)}</>;
}

/** 종목 거리(42.195 · 21.1 · 10): km 는 공식 표기 그대로, 마일 설정이면 mi 로 바꿔 소수 한 자리. */
export function RaceKm({ km }: { km: number }) {
  const u = useUnits();
  if (u.prefs.unit === "mile") return <span className="num">{(km / 1.609344).toFixed(1)}mi</span>;
  return <span className="num">{km === 42.195 ? "42.195" : km === 21.0975 ? "21.1" : km}km</span>;
}
