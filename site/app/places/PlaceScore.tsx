"use client";
// 그 장소의 지금 러닝 점수(고른 코스 칸 · 코스 상세 오른쪽). 무거운 코스 자료를 부르지 않는 가벼운 부품.
// 예보 파일은 동네(REGIONS) 격자마다만 만들어 두므로(scripts/kma-forecast.mjs), 장소 좌표 대신 가장 가까운 동네의 예보를 쓴다(§54).
// 못 받으면 점수를 지어내지 않고 "다시 시도"만 둔다. 받는 동안은 같은 높이의 뼈대.
import { useMemo } from "react";
import { ErrorCard } from "@/components/states/States";
import type { Place } from "@/data/places";
import { distanceKm, REGIONS } from "@/data/regions";
import { useWeather } from "@/lib/use-weather";
import { rainShort } from "@/lib/weather/rain-text";

export function PlaceScore({ place }: { place: Pick<Place, "lat" | "lng"> }) {
  const spot = useMemo(() => {
    let best = REGIONS[0];
    let bestD = Infinity;
    for (const region of REGIONS) {
      const d = distanceKm(region, place);
      if (d < bestD) { bestD = d; best = region; }
    }
    return best;
  }, [place]);
  const weather = useWeather(spot);
  if (weather.status === "error") {
    // 예보가 아직 없으면(기상청 파일 준비 전) 빈 상자를 남기지 않고 칸을 숨긴다(2-1 B-13).
    if (weather.pending) return null;
    return <ErrorCard compact title="날씨를 못 불러왔어요" action={<button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={weather.retry}>다시 시도</button>} />;
  }
  if (weather.status !== "ready") {
    return <div className="pl-score" data-state="loading" role="status" aria-busy="true"><span className="pl-score-n" /><span className="sr-only">러닝 점수 불러오는 중</span><i /></div>;
  }
  const { now } = weather.view;
  return (
    <div className="pl-score" data-level={now.level.key}>
      <b className="pl-score-n num">{now.score}</b>
      <span className="pl-score-t">
        <span>지금 러닝 점수 <strong>{now.level.word}</strong></span>
        <small>체감 {Math.round(now.feel)}° · {now.level.say}</small>
        <small className="pl-score-rain">{rainShort(now.pop, now.rain, now.snow, now.grade)}</small>
      </span>
    </div>
  );
}
