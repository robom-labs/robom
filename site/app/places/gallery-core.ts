// 장소 큰 그림 줄의 자료(진짜 사진 → 모자라면 코스 그림 · 장소 한눈에 · 어디쯤, data/place-slides.ts)를 한 곳의 몫만 만든다.
// 이 파일은 자료 파일을 부르지 않는다: 사진 · 행정동은 부르는 쪽이 넘긴다 — 서버 쪽(코스 상세 · 시·도 쪽)은 gallery-data.ts(원본 전체),
// 찾기 화면의 고른 코스 칸(PlacePanel, 늦게 받음)은 고른 곳의 시·도 몫만 받은 값(data/place-panel.ts, v2 6+7 2차).
import { photoCredit } from "@/data/place-photo-credit";
import { koreaPoint, placeGlance, placeSlides, projectCourse, slideCredit, SLIDE_LABEL, type ProjectedCourse, type SlideCourse, type SlidePhoto } from "@/data/place-slides";
import type { Place } from "@/data/places";
import { thinPath } from "./card-types";

export type GallerySlide =
  | { kind: "photo"; photo: Pick<SlidePhoto, "src" | "w" | "h" | "thumb" | "page" | "fit">; credit: string }
  | { kind: "course"; len: { km: number; loop: boolean }; big: ProjectedCourse; pick: ProjectedCourse; credit: string; label: string }
  | { kind: "info"; rows: { label: string; value: string }[]; credit: string; label: string }
  | { kind: "where"; point: [number, number]; credit: string; label: string };

export type GalleryPlace = Pick<Place, "id" | "name" | "kind" | "sido" | "city" | "course" | "lat" | "lng">;

/** 그 곳의 큰 그림 줄(3~4장). 화면 부품 PlaceGallery 에 그대로 넘긴다. course = 그 곳 코스 선(없으면 null), photos = 그 곳 사진, area = 행정동. */
export function gallerySlidesOf(place: GalleryPlace, course: SlideCourse | null, photos: readonly SlidePhoto[], area: string | undefined): GallerySlide[] {
  return placeSlides(photos, course).map((slide): GallerySlide => {
    if (slide.kind === "photo") {
      const { src, w, h, thumb, page, fit } = slide.photo;
      return { kind: "photo", photo: { src, w, h, thumb, page, ...(fit ? { fit } : {}) }, credit: photoCredit(slide.photo) };
    }
    if (slide.kind === "course") {
      const path = thinPath(slide.course.path, 120);
      const course = { path, loop: slide.course.loop };
      return { kind: "course", len: { km: slide.course.km, loop: slide.course.loop }, big: projectCourse(course, 320, 200, 30), pick: projectCourse(course, 120, 90, 14), credit: slideCredit(slide), label: SLIDE_LABEL.course };
    }
    if (slide.kind === "info") return { kind: "info", rows: placeGlance(place, course, area), credit: slideCredit(slide), label: SLIDE_LABEL.info };
    return { kind: "where", point: koreaPoint(place.lat, place.lng), credit: slideCredit(slide), label: SLIDE_LABEL.where };
  });
}
