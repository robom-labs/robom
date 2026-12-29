"use client";
/* eslint-disable @next/next/no-img-element -- 정적 내보내기라 이미지 런타임이 없다. 미리 줄인 webp(800px·160px)를 너비·높이와 loading="lazy" 로 그대로 쓴다. */
// 장소 사진(MASTER_PLAN §15-21, 보드 PcPlaces): 모든 곳 같은 모양 — 목록 카드 왼쪽 작은 사진 · 고른 장소 칸 위 큰 사진(16:10, 1/n · 화살표) ·
// 큰 사진 아래 작은 사진 줄(누르면 그 사진) · 출처 한 줄(원본 쪽 링크) · 바로 아래 "네이버 지도에서 사진·리뷰 보기".
// 진짜 사진이 3장이 안 되면 빈자리를 로봄이 진짜 자료로 그린 그림(코스 그림 · 장소 한눈에 · 어디쯤, data/place-slides.ts)으로 채워 모든 곳이 3~4장.
// 그림은 그림이라고 적는다(위 "코스 그림" 표 · 아래 "로봄이 그린 …" 출처 줄). 공공누리 제3유형(변경 금지) 사진은 자르지 않고 통째로 보인다(data-fit="contain").
// 대개편 6+7 1단계: 이 부품은 그림 자료를 받기만 한다(gallery-data.ts 가 서버나 늦게 받는 고른 코스 칸에서 만든다) → 사진 출처 전체·코스 선 자료를 쪽 스크립트에 싣지 않는다.
// 그림은 보일 때만 받는다(loading="lazy"). 폰 첫 화면에 바로 보이는 첫 장만 eager 로 먼저 받는다. 너비·높이를 적어 자리가 밀리지 않게 한다.
import { useState } from "react";
import { IconChevronLeft, IconChevronRight, IconExternal } from "@/components/icons";
import { A } from "@/components/ui";
import koreaMap from "@/data/korea-map.json";
import { naverPhotosUrl, type Place } from "@/data/places";
import { useUnits } from "@/lib/prefs/display";
import { courseLine } from "./card-types";
import type { GalleryPlace, GallerySlide } from "./gallery-data";
import { CourseLine, KindArt, PlaceThumb } from "./thumb";
import { kindIconOf, kindStyle } from "./kinds";

export { PlaceThumb };

const KOREA_BOX = koreaMap.box as [number, number];
const KOREA_SIDO = koreaMap.sido as { name: string; d: string }[];

/** "네이버 지도에서 사진·리뷰 보기" — 그냥 링크(새 창). */
export function NaverPhotosLink({ place, className = "ui-btn ui-btn--secondary ui-btn--block pl-naver" }: { place: Pick<Place, "name">; className?: string }) {
  return (
    <a className={className} href={naverPhotosUrl(place)} target="_blank" rel="noopener" aria-label={`${place.name} 네이버 지도에서 사진, 리뷰 보기`}>
      네이버 지도에서 사진, 리뷰 보기<IconExternal size={15} />
    </a>
  );
}

/** 큰 그림 한 장(16:10) + 1/n · 이전·다음 · 작은 그림 줄 + 출처 한 줄 + (naver 면) 네이버 지도 버튼.
 *  eager: 쪽 첫 화면에 바로 보이는 큰 그림(코스 상세 폰) — 첫 장을 먼저 받는다. */
