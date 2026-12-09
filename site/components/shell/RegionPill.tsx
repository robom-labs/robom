"use client";
// 윗줄의 동네·날씨·러닝 점수 알약(보드 PcTop). 누르면 동네 고르기가 열린다. 날씨는 고른 동네의 진짜 예보이고,
// 오늘 안에 비가 오면 파란 비 칩("비 오후 3시부터")을 함께 보여 준다.
import { isNation } from "@/data/regions";
import { useLocation, useRegion } from "@/lib/region-store";
import { rainAhead } from "@/lib/score";
import { useWeather, weatherFailText } from "@/lib/use-weather";
import { UtilIcon } from "../nav-icons";
import { openOverlay } from "./overlay-bus";

export function RegionPill() {
  const region = useRegion();
  const here = useLocation().status === "on";
  const weather = useWeather(region);
  const view = weather.status === "ready" ? weather.view : null;
  const now = view?.now ?? null;
  const rain = view ? rainAhead(view) : null;
  const spoken = now
    ? `${here ? "현재 위치 " : ""}${region.label}, 기온 ${Math.round(now.temp)}도 체감 ${Math.round(now.feel)}도${rain ? `, ${rain.spoken}` : ""}, 러닝 점수 ${now.score}점 ${now.level.word}. 동네 바꾸기`
    : isNation(region) ? "전국. 내 동네 고르기" : `${region.label}. 동네 바꾸기`;
  return (
    <button type="button" className="sh-wx" data-ready={Boolean(now)} data-rain={Boolean(rain)} onClick={() => openOverlay("region")} aria-label={spoken} title="동네 바꾸기">
      <span className="wx-loc"><UtilIcon name="pin" size={16} />{here && <small className="wx-here">현재 위치 ·</small>}<span className="wx-place">{region.city !== region.label ? <><span className="wx-sido">{region.label.slice(0, region.label.length - region.city.length)}</span>{region.city}</> : region.label}</span></span>
      <i className="d1" />
      {now ? (
        <>
          <span className="wx-tp" data-wet={Boolean(rain)}><UtilIcon name={rain ? "rain" : "sun"} size={17} />{Math.round(now.temp)}°<em>체감 {Math.round(now.feel)}°{rain ? "" : ` · 비 ${Math.round(now.pop)}%`}</em></span>
          {rain && <><i className="d3" /><span className="wx-rain"><UtilIcon name="rain" size={15} /><span className="wx-rain-l">{rain.withPop}</span><span className="wx-rain-s">{rain.tiny}</span></span></>}
          <span className="sc" data-lv={now.level.key}><small>러닝 점수</small><b>{now.score}</b>점</span>
        </>
      ) : isNation(region) ? (
        // 처음 온 사람: "전국" + 동네 고르기(§1-3, 서울을 기본값으로 쓰지 않음).
        <em>동네 고르기</em>
      ) : weather.status === "error" && !weather.pending ? null : (
        // 못 받았을 때는 동네 이름만(안내는 그 화면 한 곳에서). 예보 파일이 아직 없으면 "날씨 준비 중".
        <em>{weather.status === "error" ? weatherFailText(weather, "") : "날씨 보는 중"}</em>
      )}
    </button>
  );
}
