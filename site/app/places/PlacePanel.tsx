"use client";
// 고른 장소 칸(LAYOUT_MAP 8 오른쪽): 코스 칸(지도 선 · "코스 4.2km · 한 바퀴" · 선 출처, 실내 트랙은 건물 위치) · 장소 사진(16:10 · 1/n · 출처 ·
// 네이버 지도에서 사진·리뷰 보기, §15-21) · 지금 러닝 점수 · 장소 안내(없는 줄은 한 줄로) · 코스·지역 · 길찾기(주 버튼)·휴대폰으로 보내기.
// "후기 아직 없음"·자료 기준일 줄은 두지 않는다(§54: 자료 기준일은 설정 맨 아래 "자료 안내"로).
// 넓은 화면은 지도 위 오른쪽에 뜬 칸, 태블릿은 지도 아래에서 올라온 칸, 휴대폰은 목록 카드 안에 펼친다(휴대폰으로 보내기는 뺀다).
// 대개편 6+7 1단계: 이 파일은 찾기 화면이 코스를 처음 고를 때 늦게 받는다(PlacesBrowser 의 lazy).
// v2 6+7 2차: 사진 출처 · 안내 자료도 여기에 통째로 싣지 않는다 — 고른 곳의 시·도 몫(data/place-panel.ts)을 찾기 화면이 받아 panel 로 넘긴다.
// 주 버튼(코랄)은 "네이버 지도 길찾기"(12/9 점검 · §52·§54), 휴대폰으로 보내기는 흰 버튼.
import { useMemo } from "react";
import { IconArrowRight, IconClose, IconExternal, IconPhone, IconRoute } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { A } from "@/components/ui";
import { placeArea, type Place } from "@/data/places";
import { sidoByName } from "@/data/regions";
import { formatFullDay } from "@/lib/dates";
import { INDOOR_NOTE, sourceLinkText, type CourseBoxCard } from "@/data/course-credits";
import type { PlaceLine } from "@/data/place-lines";
import type { PanelPlace } from "@/data/place-panel";
import type { PlaceInfoMeta } from "@/data/place-info";
import { CourseBox } from "./course-box";
import { DataOthers, type DataSourceLine } from "./DataPanel";
import type { DataAttach } from "@/data/data-places";
import { gallerySlidesOf } from "./gallery-core";
import { KindLabel } from "./kinds";
import { naverRouteUrl } from "./naver-route";
import { PlaceInfoView } from "./place-info-view";
import { PlaceGallery } from "./PlacePhotos";
import { PlaceScore } from "./PlaceScore";
import { Km } from "./units";


/** 고른 곳 칸. line = 받은 그 곳 코스 선(시·도 선 조각, data/place-lines.ts), indoor = 실내 트랙 코스 칸 글(카드 값),
 *  panel = 받은 그 곳 사진 · 안내(시·도 칸 조각, data/place-panel.ts) + 안내 출처 글, others = 그곳 200m 안의 자료로만 있는 곳("다른 자료"). */
export function PlaceDetail({ place, line, indoor, panel, meta, others = [], km, onClose, variant, onFitCourse, onBig }: { place: Place; line: PlaceLine | null; indoor: string | null; panel: PanelPlace | null; meta: PlaceInfoMeta; others?: readonly (DataAttach & { source: DataSourceLine })[]; km: number | null; onClose: () => void; variant: "panel" | "sheet" | "inline"; onFitCourse?: () => void; onBig?: () => void }) {
  const slug = sidoByName(place.sido)?.slug;
  const titleId = `pl-detail-${variant}`;
  const slides = useMemo(() => gallerySlidesOf(place, line, panel?.photos ?? [], panel?.info?.area), [place, line, panel]);
  const card: CourseBoxCard | null = line ? { kind: "line", course: line } : indoor ? { kind: "indoor", text: indoor, note: INDOOR_NOTE } : null;
  const route = (
    <A className={`ui-btn ui-btn--primary${variant === "inline" ? "" : " ui-btn--block"}`} href={naverRouteUrl(place)}>
      <IconRoute size={17} />네이버 지도 길찾기<IconExternal size={15} />
    </A>
  );

  if (variant === "inline") {
    return (
      <div className="pl-inline">
        <PlaceGallery place={place} slides={slides} />
        <CourseBox card={card} />
        <PlaceScore place={place} />
        <PlaceInfoView place={place} info={panel?.info ?? null} facts={panel?.facts ?? []} meta={meta} />
        <DataOthers items={others} />
        <div className="pl-inline-actions">
          {route}
          {slug && <A className="ui-btn ui-btn--secondary" href={`/places/${slug}/${place.id}/`}>이 코스 자세히<IconArrowRight size={15} /></A>}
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
          {km !== null && <span>여기서 <Km km={km} /></span>}
        </p>
        <h2 id={titleId}>{place.name}</h2>
        <CourseBox card={card} onFitCourse={onFitCourse} onBig={onBig} />
        <PlaceGallery place={place} slides={slides} />
        <PlaceScore place={place} />
        {/* 종류·지역·내 동네 거리는 맨 윗줄에 이미 있어 여기서 되풀이하지 않는다(실내 기간이 있을 때만 종류 칸). 칸이 낮은 화면에서도 칸 안에 다 보이게. */}
        {(place.course || place.indoorSeason || place.sharedRoad) && (
          <dl className="pl-facts">
            {place.course && <div><dt>코스</dt><dd>{place.course}</dd></div>}
            {place.indoorSeason && <div><dt>종류</dt><dd>{place.kind} · 실내 {formatFullDay(place.indoorSeason.from)}~{formatFullDay(place.indoorSeason.to)}</dd></div>}
            {place.sharedRoad && <div><dt>조심</dt><dd className="pl-warn">차와 같이 쓰는 길</dd></div>}
          </dl>
        )}
        <PlaceInfoView place={place} info={panel?.info ?? null} facts={panel?.facts ?? []} meta={meta} />
        <DataOthers items={others} />
        {slug && <A className="pl-panel-link" href={`/places/${slug}/${place.id}/`}>이 코스 쪽 따로 열기<IconArrowRight size={15} /></A>}
        {slug && <A className="pl-panel-link" href={`/places/${slug}/#${place.id}`}>{place.sido} 장소 모두 보기<IconArrowRight size={15} /></A>}
        {place.sourceUrl && <p className="pl-note"><A href={place.sourceUrl}>{sourceLinkText(place.sourceUrl)}<IconExternal size={13} /></A></p>}
      </div>
      <div className="pl-panel-actions">
        {route}
        <OverlayButton overlay="phone" className="ui-btn ui-btn--secondary ui-btn--block"><IconPhone size={18} />휴대폰으로 보내기</OverlayButton>
      </div>
      <button type="button" className="pl-panel-close" onClick={onClose} aria-label="고른 장소 닫기" title="닫기"><IconClose size={18} /></button>
    </aside>
  );
}
