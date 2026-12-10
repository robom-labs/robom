"use client";
// 고른 장소 칸(LAYOUT_MAP 8 오른쪽): 장소 안내 7줄(모든 장소 같은 줄, 없으면 "공식 안내 없음"), 장소 사진(16:10 · 1/n · 출처 · 네이버 지도에서 사진·리뷰 보기, §15-21), 지금 러닝 점수(그 장소에서 가장 가까운 동네의 기상청 예보, 아래 작은 줄에 비 확률·양 §15-18), 코스 칸(모든 장소 같은 모양: 지도 선 · "코스 4.2km · 한 바퀴" · 선 출처, 실내 트랙은 건물 위치), 코스·지역, 휴대폰으로 보내기·네이버 지도 길찾기.
// "후기 아직 없음"·자료 기준일 줄은 두지 않는다(§54: 자료 기준일은 설정 맨 아래 "자료 안내"로).
// 넓은 화면은 지도 위 오른쪽에 뜬 칸, 태블릿은 지도 아래에서 올라온 칸, 휴대폰은 목록 카드 안에 펼친다(휴대폰으로 보내기는 뺀다).
import { useUnits } from "@/lib/prefs/display";
import { useMemo } from "react";
import { IconArrowRight, IconClose, IconExternal, IconPhone, IconRoute } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { ErrorCard } from "@/components/states/States";
import { A } from "@/components/ui";
import { PLACE_INFO_CREDIT, PLACE_AREA_CREDIT, PLACE_FACILITY_CREDIT, placeFacts, placeInfo } from "@/data/place-info";
import { placeArea, type Place } from "@/data/places";
import { courseSourceText, courseText, placeCourseCard } from "@/data/places-courses";
import { distanceKm, REGIONS, sidoByName } from "@/data/regions";
import { formatFullDay } from "@/lib/dates";
import { useWeather } from "@/lib/use-weather";
import { rainShort } from "@/lib/weather/rain-text";
import { sourceLinkText } from "@/data/place-summary";
import { KindLabel } from "./kinds";
import { naverRouteUrl } from "./naver-route";
import { PlaceGallery } from "./PlacePhotos";

export function kmText(km: number) {
  return km < 10 ? km.toFixed(1) : String(Math.round(km));
}

export { placeArea } from "@/data/places";

/**
 * 그 장소의 지금 러닝 점수. 예보 파일은 동네(REGIONS) 격자마다만 만들어 두므로(scripts/kma-forecast.mjs),
 * 장소 좌표 대신 가장 가까운 동네의 예보를 쓴다(장소 좌표로 부르면 없는 격자라 늘 "못 불러왔어요"였다, §54).
 * 못 받으면 점수를 지어내지 않고 "다시 시도"만 둔다.
 */
export function PlaceScore({ place }: { place: Place }) {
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
    if (weather.pending) return <ErrorCard compact title="날씨 준비 중" />;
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
        <small className="pl-score-rain">{rainShort(now.pop, now.rain, now.snow)}</small>
      </span>
    </div>
  );
}

/**
 * 코스 칸(모든 장소에 같은 모양): 지도 선과 같은 색 표시 + "코스 4.2km · 한 바퀴"(편도 구간이면 "편도"), 그 아래 달리는 법 · 선 출처,
 * 넓은 화면은 "코스 전체 보기"·"크게 보기". 실내 트랙은 선 대신 "실내 트랙 · 한 바퀴 400m"와 건물 위치(같은 자리, 같은 단추).
 */
export function CourseBox({ place, onFitCourse, onBig }: { place: Place; onFitCourse?: () => void; onBig?: () => void }) {
  const card = placeCourseCard(place);
  if (!card) return null;
  const line = card.kind === "line" ? card.course : null;
  return (
    <section className="pl-coursebox" aria-label="코스" data-kind={card.kind}>
      {line
        ? <p className="pl-course" data-loop={line.loop || undefined}><i aria-hidden="true" />코스 {courseText(line)}</p>
        : <p className="pl-course" data-indoor=""><i aria-hidden="true" />{card.kind === "indoor" && card.text}</p>}
      <p className="pl-course-src">{line ? courseSourceText(line) : card.kind === "indoor" && card.note}</p>
      {onFitCourse && onBig && (
        <div className="pl-course-actions">
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm pl-course-fit" onClick={onFitCourse}>{line ? "코스 전체 보기" : "건물 위치 보기"}</button>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm pl-course-big" aria-haspopup="dialog" onClick={onBig}>크게 보기</button>
        </div>
      )}
    </section>
  );
}

/**
 * 장소 안내 7줄(주소·개방 시간·쉬는 날·요금·주차·화장실·문의). 모든 장소에 같은 줄이 같은 차례로 나온다.
 * 공식 안내가 없는 줄은 사라지지 않고 "공식 안내 없음"(흐린 글)으로 남는다. 출처는 한국관광공사 TourAPI(공공누리 제1유형).
 */
