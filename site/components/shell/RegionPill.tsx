"use client";
// 윗줄의 동네·날씨·러닝 점수 알약. 누르면 동네 고르기가 열린다. 날씨는 고른 동네의 진짜 예보다.
import { useRegion } from "@/lib/region-store";
import { useWeather } from "@/lib/use-weather";
import { IconPin } from "../icons";
import { openOverlay } from "./overlay-bus";

export function RegionPill() {
  const region = useRegion();
  const weather = useWeather(region);
  const now = weather.status === "ready" ? weather.view.now : null;
  const spoken = now
    ? `${region.label}, 기온 ${Math.round(now.temp)}도 체감 ${Math.round(now.feel)}도, 러닝 점수 ${now.score}점 ${now.level.word}. 동네 바꾸기`
    : `${region.label}. 동네 바꾸기`;
  return (
    <button type="button" className="sh-wx" data-ready={Boolean(now)} onClick={() => openOverlay("region")} aria-label={spoken} title="동네 바꾸기">
      <IconPin size={17} />
      <span className="wx-place">{region.label}</span>
      <i className="d1" />
      {now ? (
        <>
          <em>{Math.round(now.temp)}° 체감 {Math.round(now.feel)}°</em>
          <i className="d2" />
          <span className="sc" data-lv={now.level.key}><b>{now.score}</b>점</span>
        </>
      ) : (
        <em>{weather.status === "error" ? "날씨를 못 불러왔어요" : "날씨 보는 중"}</em>
      )}
    </button>
  );
}
