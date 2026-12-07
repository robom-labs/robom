"use client";
/* eslint-disable @next/next/no-img-element -- 정적 내보내기라 이미지 런타임이 없다. 미리 줄인 webp(800px·160px)를 너비·높이와 loading="lazy" 로 그대로 쓴다. */
// 장소 사진(MASTER_PLAN §15-21, 보드 PcPlaces): 258곳 모두 같은 모양 — 목록 카드 왼쪽 작은 사진 · 고른 장소 칸 위 큰 사진(16:10, 1/n · 화살표) ·
// 큰 사진 아래 작은 사진 줄(누르면 그 사진) · 출처 한 줄(원본 쪽 링크) · 바로 아래 "네이버 지도에서 사진·리뷰 보기".
// 사진이 없으면(자료가 빠졌을 때만) 같은 자리에 종류 그림. 공공누리 제3유형(변경 금지) 사진은 자르지 않고 통째로 보인다(data-fit="contain").
// 그림은 늦게 불러오고(loading="lazy") 너비·높이를 적어 자리가 밀리지 않게 한다. 사진이 글자를 덮지 않는다(1/n·화살표는 사진 위 단추).
import { useState } from "react";
import { IconChevronLeft, IconChevronRight, IconExternal } from "@/components/icons";
import { naverPhotosUrl, photoCredit, placePhotos, type Place } from "@/data/places";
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

/** 목록 카드 왼쪽 작은 사진(76px 정사각). 사진이 없으면 종류 그림. */
export function PlaceThumb({ place }: { place: Pick<Place, "id" | "name" | "kind"> }) {
  const photo = placePhotos(place.id)[0];
  if (photo?.thumb) {
    return <img className="pl-thumb" src={photo.thumb} width={76} height={76} alt={`${place.name} 사진`} loading="lazy" decoding="async" data-fit={photo.fit} />;
  }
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

/** 큰 사진 한 장(16:10) + 여러 장이면 1/n · 이전·다음 · 작은 사진 줄 + 출처 한 줄 + (naver 면) 네이버 지도 버튼. */
export function PlaceGallery({ place, naver = true }: { place: Pick<Place, "id" | "name" | "kind">; naver?: boolean }) {
  const photos = placePhotos(place.id);
  const [index, setIndex] = useState(0);
  const count = photos.length;
  const photo = count ? photos[index % count] : null;
  const go = (step: number) => setIndex((value) => (value + step + count) % count);
  return (
    <div className="pl-gal" data-photos={count}>
      <div className="pl-gal-frame" style={photo ? undefined : kindStyle(kindIconOf(place.kind))}>
        {photo
          ? <img key={photo.src} src={photo.src} width={photo.w} height={photo.h} alt={`${place.name} 사진`} loading="lazy" decoding="async" data-fit={photo.fit} />
          : <KindArt place={place} size={64} />}
        {count > 1 && (
          <>
            <span className="pl-gal-count num" aria-live="polite"><span className="sr-only">사진 </span>{index + 1} / {count}</span>
            <button type="button" className="pl-gal-arrow" data-dir="prev" onClick={() => go(-1)} aria-label="이전 사진" title="이전 사진"><IconChevronLeft size={18} /></button>
            <button type="button" className="pl-gal-arrow" data-dir="next" onClick={() => go(1)} aria-label="다음 사진" title="다음 사진"><IconChevronRight size={18} /></button>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="pl-gal-strip" role="group" aria-label={`${place.name} 사진 고르기`}>
          {photos.map((item, at) => (
            <button key={item.src} type="button" className="pl-gal-pick" aria-pressed={at === index % count} aria-label={`사진 ${at + 1}`} onClick={() => setIndex(at)}>
              <img src={item.thumb ?? item.src} width={76} height={76} alt="" loading="lazy" decoding="async" data-fit={item.fit} />
            </button>
          ))}
        </div>
      )}
      {photo && <a className="pl-gal-credit" href={photo.page} target="_blank" rel="noopener">{photoCredit(photo)}</a>}
      {naver && <NaverPhotosLink place={place} />}
    </div>
  );
}
