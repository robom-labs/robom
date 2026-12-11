// 서버 쪽(코스 상세 · 시·도 쪽) 큰 그림 줄: 원본 사진 · 안내에서 그 곳 몫을 골라 gallery-core.ts 로 만든다(그 곳 그림 자료만 쪽에 실린다).
// 찾기 화면의 고른 코스 칸은 이 파일을 부르지 않는다(사진 출처 전체를 싣지 않게 — gallery-core.ts + 시·도 몫, v2 6+7 2차).
import { placeInfo } from "@/data/place-info";
import { placePhotos } from "@/data/place-photos";
import type { SlideCourse } from "@/data/place-slides";
import { gallerySlidesOf, type GalleryPlace, type GallerySlide } from "./gallery-core";

export type { GalleryPlace, GallerySlide } from "./gallery-core";

/** 그 곳의 큰 그림 줄(3~4장). course = 그 곳 코스 선(없으면 null). */
export function gallerySlides(place: GalleryPlace, course: SlideCourse | null): GallerySlide[] {
  return gallerySlidesOf(place, course, placePhotos(place.id), placeInfo(place.id).area);
}
