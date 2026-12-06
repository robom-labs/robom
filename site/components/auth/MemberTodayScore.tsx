"use client";
// 회원 첫 오늘(MemberGate) 안의 고른 동네 진짜 러닝 점수(지금·뛰기 좋은 시간·옷차림). 예시 러너 자료가 아니라 실제 예보로 계산한다.
// (예전 app/today/TodayScore.tsx 를 24판 오늘이 지운 뒤 회원 화면 쪽으로 옮김. 모양은 auth.css 의 mb-score.)
import { OverlayButton } from "@/components/shell";
import { Chip, buttonClass } from "@/components/ui";
import { useRegion } from "@/lib/region-store";
import { bestWindow, outfitFor, reasonChips } from "@/lib/score";
import { useWeather, weatherFailText } from "@/lib/use-weather";

export function MemberTodayScore() {
  const region = useRegion();
  const weather = useWeather(region);
  const view = weather.status === "ready" ? weather.view : null;
  const now = view?.now;
  return (
    <div className="mb-score" aria-live="polite" aria-busy={weather.status === "loading"}>
      <div className="mb-score-head">
        <div><h2 className="ui-card-title">지금 러닝 점수</h2><p className="ui-meta">{region.label} · 진짜 예보</p></div>
        <OverlayButton overlay="region" className={buttonClass({ size: "sm" })}>동네 바꾸기</OverlayButton>
      </div>
      {now && view ? (
        <>
          <p className="mb-big" data-lv={now.level.key}><span className="num">{now.score}</span><small>점</small><Chip>{now.level.word} · {now.level.say}</Chip></p>
          <dl className="ui-dl">
            <dt>기온</dt><dd>{Math.round(now.temp)}° · 체감 {Math.round(now.feel)}°</dd>
            <dt>뛰기 좋은 시간</dt><dd>{bestWindow(view)} · {view.best.score}점</dd>
            <dt>옷차림</dt><dd>{outfitFor(now.feel, now.rain >= 0.3 || now.pop >= 60)}</dd>
          </dl>
          {reasonChips(now).length > 0 && <p className="row mb-why">{reasonChips(now).map((word) => <Chip key={word} tone="line">{word}</Chip>)}</p>}
        </>
      ) : (
        <p className="mb-wait">{weather.status === "error" ? weatherFailText(weather, "날씨를 못 불러왔어요 · 잠시 뒤 새로 고침") : "날씨 보는 중"}</p>
      )}
    </div>
  );
}
