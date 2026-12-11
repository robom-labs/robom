// 코스 칸 · 장소 안내 — 서버 쪽(코스 상세)에서 그리면 화면 스크립트 없이 HTML 로만 나간다(대개편 6+7 1단계: 코스 선·안내 자료를 쪽 스크립트에 싣지 않기).
// 이 파일의 PlaceInfoList 는 안내 원본 전체(place-info.json)를 부르므로 서버 쪽에서만 쓴다. 찾기 화면의 고른 코스 칸(PlacePanel, 늦게 받음)은
// course-box.tsx · place-info-view.tsx 를 바로 부르고 안내는 시·도 몫만 받는다(v2 6+7 2차).
import { PLACE_INFO_META, placeFacts, placeInfo } from "@/data/place-info";
import type { Place } from "@/data/places";
import { PlaceInfoView } from "./place-info-view";

export { CourseBox } from "./course-box";
export { factParts } from "./place-info-view";

/** 장소 안내(원본 전체에서 그 곳 값). */
export function PlaceInfoList({ place }: { place: Pick<Place, "id" | "name" | "sido" | "city" | "fee" | "hours"> }) {
  return <PlaceInfoView place={place} info={placeInfo(place.id)} facts={placeFacts(place)} meta={PLACE_INFO_META} />;
}
