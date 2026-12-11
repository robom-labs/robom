// 화면 쪽에서 장소 코스 선 받기(v2 6+7 1차, 2-1 B-2): 고른 곳의 시·도 선 조각만 받는다(build/place-lines-plugin.ts).
// 선 원본·검수는 data/places-courses.json · places-courses.ts 그대로. 이 파일은 무거운 자료를 부르지 않는다.
// 달리는 방향(direction)은 넣지 않는다: 장소 선은 OSM 길을 이은 선이거나 두루누비 코스에서 장소 둘레만 자른 편도 구간(왕복으로 달림)이라
// 공식 달리는 차례가 없다 → 지도는 선만(화살표 없음). 공식 차례가 생기면 자료에 direction 을 넣고 여기서 넘긴다.
import loaders from "virtual:place-lines";
import { LINE_CREDIT, type CourseOrigin } from "./course-credits";

export { LINE_CREDIT };

export type PlaceLine = {
  path: readonly (readonly [number, number])[];
  km: number;
  loop: boolean;
  origin: CourseOrigin;
  routeName?: string;
};

const asked = new Map<string, Promise<Readonly<Record<string, PlaceLine>>>>();

/** 그 시·도 장소들의 선(한 번만 받는다). 선이 없는 시·도면 빈 묶음. */
export function loadSidoLines(sido: string): Promise<Readonly<Record<string, PlaceLine>>> {
  const load = loaders[sido];
  if (!load) return Promise.resolve({});
  let pending = asked.get(sido);
  if (!pending) {
    pending = load().then((module) => module.default);
    pending.catch(() => asked.delete(sido));
    asked.set(sido, pending);
  }
  return pending;
}
