// 러닝 코스 찾기 화면(/places/)의 카드 자료를 서버(빌드)에서 한 번 만든다(대개편 6+7 1단계: 사진·코스 선 자료는 보일 때만 받기).
// 코스 선(places-courses 648KB)·사진 출처(place-photos 910KB)·안내(place-info 298KB)를 화면 스크립트에 싣지 않고,
// 카드에 쓰는 짧은 값(길이·한 줄 설명·작은 사진·편의 점)만 쪽 HTML 에 넣는다. 이 파일은 서버 쪽(page.tsx)에서만 부른다.
import { amenitiesOf } from "@/data/place-info";
import { placePhotos } from "@/data/place-photos";
import { projectCourse } from "@/data/place-slides";
import { LENGTH_FILTERS, placeRunKm, placeSummary } from "@/data/place-summary";
import { COURSE_CREDIT, DURUNUBI_CREDIT, placeCourse, placeCourseCard } from "@/data/places-courses";
import type { Place } from "@/data/places";
import { thinPath, type CourseLen, type PlaceCardData, type PlaceThumbData } from "./card-types";

/** 목록 작은 사진: 사진 첫 장(160px) · 없으면 코스 그림(76px 틀에 맞춘 선) · 둘 다 없으면 종류 그림(null). */
export function thumbOf(place: Pick<Place, "id">): PlaceThumbData {
  const photo = placePhotos(place.id)[0];
  if (photo?.thumb) return { kind: "photo", src: photo.thumb, ...(photo.fit ? { fit: photo.fit } : {}) };
  const course = placeCourse(place.id);
  if (!course) return null;
  const line = projectCourse({ path: thinPath(course.path, 48), loop: course.loop }, 76, 76, 12);
  return { kind: "course", d: line.d, start: line.start, end: line.end, loop: line.loop };
}

/** 코스 길이(숫자만 — 글은 화면에서 단위 설정에 맞춰 만든다). */
export function lenOf(place: Pick<Place, "id" | "kind" | "course">): CourseLen {
  const course = placeCourse(place.id);
  if (course) return { km: course.km, loop: course.loop, ...(course.open ? { open: true } : {}) };
  return null;
}

export function placeCardData(place: Place): PlaceCardData {
  const card = placeCourseCard(place);
  const run = placeRunKm(place);
  const course = placeCourse(place.id);
  const amen = amenitiesOf(place);
  return {
    len: lenOf(place),
    say: placeSummary(place),
    band: run === null ? null : LENGTH_FILTERS.find((item) => item.test(run))?.id ?? null,
    line: Boolean(course),
    indoor: card?.kind === "indoor" ? card.text : null,
    ...(amen ? { amen } : {}),
    thumb: thumbOf(place),
    ...(course ? { art: projectCourse({ path: thinPath(course.path, 24), loop: course.loop }, 96, 64, 10) } : {}),
  };
}

/** 찾기 화면 전체: 곳마다 카드 자료 + 길이 칩 이름 + 코스 선 출처 한 줄. */
export function placesBrowserData(places: readonly Place[]) {
  return {
    cards: Object.fromEntries(places.map((place) => [place.id, placeCardData(place)])) as Record<string, PlaceCardData>,
    lengths: LENGTH_FILTERS.map(({ id, label }) => ({ id, label })),
    courseCredit: `${COURSE_CREDIT}(ODbL), ${DURUNUBI_CREDIT}`,
  };
}
