"use client";
// 로그인 쪽 왼쪽의 "지금 러닝 점수". 고른 동네의 진짜 예보로 계산한다(예시 숫자가 아니다).
import { OverlayButton } from "@/components/shell";
import { isNation } from "@/data/regions";
import { useRegion } from "@/lib/region-store";
import { bestWindow } from "@/lib/score";
import { useWeather, weatherFailText } from "@/lib/use-weather";
import { rains } from "@/lib/weather/kma-level";
import { RAIN_POP_LINE, rainShort } from "@/lib/weather/rain-text";

export function LiveScore() {
  const region = useRegion();
  const weather = useWeather(region);
  const view = weather.status === "ready" ? weather.view : null;
  const state = isNation(region) ? "동네 고르면 지금 점수" : weather.status === "error" ? weatherFailText(weather, "날씨를 못 불러왔어요") : view ? `${view.now.level.word} · ${view.now.level.say}` : "날씨 보는 중";
  return (
    <div className="lgi-live" aria-live="polite" aria-busy={weather.status === "loading"}>
      <p className="lgi-live-head">
        <span>지금 러닝 점수 · <b>{region.label}</b></span>
        <OverlayButton overlay="region">{isNation(region) ? "동네 고르기" : "동네 바꾸기"}</OverlayButton>
      </p>
      <p className="lgi-live-say">{state}</p>
      {/* 동네를 안 골랐거나 날씨를 못 받으면 "–" 칸 셋 대신 위 한 줄만(§4-18: "-" 안 찍음). 받는 중엔 빈칸. */}
      {!isNation(region) && weather.status !== "error" && <dl>
        <div>
          <dt>러닝 점수</dt>
          <dd><span className="num">{view ? view.now.score : ""}</span>{view && <small>점</small>}</dd>
          {view && <dd className="lgi-live-pop" data-wet={view.now.pop >= RAIN_POP_LINE || rains(view.now) || undefined}>{rainShort(view.now.pop, view.now.rain, view.now.snow, view.now.grade)}</dd>}
        </div>
        <div><dt>체감</dt><dd><span className="num">{view ? `${Math.round(view.now.feel)}°` : ""}</span></dd></div>
        <div className="lgi-live-best"><dt>뛰기 좋은 시간</dt><dd><b>{view ? bestWindow(view) : ""}</b></dd></div>
      </dl>}
    </div>
  );
}
