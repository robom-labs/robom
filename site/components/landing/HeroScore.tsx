"use client";
// 첫 화면 맨 위 "오늘 점수 카드"(대개편 11a · 시안 보드 Home · OVERHAUL_PLAN ⑤ 첫 화면 ①).
// 3초 안에: 내 동네 · 지금 점수 · 오늘 제일 좋은 때 한 줄 · 버튼 하나 [오늘 뛰어도 될까? 보기](코랄은 첫 화면에 이것 하나).
// 동네: 보이는 동네(⑲ 62-1 — 이 탭의 지금 위치 보기 → 내 동네 → 지금 위치) → 서울 마포구(처음 온 사람, 저장하지 않음).
// 동네 칸 = 머리줄과 같은 동네 칩(RegionChip) 하나 — 누르면 동네 고르기 3판. 예시 동네 목록은 없다(⑲ 62-3).
// 네 상태: 불러오는 중(뼈대, 높이 고정) · 오류(쉬운 말 + 다시 시도) · 준비 중(기상청 파일 없음, 버튼 없음) · 정상.
import { findRegion, isNation, type Region } from "@/data/regions";
import { fullName, useWhere } from "@/lib/here";
import { useRegion } from "@/lib/region-store";
import { rangeLabel, seedOf, skyKind, skyWord, topWindows } from "@/lib/today-model";
import { useWeather, weatherFailText } from "@/lib/use-weather";
import { IconArrowRight } from "../icons";
import { SkyScene } from "../sky/Sky";
import { RegionChip } from "../region/RegionChip";
import { Button } from "../ui/ds";

/** 처음 온 사람에게 보여 줄 동네(저장하지 않음). */
export const HOME_DEFAULT = "서울 마포구";

export function HeroScore() {
  const chosen = useRegion();
  const where = useWhere();
  const here = where.fromHere;
  const nation = isNation(chosen);
  const region: Region = nation ? findRegion(HOME_DEFAULT) ?? chosen : chosen;
  const weather = useWeather(region);
  const view = weather.status === "ready" ? weather.view : null;
  const nowHour = view?.now.hour ?? 12;
  const top = view ? topWindows(view.days, nowHour) : null;
  const best = top?.ranks[0] ?? null;
  const kind = view ? skyKind(view.now) : "day";
  const place = here ? `현재 위치 · ${fullName(where.shown)}` : nation ? `${region.label} · 처음엔 이 동네로 보여 줘요` : `${fullName(where.shown) ?? region.label} 동네 예보`;

  return (
    <section className="ld-score sky" data-sky={view ? kind : "wait"} data-state={weather.status} data-default={nation || undefined} aria-labelledby="ld-score-title">
      {/* 화면 읽기용 제목은 카드 맨 앞(왼쪽 위 빈 하늘): 동네 칩 글자와 같은 자리에 겹치지 않게 */}
      <h2 id="ld-score-title" className="sr-only">내 동네 오늘 러닝 점수</h2>
      <SkyScene kind={kind} seed={seedOf(region.key)} tower={region.sido === "서울"} wide={false} />
      <div className="ld-sc-in">
        <div className="ld-sc-head">
          <RegionChip className="ld-region" />
        </div>

        {view ? (
          <div className="ld-sc-body" aria-live="polite">
            <p className="ld-sc-now">지금 {Math.round(view.now.temp)}° · {skyWord(view.now.code)}<span aria-hidden="true"> · </span>체감 {Math.round(view.now.feel)}°</p>
            <p className="ld-sc-score"><b className="num ld-sc-num">{view.now.score}</b><span>점 · {view.now.level.word}</span></p>
            <p className="ld-sc-best">{best ? `${top?.tomorrow ? "내일" : "오늘은"} ${rangeLabel(best.a, best.b)}가 가장 좋아요` : "오늘은 쉬어 가도 좋아요"}</p>
          </div>
        ) : weather.status === "loading" ? (
          <div className="ld-sc-body ld-sc-wait" role="status" aria-busy="true"><span className="sr-only">날씨 보는 중</span><i /><i /><i /></div>
        ) : (
          <div className="ld-sc-body"><p className="ld-sc-best">점수는 날씨를 받은 뒤 보여 줘요</p></div>
        )}

        <div className="ld-sc-foot">
          <Button variant="primary" size="lg" href="/today/" iconEnd={<IconArrowRight size={18} />} className="ld-sc-go">오늘 뛰어도 될까? 보기</Button>
          {weather.status === "error" ? (
            <p className="ld-score-line" role="status">
              <span>{weatherFailText(weather, "지금은 날씨를 불러오지 못했어요")}</span>
              {!weather.pending && <Button variant="secondary" size="sm" onClick={weather.retry}>다시 시도</Button>}
            </p>
          ) : <p className="ld-score-line"><span>{place}</span></p>}
        </div>
      </div>
    </section>
  );
}