export function PlaceGallery({ place, slides, naver = true, eager = false }: { place: GalleryPlace; slides: readonly GallerySlide[]; naver?: boolean; eager?: boolean }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const at = count ? index % count : 0;
  const slide = slides[at];
  const photoCount = slides.filter((item) => item.kind === "photo").length;
  const go = (step: number) => setIndex((value) => (value + step + count) % count);
  return (
    <div className="pl-gal" data-photos={photoCount} data-slides={count} data-kinds={slides.map((item) => item.kind).join(",")}>
      <div className="pl-gal-frame" data-slide={slide?.kind} style={slide ? undefined : kindStyle(kindIconOf(place.kind))}>
        {slide ? <SlideView slide={slide} place={place} eager={eager && at === 0} /> : <KindArt place={place} size={64} />}
        {count > 1 && (
          <>
            <span className="pl-gal-count num" aria-live="polite"><span className="sr-only">{slide?.kind === "photo" ? "사진 " : "그림 "}</span>{at + 1} / {count}</span>
            <button type="button" className="pl-gal-arrow" data-dir="prev" onClick={() => go(-1)} aria-label="이전 사진" title="이전 사진"><IconChevronLeft size={18} /></button>
            <button type="button" className="pl-gal-arrow" data-dir="next" onClick={() => go(1)} aria-label="다음 사진" title="다음 사진"><IconChevronRight size={18} /></button>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="pl-gal-strip" role="group" aria-label={`${place.name} 사진 고르기`}>
          {slides.map((item, n) => (
            <button key={item.kind === "photo" ? item.photo.src : item.kind} type="button" className="pl-gal-pick" data-slide={item.kind} aria-pressed={n === at}
              aria-label={item.kind === "photo" ? `사진 ${n + 1}` : `${item.label} (${n + 1})`} onClick={() => setIndex(n)}>
              <SlidePick slide={item} place={place} />
            </button>
          ))}
        </div>
      )}
      {slide?.kind === "photo" && <a className="pl-gal-credit" href={slide.photo.page} target="_blank" rel="noopener">{slide.credit}</a>}
      {slide?.kind === "course" && <A className="pl-gal-credit" href="/places/photo-credits/#courses">{slide.credit}</A>}
      {(slide?.kind === "info" || slide?.kind === "where") && <span className="pl-gal-credit">{slide.credit}</span>}
      {naver && <NaverPhotosLink place={place} />}
    </div>
  );
}

/** 시·도 경계 위 그 장소 자리(어디쯤). */
function WhereMap({ place, point, pin = true }: { place: GalleryPlace; point: [number, number]; pin?: boolean }) {
  const [x, y] = point;
  return (
    <svg className="pl-where-map" viewBox={`0 0 ${KOREA_BOX[0]} ${KOREA_BOX[1]}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {KOREA_SIDO.map((sido) => <path key={sido.name} d={sido.d} data-on={sido.name === place.sido || undefined} />)}
      {pin && <><circle className="pl-where-halo" cx={x} cy={y} r={22} /><circle className="pl-where-pin" cx={x} cy={y} r={9} /></>}
    </svg>
  );
}

function SlideView({ slide, place, eager }: { slide: GallerySlide; place: GalleryPlace; eager: boolean }) {
  const units = useUnits();
  if (slide.kind === "photo") {
    const { photo } = slide;
    return <img key={photo.src} src={photo.src} width={photo.w} height={photo.h} alt={`${place.name} 사진`} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" data-fit={photo.fit} />;
  }
  if (slide.kind === "course") {
    const text = courseLine(slide.len, units.prefs.unit);
    return (
      <div className="pl-tile pl-tile--course" role="img" aria-label={`${place.name} 코스 그림 ${text} (로봄이 그린 그림, 사진 아님)`}>
        <CourseLine line={slide.big} w={320} h={200} />
        <span className="pl-tile-tag">코스 그림</span>
        <span className="pl-tile-chip num">코스 {text}</span>
        <span className="pl-tile-north" aria-hidden="true">N ↑</span>
      </div>
    );
  }
  if (slide.kind === "info") {
    return (
      <div className="pl-tile pl-tile--info" style={kindStyle(kindIconOf(place.kind))}>
        <span className="pl-tile-tag">장소 한눈에</span>
        <p className="pl-tile-name"><span className="pl-tile-icon"><KindArt place={place} size={22} /></span>{place.name}</p>
        <dl className="pl-tile-facts">
          <div><dt>종류</dt><dd>{place.kind}</dd></div>
          {slide.rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
        </dl>
      </div>
    );
  }
  return (
    <div className="pl-tile pl-tile--where">
      <span className="pl-tile-tag">어디쯤</span>
      <p className="pl-where-text"><b>{place.sido}</b><span>{place.city}</span></p>
      <div className="pl-where-box"><WhereMap place={place} point={slide.point} /></div>
    </div>
  );
}

function SlidePick({ slide, place }: { slide: GallerySlide; place: GalleryPlace }) {
  if (slide.kind === "photo") return <img src={slide.photo.thumb ?? slide.photo.src} width={76} height={76} alt="" loading="lazy" decoding="async" data-fit={slide.photo.fit} />;
  if (slide.kind === "course") return <span className="pl-pick-tile pl-pick-tile--course"><CourseLine line={slide.pick} w={120} h={90} dots={false} /></span>;
  if (slide.kind === "info") return <span className="pl-pick-tile pl-pick-tile--info" style={kindStyle(kindIconOf(place.kind))}><KindArt place={place} size={26} /></span>;
  return <span className="pl-pick-tile pl-pick-tile--where"><WhereMap place={place} point={slide.point} pin /></span>;
}
