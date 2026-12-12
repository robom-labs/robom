// 장소 칸 큰 그림 줄(MASTER_PLAN §15-21): 258곳 모두 같은 모양 — 3~4장, 16:10, 1/n.
// 진짜 사진이 먼저. 사진이 3장이 안 되는 곳은 빈자리를 로봄이 진짜 자료로 그린 그림으로 채운다(사진인 척하지 않고 그림이라고 적는다):
//   ① 코스 그림 — 그 장소의 코스 선(OpenStreetMap·두루누비, data/places-courses.json)을 그대로 그린 선 · 출발·도착 점 · "코스 4.2km · 한 바퀴"
//   ② 장소 한눈에 — 종류 · 지역(행정동) · 코스 길이 · 시설(트랙 레인 등)을 정리한 카드
//   ③ 어디쯤 — 시·도 경계 지도(통계청 SGIS) 위 그 장소 자리
// 실내 트랙은 코스 선이 없어 ①을 건너뛴다. AI로 만든 사진·지어낸 그림은 넣지 않는다.
// 이 파일은 자료 파일(사진 출처 · 안내)을 부르지 않는다 — 사진과 행정동은 부르는 쪽이 넘긴다(서버는 원본, 찾기 화면은 시·도 몫, v2 6+7 2차).
import koreaMap from "./korea-map.json";
import type { Place } from "./places";
import type { PlacePhoto } from "./place-photo-credit";
import { courseText, type CourseOrigin } from "./course-credits";

/** 그림에 쓰는 코스 선(서버는 places-courses, 찾기 화면은 받은 시·도 선 — 이 파일은 선 자료 묶음을 부르지 않는다). */
export type SlideCourse = { path: readonly (readonly [number, number])[]; km: number; loop: boolean; origin: CourseOrigin };

/** 그림 줄에 쓰는 사진 칸(출처 글까지). */
export type SlidePhoto = Pick<PlacePhoto, "src" | "w" | "h" | "thumb" | "page" | "fit" | "author" | "license" | "source">;

export type PlaceSlide =
  | { kind: "photo"; photo: SlidePhoto }
  | { kind: "course"; course: SlideCourse }
  | { kind: "info" }
  | { kind: "where" };

export const SLIDES_MIN = 3;
export const SLIDES_MAX = 4;

/** 그림 이름(작은 그림 단추·화면 읽기 프로그램). */
export const SLIDE_LABEL: Record<Exclude<PlaceSlide["kind"], "photo">, string> = {
  course: "코스 그림",
  info: "장소 한눈에",
  where: "어디쯤",
};

/** 큰 그림 줄: 진짜 사진(최대 4장) → 모자라면 코스 그림 → 장소 한눈에 → 어디쯤, 3장이 될 때까지. */
export function placeSlides(photos: readonly SlidePhoto[], course: SlideCourse | null): PlaceSlide[] {
  const slides: PlaceSlide[] = photos.slice(0, SLIDES_MAX).map((photo) => ({ kind: "photo", photo }));
  if (slides.length >= SLIDES_MIN) return slides;
  if (course) slides.push({ kind: "course", course });
  for (const kind of ["info", "where"] as const) if (slides.length < SLIDES_MIN) slides.push({ kind });
  return slides;
}

/** 그림 아래 출처 한 줄. */
export function slideCredit(slide: Exclude<PlaceSlide, { kind: "photo" }>) {
  if (slide.kind === "course") return `로봄이 그린 코스 그림 · 지도 자료 ${slide.course.origin === "durunubi" ? "두루누비(한국관광공사)" : "OpenStreetMap"}`;
  if (slide.kind === "info") return "로봄이 정리한 장소 한눈에 · 사진 아님";
  return "로봄이 그린 위치 그림 · 시·도 경계 통계청 SGIS(CC BY 4.0)";
}

export type ProjectedCourse = { d: string; start: [number, number]; end: [number, number]; loop: boolean };

/** 코스 선을 w×h 틀 안에 맞춰 그린다(위가 북쪽, 가로·세로 같은 비율 — 모양을 바꾸지 않는다). */
export function projectCourse(course: Pick<SlideCourse, "path" | "loop">, w: number, h: number, pad: number): ProjectedCourse {
  const lat0 = course.path.reduce((sum, [lat]) => sum + lat, 0) / course.path.length;
  const kx = Math.cos((lat0 * Math.PI) / 180);
  const pts = course.path.map(([lat, lng]) => [lng * kx, -lat] as const);
  const xs = pts.map(([x]) => x);
  const ys = pts.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((w - 2 * pad) / Math.max(x1 - x0, 1e-9), (h - 2 * pad) / Math.max(y1 - y0, 1e-9));
  const ox = (w - (x1 - x0) * scale) / 2;
  const oy = (h - (y1 - y0) * scale) / 2;
  const xy = pts.map(([x, y]) => [+(ox + (x - x0) * scale).toFixed(1), +(oy + (y - y0) * scale).toFixed(1)] as [number, number]);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("") + (course.loop ? "Z" : "");
  return { d, start: xy[0], end: xy[xy.length - 1], loop: course.loop };
}

/** 장소 한눈에 카드의 줄(짧은 사실만 — 긴 안내는 아래 안내 칸에). */
export function placeGlance(place: Pick<Place, "kind" | "sido" | "city" | "course">, course: Pick<SlideCourse, "km" | "loop"> | null, area: string | undefined) {
  const rows: { label: string; value: string }[] = [
    { label: "지역", value: area && area.length <= 16 ? area : `${place.sido} ${place.city}` },
    { label: "코스", value: course ? courseText(course) : "실내 트랙" },
  ];
  if (place.course && place.course.length <= 14) rows.push({ label: "시설", value: place.course });
  return rows;
}

const { kx, ox, ky, oy } = koreaMap.projection;
/** 어디쯤 그림: 시·도 경계(400×520 틀) + 그 장소 자리. */
export const KOREA_BOX = koreaMap.box as [number, number];
export const KOREA_SIDO = koreaMap.sido as { name: string; d: string }[];
export function koreaPoint(lat: number, lng: number): [number, number] {
  return [+(lng * kx + ox).toFixed(1), +(lat * ky + oy).toFixed(1)];
}
