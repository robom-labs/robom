// 장소의 한 바퀴 코스 선(네이버 지도 위 폴리라인). [위도, 경도] 순서.
// 직접 따라 그려 확인한 선만 싣는다. 지어낸 선이나 다른 서비스의 코스를 베낀 선은 넣지 않는다(24판 §13·§14: OSM 위에 우리가 그린 선, ODbL 표시).
// 아직 확인한 선이 없어 비어 있다. 선이 있는 장소를 고르면 지도에 코스가 그려진다.
export type PlaceCourse = { path: readonly (readonly [number, number])[]; source: string };

export const PLACE_COURSES: Readonly<Record<string, PlaceCourse>> = {};

export function placeCourse(id: string): PlaceCourse | null {
  return PLACE_COURSES[id] ?? null;
}
