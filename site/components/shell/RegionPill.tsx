"use client";
// 윗줄의 동네 알약(⑲ 62-1 · 62-2 · 판 Top). 폰 = 동네 칩 "구로구"(날씨 숫자 없음), PC·태블릿 = "구로구 4° 82점".
// 글은 동네 칩과 같다(components/region/RegionChip): 내 동네 = 핀 + 구 이름 · 지금 위치로 보는 중 = ◎ + 구 이름 · 없음 = 코랄 "동네 설정".
// 누르면 동네 고르기 3판. 알약 아래 띠(처음 확인 · 여행 칩)는 RegionNotice 가 그린다. 바깥 틀(자리 · 크기)은 셸(AppShell · shell.css)이 정한다.
import { fullName, useWhere } from "@/lib/here";
import { useRegion } from "@/lib/region-store";
import { rainAhead } from "@/lib/score";
import { useWeather, weatherFailText } from "@/lib/use-weather";
import { ChipIcon, RegionNotice, chipOf } from "../region/RegionChip";
import { UtilIcon } from "../nav-icons";
import { openOverlay } from "./overlay-bus";

export function RegionPill() {
  const region = useRegion();
  const where = useWhere();
  const chip = chipOf(where);
  const weather = useWeather(region);
  const view = chip.mode !== "none" && weather.status === "ready" ? weather.view : null;
  const now = view?.now ?? null;
  const rain = view ? rainAhead(view) : null;
  const name = fullName(where.shown);
  const spoken = chip.mode === "none" ? (where.view === "nation" ? "전국. 동네 바꾸기" : "동네 설정")
    : now ? `${chip.mode === "here" ? "지금 위치 " : ""}${name}, 기온 ${Math.round(now.temp)}도 체감 ${Math.round(now.feel)}도${rain ? `, ${rain.spoken}` : ""}, 러닝 점수 ${now.score}점 ${now.level.word}. 동네 바꾸기`
    : `${name}. 동네 바꾸기`;
  return (
    <>
      <button type="button" className="sh-wx" data-ready={Boolean(now)} data-rain={Boolean(rain)} data-mode={chip.mode} onClick={() => openOverlay("region")} aria-label={spoken} title="동네 바꾸기">
        <span className="wx-loc"><ChipIcon mode={chip.mode} /><span className="wx-place">{chip.label}</span></span>
        {chip.mode !== "none" && <i className="d1" />}
        {now ? (
          <>
            <span className="wx-tp" data-wet={Boolean(rain)}><UtilIcon name={rain ? "rain" : "sun"} size={17} />{Math.round(now.temp)}°<em>체감 {Math.round(now.feel)}°{rain ? "" : ` · 비 ${Math.round(now.pop)}%`}</em></span>
            {rain && <><i className="d3" /><span className="wx-rain"><UtilIcon name="rain" size={15} /><span className="wx-rain-l">{rain.withPop}</span><span className="wx-rain-s">{rain.tiny}</span></span></>}
            <span className="sc" data-lv={now.level.key}><small>러닝 점수</small><b>{now.score}</b>점</span>
          </>
        ) : chip.mode === "none" || (weather.status === "error" && !weather.pending) ? null : (
          // 못 받았을 때는 동네 이름만(안내는 그 화면 한 곳에서). 예보 파일이 아직 없으면 "날씨 준비 중".
          <em>{weather.status === "error" ? weatherFailText(weather, "") : "날씨 보는 중"}</em>
        )}
      </button>
      <RegionNotice />
    </>
  );
}
