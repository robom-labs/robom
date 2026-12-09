"use client";
// 첫 화면 소개판 1장 "내 동네 러닝 점수" 카드(REVISION §47). 고른 동네의 진짜 예보로 비 한 줄·점수·좋은 시간 띠·옷차림 한마디를 보여 준다.
// 동네: 현재 위치(허락하면) → 고른 동네 → 가입 동네 → 서울(§47·§48). 처음 온 사람의 서울 기본값은 저장하지 않는다.
// 그림은 오늘 화면과 같은 그린 하늘(사람 없음). 서울만 탑이 있고 다른 동네는 탑 없는 같은 꼴.
import { findRegion, isNation, type Region } from "@/data/regions";
import { setRegion, useLocation, useRegion } from "@/lib/region-store";
import { GRADE, outfitList, rainLine, rangeLabel, seedOf, skyKind, skyWord, topWindows, windWord, pmWord } from "@/lib/today-model";
import { useKoreaClock } from "@/lib/use-today";
import { useWeather, weatherFailText } from "@/lib/use-weather";
import { RAIN_POP_LINE, rainShort } from "@/lib/weather/rain-text";
import { IconPin } from "../icons";
import { UtilIcon } from "../nav-icons";
import { openOverlay } from "../shell/overlay-bus";
import { bandLabel, ScoreBand, ScoreGauge, SkyScene } from "../sky/Sky";
import { LocateChip, LocateNotice } from "../region/LocateChip";

// 고르기 칸: 사람이 많은 서울·경기·인천을 앞에, 지방을 섞어서(§47). 나머지는 "다른 동네 고르기…" 창.
export const HOME_QUICK: readonly string[] = ["서울 마포구", "서울 강남구", "경기 수원시", "경기 고양시", "인천 연수구", "부산 해운대구", "대구 수성구", "대전 유성구", "전남광주 북구", "강원 춘천시", "제주 애월읍"];
/** 처음 온 사람에게 보여 줄 동네(저장하지 않음). */
export const HOME_DEFAULT = "서울 마포구";
const OTHER = "__other__";

export function HeroScore() {
  const chosen = useRegion();
  const here = useLocation().status === "on";
  const nation = isNation(chosen);
  const region: Region = nation ? findRegion(HOME_DEFAULT) ?? chosen : chosen;
  const weather = useWeather(region);
  const clock = useKoreaClock();
  const view = weather.status === "ready" ? weather.view : null;
  const options = HOME_QUICK.includes(region.key) ? HOME_QUICK : [region.key, ...HOME_QUICK];
  const nowHour = view?.now.hour ?? 12;
  const rain = view ? rainLine(view.days, nowHour) : null;
  const top = view ? topWindows(view.days, nowHour) : null;
  const best = top?.ranks[0] ?? null;
  const kind = view ? skyKind(view.now) : "day";
  const wear = view ? outfitList(view.now, "fit").step.items.filter(([slot]) => slot !== "양말").map(([, item]) => item).slice(0, 4).join(" · ") : null;

  return (
    <section className="ld-score sky" data-sky={view ? kind : "wait"} data-state={weather.status} data-default={nation || undefined} aria-labelledby="score-title" aria-live="polite">
      <SkyScene kind={kind} seed={seedOf(region.key)} tower={region.sido === "서울"} wide={false} />
      <div className="ld-sc-head">
        <h2 id="score-title">내 동네, 지금 달리기 몇 점?</h2>
        <label className="ld-region">
          <span className="sr-only">동네 고르기</span>
          <span className="ld-region-box">
            <IconPin size={16} />
            <select className="ui-select" value={region.key} onChange={(event) => { if (event.target.value === OTHER) openOverlay("region"); else setRegion(event.target.value); }}>
              {options.map((key) => <option key={key} value={key}>{key}</option>)}
              <option value={OTHER}>다른 동네 고르기…</option>
            </select>
          </span>
        </label>
        <LocateChip className="ld-loc" />
      </div>
      <LocateNotice />
      <p className="ld-sc-rain" data-wet={rain?.wet || undefined}><UtilIcon name="rain" size={16} /><b>{rain ? rain.head : weather.status === "error" ? weatherFailText(weather, "비 소식을 못 불러왔어요") : "비 소식 보는 중"}</b>{rain?.tail && <small>{rain.tail}</small>}</p>
      <div className="ld-sc-now">
        <div className="ld-sc-gauge">
          <ScoreGauge score={view?.now.score ?? null} levelKey={view?.now.level.key ?? "rest"} id="ld-gauge" />
          {view && <p className="ld-sc-pop" data-wet={view.now.pop >= RAIN_POP_LINE || view.now.rain > 0 || undefined}><UtilIcon name="rain" size={14} />{rainShort(view.now.pop, view.now.rain, view.now.snow)}</p>}
        </div>
        <div className="ld-sc-side">
          {view ? (
            <>
              <span className="sky-grade" style={{ background: GRADE[view.now.level.key].bg, color: GRADE[view.now.level.key].fg }}><i style={{ background: GRADE[view.now.level.key].c }} />{view.now.level.word}</span>
              <p className="ld-sc-temp"><b className="num">{Math.round(view.now.feel)}°</b><span>체감<small>기온 {Math.round(view.now.temp)}° · {skyWord(view.now.code)}</small></span></p>
              <p className="ld-sc-air">바람 {windWord(view.now.wind)}{pmWord(view.now.pm25) ? ` · 미세먼지 ${pmWord(view.now.pm25)}` : ""}</p>
            </>
          ) : <p className="ld-sc-air">{weather.status === "error" ? weatherFailText(weather, "날씨를 못 불러왔어요") : "날씨 보는 중"}</p>}
        </div>
      </div>
      <div className="ld-sc-panel">
        {view && rain && top ? (
          <>
            <p className="ld-sc-best"><b>{best ? `${top.tomorrow ? "내일 " : ""}${rangeLabel(best.a, best.b)}` : "–"}</b>{best && <span>· 제일 좋은 때 · {best.avg}점</span>}</p>
            <ScoreBand day={top.tomorrow ? view.days[1] : view.days[0]} now={top.tomorrow ? null : (nowHour + (clock ? clock.minute / 60 : 0.5)) / 24} best={best} label={bandLabel(best, rain.wet ? rain.head : "")} narrow />
            <p className="ld-sc-wear"><b>옷차림</b>{wear}</p>
            <div className="ld-score-line"><span>{here ? `현재 위치 · ${region.label}` : nation ? "지금은 서울 마포구 · 위에서 내 동네로 바꿔요" : `${region.label} 동네 예보`}</span></div>
          </>
        ) : weather.status === "error" ? (
          <div className="ld-score-line"><b>{weatherFailText(weather, "지금은 날씨를 불러오지 못했어요")}</b>{!weather.pending && <button type="button" className="ui-btn ui-btn--secondary" onClick={weather.retry}>다시 시도</button>}</div>
        ) : <div className="ld-sc-wait" aria-hidden="true"><i /><i /><i /></div>}
      </div>
    </section>
  );
}