export function PlaceInfoList({ place }: { place: Place }) {
  const info = placeInfo(place.id);
  const facts = placeFacts(place);
  const officialUrl = Object.values(info.official ?? {})[0];
  const byArea = facts.some((fact) => fact.basis === "area");
  const byNear = facts.some((fact) => fact.basis === "near");
  return (
    <section className="pl-info" aria-label={`${place.name} 안내`}>
      <dl>
        {facts.map((fact) => (
          <div key={fact.key} data-key={fact.key} data-empty={fact.empty || undefined} data-basis={fact.basis}>
            <dt>{fact.label}</dt>
            <dd title={fact.value}>{fact.value}</dd>
          </div>
        ))}
      </dl>
      {/* 칸마다 어디서 온 값인지: TourAPI · 관리 기관 공식 안내 · 행정동 경계(일대) · 공공 표준데이터(가까운 곳) */}
      <p className="pl-info-src">
        {info.found
          ? <>안내 출처 <A href={PLACE_INFO_CREDIT.url}>{PLACE_INFO_CREDIT.text}</A> · {PLACE_INFO_CREDIT.license}{info.homepage && <> · <A href={info.homepage}>공식 누리집<IconExternal size={12} /></A></>}</>
          : officialUrl ? null : <>공식 안내 없음 · 가기 전 현장 확인</>}
        {officialUrl && <>{info.found ? " · " : "안내 출처 "}<A href={officialUrl}>관리 기관 공식 안내<IconExternal size={12} /></A></>}
        {byArea && <> · 주소 일대: {PLACE_AREA_CREDIT}</>}
        {byNear && <> · 가까운 곳: {PLACE_FACILITY_CREDIT}</>}
      </p>
    </section>
  );
}

export function PlaceDetail({ place, km, onClose, variant, onFitCourse, onBig }: { place: Place; km: number | null; onClose: () => void; variant: "panel" | "sheet" | "inline"; onFitCourse?: () => void; onBig?: () => void }) {
  const units = useUnits();
  const slug = sidoByName(place.sido)?.slug;
  const titleId = `pl-detail-${variant}`;
  const route = (
    <A className={`ui-btn ui-btn--secondary${variant === "inline" ? " ui-btn--sm" : " ui-btn--block"}`} href={naverRouteUrl(place)}>
      <IconRoute size={17} />네이버 지도 길찾기<IconExternal size={15} />
    </A>
  );

  if (variant === "inline") {
    return (
      <div className="pl-inline">
        <PlaceGallery place={place} />
        <CourseBox place={place} />
        <PlaceScore place={place} />
        <PlaceInfoList place={place} />
        <div className="pl-inline-actions">
          {route}
          {slug && <A className="ui-btn ui-btn--quiet ui-btn--sm" href={`/places/${slug}/${place.id}/`}>이 코스 자세히<IconArrowRight size={15} /></A>}
        </div>
      </div>
    );
  }

  return (
    <aside className="pl-panel" data-variant={variant} aria-labelledby={titleId}>
      {/* 안에서 스크롤하는 칸은 키보드로도 닿게 한다(접근성: scrollable-region-focusable). */}
      <div className="pl-panel-scroll" tabIndex={0} role="group" aria-label={`${place.name} 자세히`}>
        <p className="pl-panel-top">
          <KindLabel kind={place.kind} />
          <span>{placeArea(place)}</span>
          {km !== null && <span>여기서 <b className="num">{units.km(km).value}</b>{units.km(km).unit}</span>}
        </p>
        <h2 id={titleId}>{place.name}</h2>
        <CourseBox place={place} onFitCourse={onFitCourse} onBig={onBig} />
        <PlaceGallery place={place} />
        <PlaceScore place={place} />
        {/* 종류·지역·내 동네 거리는 맨 윗줄에 이미 있어 여기서 되풀이하지 않는다(실내 기간이 있을 때만 종류 칸). 칸이 낮은 화면에서도 칸 안에 다 보이게. */}
        {(place.course || place.indoorSeason || place.sharedRoad) && (
          <dl className="pl-facts">
            {place.course && <div><dt>코스</dt><dd>{place.course}</dd></div>}
            {place.indoorSeason && <div><dt>종류</dt><dd>{place.kind} · 실내 {formatFullDay(place.indoorSeason.from)}~{formatFullDay(place.indoorSeason.to)}</dd></div>}
            {place.sharedRoad && <div><dt>조심</dt><dd className="pl-warn">차와 같이 쓰는 길</dd></div>}
          </dl>
        )}
        <PlaceInfoList place={place} />
        {slug && <A className="pl-panel-link" href={`/places/${slug}/${place.id}/`}>이 코스 쪽 따로 열기<IconArrowRight size={15} /></A>}
        {slug && <A className="pl-panel-link" href={`/places/${slug}/#${place.id}`}>{place.sido} 장소 모두 보기<IconArrowRight size={15} /></A>}
        {place.sourceUrl && <p className="pl-note"><A href={place.sourceUrl}>{sourceLinkText(place.sourceUrl)}<IconExternal size={13} /></A></p>}
      </div>
      <div className="pl-panel-actions">
        <OverlayButton overlay="phone" className="ui-btn ui-btn--primary ui-btn--block"><IconPhone size={18} />휴대폰으로 보내기</OverlayButton>
        {route}
      </div>
      <button type="button" className="pl-panel-close" onClick={onClose} aria-label="고른 장소 닫기" title="닫기"><IconClose size={18} /></button>
    </aside>
  );
}
