"use client";
/* eslint-disable @next/next/no-img-element -- 정적 내보내기라 이미지 런타임이 없다. 미리 줄인 webp(800px·160px)를 너비·높이와 loading="lazy" 로 그대로 쓴다. */
// 장소 사진(MASTER_PLAN §15-21, 보드 PcPlaces): 258곳 모두 같은 모양 — 목록 카드 왼쪽 작은 사진 · 고른 장소 칸 위 큰 사진(16:10, 1/n · 화살표) ·
// 큰 사진 아래 작은 사진 줄(누르면 그 사진) · 출처 한 줄(원본 쪽 링크) · 바로 아래 "네이버 지도에서 사진·리뷰 보기".
// 진짜 사진이 3장이 안 되면 빈자리를 로봄이 진짜 자료로 그린 그림(코스 그림 · 장소 한눈에 · 어디쯤, data/place-slides.ts)으로 채워 모든 곳이 3~4장.
// 그림은 그림이라고 적는다(위 "코스 그림" 표 · 아래 "로봄이 그린 …" 출처 줄). 사진이 없는 곳의 목록 작은 사진은 코스 그림. 공공누리 제3유형(변경 금지) 사진은 자르지 않고 통째로 보인다(data-fit="contain").
// 그림은 늦게 불러오고(loading="lazy") 너비·높이를 적어 자리가 밀리지 않게 한다. 사진이 글자를 덮지 않는다(1/n·화살표는 사진 위 단추).
import { useState } from "react";
import { IconChevronLeft, IconChevronRight, IconExternal } from "@/components/icons";
import { A } from "@/components/ui";
import { naverPhotosUrl, type Place } from "@/data/places";
import { photoCredit, placePhotos } from "@/data/place-photos";
import { KOREA_BOX, KOREA_SIDO, SLIDE_LABEL, koreaPoint, placeGlance, placeSlides, projectCourse, slideCredit, type PlaceSlide } from "@/data/place-slides";
import { courseText, placeCourse, type PlaceCourse } from "@/data/places-courses";
import { KIND_GLYPH, kindIconOf, kindStyle } from "./kinds";

/** 종류 그림(사진이 없을 때 같은 자리). 종류 색 옅은 바탕 + 종류 선 그림. */
function KindArt({ place, size }: { place: Pick<Place, "kind">; size: number }) {
  const kind = kindIconOf(place.kind);
  return (
    <svg className="pl-kart" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={kindStyle(kind)}>
      <path d={KIND_GLYPH[kind]} />
    </svg>
  );
}

/** 목록 카드 왼쪽 작은 사진(76px 정사각). 사진이 없으면 코스 그림, 코스 선도 없으면(실내) 종류 그림. */
export function PlaceThumb({ place }: { place: Pick<Place, "id" | "name" | "kind"> }) {
  const photo = placePhotos(place.id)[0];
  if (photo?.thumb) {
    return <img className="pl-thumb" src={photo.thumb} width={76} height={76} alt={`${place.name} 사진`} loading="lazy" decoding="async" data-fit={photo.fit} />;
  }
  const course = placeCourse(place.id);
  if (course) return <span className="pl-thumb pl-thumb--course" role="img" aria-label={`${place.name} 코스 그림`}><CourseLine course={course} w={76} h={76} pad={12} /></span>;
  return <span className="pl-thumb pl-thumb--kind" style={kindStyle(kindIconOf(place.kind))}><KindArt place={place} size={34} /></span>;
}

/** "네이버 지도에서 사진·리뷰 보기" — 그냥 링크(새 창). */
export function NaverPhotosLink({ place, className = "ui-btn ui-btn--secondary ui-btn--block pl-naver" }: { place: Pick<Place, "name">; className?: string }) {
  return (
    <a className={className} href={naverPhotosUrl(place)} target="_blank" rel="noopener" aria-label={`${place.name} 네이버 지도에서 사진·리뷰 보기`}>
      네이버 지도에서 사진·리뷰 보기<IconExternal size={15} />
    </a>
  );
}

/** 큰 그림 한 장(16:10) + 1/n · 이전·다음 · 작은 그림 줄 + 출처 한 줄 + (naver 면) 네이버 지도 버튼.
 *  진짜 사진이 먼저, 모자라면 로봄이 그린 코스 그림 · 장소 한눈에 · 어디쯤(data/place-slides.ts) — 모든 곳이 3~4장. */
