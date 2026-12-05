"use client";
// 첫 화면 "내 동네, 지금 달리기 몇 점?" — 고른 동네의 진짜 예보로 러닝 점수·뛰기 좋은 시간·옷차림을 보여 준다.
import { DEFAULT_REGION_KEY } from "@/data/regions";
import { setRegion, useRegion } from "@/lib/region-store";
import { bestWindow, outfitFor, pmGrade, reasonChips, type ScoredHour } from "@/lib/score";
import { useWeather } from "@/lib/use-weather";
import { WEATHER_PROVIDER } from "@/lib/weather";
import { IconArrowRight, IconCheck, IconDrop, IconPin, IconWind } from "../icons";
import { openOverlay } from "../shell/overlay-bus";
import { A } from "../ui/A";

const QUICK = [DEFAULT_REGION_KEY, "부산 해운대구", "제주 애월읍"];
const OTHER = "__other__";

function skyWord(code: number) {
  if (code >= 95) return "뇌우";
  if (code >= 85) return "눈";
  if (code >= 80) return "소나기";
  if (code >= 71) return "눈";
  if (code >= 51) return "비";
  if (code >= 45) return "안개";
  if (code === 3) return "흐림";
  if (code >= 1) return "구름 조금";
  return "맑음";
}

const clock = (hour: number) => `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}시`;

function Bars({ hours, now, best }: { hours: ScoredHour[]; now: ScoredHour; best: ScoredHour }) {
  return (
    <div className="ld-bars" role="img" aria-label={`오늘 시간별 러닝 점수. 지금 ${now.score}점, 가장 좋은 때 ${clock(best.hour)} ${best.score}점`}>
      {hours.map((hour) => (
        <span key={hour.time} className="ld-bar" data-lv={hour.level.key} data-now={hour.time === now.time || undefined} data-best={hour.time === best.time || undefined} style={{ height: `${Math.max(8, hour.score)}%` }} title={`${clock(hour.hour)} ${hour.score}점 ${hour.level.word}`}>
          {hour.time === now.time && <i>지금</i>}
        </span>
      ))}
    </div>
  );
}

export function ScoreTeaser() {
  const region = useRegion();
  const weather = useWeather(region);
  const view = weather.status === "ready" ? weather.view : null;
  const options = QUICK.includes(region.key) ? QUICK : [region.key, ...QUICK];
  const outfit = view ? outfitFor(view.now.feel, view.now.rain >= 0.3 || view.now.pop >= 60).split(" · ") : [];
  const bestText = view ? bestWindow(view) : null;
  const pm = view ? pmGrade(view.now.pm25) : null;
  const chips = view ? reasonChips(view.now) : [];
  const line = view
    ? `${bestText}가 제일 좋아요. ${outfit[outfit.length - 1]} 챙겨요`
    : weather.status === "error" ? "지금은 날씨를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요" : "내 동네 날씨를 보고 있어요";

  return (
    <section className="ld-sec" aria-labelledby="score-title">
      <div className="ld-sec-head ld-sec-head--row">
        <div>
          <p className="ld-kicker">지금 바로 보기</p>
          <h2 id="score-title">내 동네, 지금 달리기 몇 점?</h2>
        </div>
        <label className="ld-region">
          <span>동네 고르기</span>
          <span className="ld-region-box">
            <IconPin size={18} />
            <select
              className="ui-select"
              value={region.key}
              onChange={(event) => { if (event.target.value === OTHER) openOverlay("region"); else setRegion(event.target.value); }}
            >
              {options.map((key) => <option key={key} value={key}>{key}</option>)}
              <option value={OTHER}>다른 동네 고르기…</option>
            </select>
          </span>
        </label>
      </div>

      <div className="ld-score" data-state={weather.status} aria-live="polite">
        <div className="ld-score-now">
          <span className="ld-pill"><i />{view ? `${clock(view.now.hour)} · ${skyWord(view.now.code)}` : "날씨 보는 중"}</span>
          <p className="ld-score-where">{region.label} 러닝 점수</p>
          <p className="ld-score-num"><b className="num">{view ? view.now.score : "–"}</b><span>점</span>{view && <em data-lv={view.now.level.key}>{view.now.level.word}</em>}</p>
          <p className="ld-score-temp"><b className="num">{view ? `${Math.round(view.now.feel)}°` : "–"}</b><span>체감<small>기온 {view ? `${Math.round(view.now.temp)}°` : "–"}</small></span></p>
          <p className="ld-score-chips">
            {pm && <span><IconDrop size={15} />초미세먼지 {pm}</span>}
            {view && <span><IconWind size={15} />바람 {Math.round(view.now.wind)}m/s</span>}
            {chips.slice(0, 1).map((chip) => <span key={chip}>{chip}</span>)}
          </p>
        </div>

        <div className="ld-score-time">
          <div className="ld-panel-head"><h3>뛰기 좋은 시간</h3><span>오늘</span></div>
          <p className="ld-best"><b>{bestText ?? "–"}</b>{view && <span className="ui-chip ui-chip--gold">최고 {view.best.score}점</span>}</p>
          {view ? <Bars hours={view.hours} now={view.now} best={view.best} /> : <div className="ld-bars ld-bars--wait" aria-hidden="true">{Array.from({ length: 24 }, (_, index) => <span key={index} className="ld-bar" style={{ height: `${28 + ((index * 7) % 30)}%` }} />)}</div>}
          <p className="ld-axis" aria-hidden="true"><span>자정</span><span>오전 6시</span><span>정오</span><span>오후 6시</span><span>자정</span></p>
          <p className="ld-legend" aria-hidden="true"><span data-lv="best">최고</span><span data-lv="good">좋음</span><span data-lv="ok">보통</span><span data-lv="hard">나쁨</span><span data-lv="rest">실내</span></p>
        </div>

        <div className="ld-score-wear">
          <div className="ld-panel-head"><h3>오늘 옷차림</h3><span>{view ? `체감 ${Math.round(view.now.feel)}°` : ""}</span></div>
          <ul>
            {(outfit.length ? outfit : ["–", "–", "–"]).map((item, index) => <li key={`${item}-${index}`}><IconCheck size={16} />{item}</li>)}
          </ul>
        </div>

        <div className="ld-score-line">
          <span className="ld-quote" aria-hidden="true">“</span>
          <p><small>오늘의 한 줄</small><b>{line}</b></p>
          <A className="ui-btn ui-btn--secondary" href="/today/">내 동네로 시작하기 <IconArrowRight size={16} /></A>
        </div>
      </div>
      <p className="ld-source">날씨 자료 <A href={WEATHER_PROVIDER.url}>{WEATHER_PROVIDER.name}</A> ({WEATHER_PROVIDER.licence})</p>
    </section>
  );
}
