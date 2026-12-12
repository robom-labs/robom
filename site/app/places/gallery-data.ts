// 장소 큰 그림 줄의 자료(진짜 사진 → 모자라면 코스 그림 · 장소 한눈에 · 어디쯤, data/place-slides.ts)를 한 곳의 몫만 만든다.
// 서버 쪽(코스 상세·시·도 쪽)에서 부르면 그 곳 그림 자료만 쪽에 실리고, 사진 출처 전체(place-photos)는 화면 스크립트에 싣지 않는다(대개편 6+7 1단계).
// 사진·안내는 부르는 쪽이 넘긴다(서버는 전체 자료, 찾기 화면은 그 시·도 조각 — 이 파일은 자료 묶음을 부르지 않는다).
// 찾기 화면은 고른 코스 칸(PlacePanel, 늦게 받음)이 이 파일을 부른다.
import { photoCredit, type PlacePhoto } from "@/data/photo-credit";
import { koreaPoint, placeGlance, placeSlides, projectCourse, slideCredit, SLIDE_LABEL, type ProjectedCourse, type SlideCourse } from "@/data/place-slides";
import type { Place } from "@/data/places";
import { thinPath } from "./card-types";

export type GallerySlide =
  | { kind: "photo"; photo: Pick<PlacePhoto, "src" | "w" | "h" | "thumb" | "page" | "fit">; credit: string }
  | { kind: "course"; len: { km: number; loop: boolean }; big: ProjectedCourse; pick: ProjectedCourse; credit: string; label: string }
  | { kind: "info"; rows: { label: string; value: string }[]; credit: string; label: string }
  | { kind: "where"; point: [number, number]; credit: string; label: string };

export type GalleryPlace = Pick<Place, "id" | "name" | "kind" | "sido" | "city" | "course" | "lat" | "lng">;

/** 그 곳의 큰 그림 줄(3~4장). 화면 부품 PlaceGallery 에 그대로 넘긴다. course = 그 곳 코스 선(없으면 null), photos = 그 곳 사진, area = 그 곳 안내의 행정동. */
export function gallerySlides(place: GalleryPlace, course: SlideCourse | null, photos: readonly PlacePhoto[], area: string | undefined): GallerySlide[] {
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