export function PlaceGallery({ place, naver = true }: { place: Pick<Place, "id" | "name" | "kind" | "sido" | "city" | "course" | "lat" | "lng">; naver?: boolean }) {
  const slides = placeSlides(place);
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const at = count ? index % count : 0;
  const slide = slides[at];
  const photoCount = slides.filter((item) => item.kind === "photo").length;
  const go = (step: number) => setIndex((value) => (value + step + count) % count);
  return (
    <div className="pl-gal" data-photos={photoCount} data-slides={count} data-kinds={slides.map((item) => item.kind).join(",")}>
      <div className="pl-gal-frame" data-slide={slide?.kind} style={slide ? undefined : kindStyle(kindIconOf(place.kind))}>
        {slide ? <SlideView slide={slide} place={place} /> : <KindArt place={place} size={64} />}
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
              aria-label={item.kind === "photo" ? `사진 ${n + 1}` : `${SLIDE_LABEL[item.kind]} (${n + 1})`} onClick={() => setIndex(n)}>
              <SlidePick slide={item} place={place} />
            </button>
          ))}
        </div>
      )}
      {slide?.kind === "photo" && <a className="pl-gal-credit" href={slide.photo.page} target="_blank" rel="noopener">{photoCredit(slide.photo)}</a>}
      {slide?.kind === "course" && <A className="pl-gal-credit" href="/places/photo-credits/#courses">{slideCredit(slide)}</A>}
      {(slide?.kind === "info" || slide?.kind === "where") && <span className="pl-gal-credit">{slideCredit(slide)}</span>}
      {naver && <NaverPhotosLink place={place} />}
    </div>
  );
}

type TilePlace = Pick<Place, "id" | "name" | "kind" | "sido" | "city" | "course" | "lat" | "lng">;

/** 코스 선 그림(SVG): 따뜻한 바탕 · 코랄 선 · 출발(초록)·끝(남색) 점, 한 바퀴면 출발·도착 한 점. */
function CourseLine({ course, w, h, pad, dots = true }: { course: PlaceCourse; w: number; h: number; pad: number; dots?: boolean }) {
  const line = projectCourse(course, w, h, pad);
  const r = Math.max(2.5, Math.min(w, h) / 32);
  return (
    <svg className="pl-cline" viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path className="pl-cline-under" d={line.d} style={{ strokeWidth: r * 2.2 }} />
      <path className="pl-cline-path" d={line.d} style={{ strokeWidth: r * 1.1 }} />
      {dots && !line.loop && <circle className="pl-cline-end" cx={line.end[0]} cy={line.end[1]} r={r * 1.5} />}
      {dots && <circle className={line.loop ? "pl-cline-loop" : "pl-cline-start"} cx={line.start[0]} cy={line.start[1]} r={r * 1.5} />}
    </svg>
  );
}

/** 시·도 경계 위 그 장소 자리(어디쯤). */
function WhereMap({ place, pin = true }: { place: TilePlace; pin?: boolean }) {
  const [x, y] = koreaPoint(place.lat, place.lng);
  return (
    <svg className="pl-where-map" viewBox={`0 0 ${KOREA_BOX[0]} ${KOREA_BOX[1]}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {KOREA_SIDO.map((sido) => <path key={sido.name} d={sido.d} data-on={sido.name === place.sido || undefined} />)}
      {pin && <><circle className="pl-where-halo" cx={x} cy={y} r={22} /><circle className="pl-where-pin" cx={x} cy={y} r={9} /></>}
    </svg>
  );
}

function SlideView({ slide, place }: { slide: PlaceSlide; place: TilePlace }) {
  if (slide.kind === "photo") {
    const { photo } = slide;
    return <img key={photo.src} src={photo.src} width={photo.w} height={photo.h} alt={`${place.name} 사진`} loading="lazy" decoding="async" data-fit={photo.fit} />;
  }
  if (slide.kind === "course") {
    return (
      <div className="pl-tile pl-tile--course" role="img" aria-label={`${place.name} 코스 그림 ${courseText(slide.course)} (로봄이 그린 그림, 사진 아님)`}>
        <CourseLine course={slide.course} w={320} h={200} pad={30} />
        <span className="pl-tile-tag">코스 그림</span>
        <span className="pl-tile-chip num">코스 {courseText(slide.course)}</span>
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
          {placeGlance(place).map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
        </dl>
      </div>
    );
  }
  return (
    <div className="pl-tile pl-tile--where">
      <span className="pl-tile-tag">어디쯤</span>
      <p className="pl-where-text"><b>{place.sido}</b><span>{place.city}</span></p>
      <div className="pl-where-box"><WhereMap place={place} /></div>
    </div>
  );
}

function SlidePick({ slide, place }: { slide: PlaceSlide; place: TilePlace }) {
  if (slide.kind === "photo") return <img src={slide.photo.thumb ?? slide.photo.src} width={76} height={76} alt="" loading="lazy" decoding="async" data-fit={slide.photo.fit} />;
  if (slide.kind === "course") return <span className="pl-pick-tile pl-pick-tile--course"><CourseLine course={slide.course} w={120} h={90} pad={14} dots={false} /></span>;
  if (slide.kind === "info") return <span className="pl-pick-tile pl-pick-tile--info" style={kindStyle(kindIconOf(place.kind))}><KindArt place={place} size={26} /></span>;
  return <span className="pl-pick-tile pl-pick-tile--where"><WhereMap place={place} pin /></span>;
}
