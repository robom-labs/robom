// 장소 사진과 출처(대개편 0-B 에서 data/places.ts 에서 떼어 냄). 사진 출처 목록이 커서(원본 788KB, 묶음 347KB)
// 장소 목록·거리만 쓰는 화면(오늘·모임·알림 종 등)에는 싣지 않는다. 사진을 그리는 화면만 이 파일을 부른다.
import photosRaw from "./place-photos.json";
import type { PlacePhoto } from "./place-photo-credit";

// ── 장소 사진(§15-21): 258곳 모두 3~4장. 라이선스가 분명한 사진만 — 위키미디어 공용(CC0·퍼블릭 도메인·CC BY·CC BY-SA),
// 한국관광공사 관광정보·관광사진(공공누리 제1유형, 제3유형은 자르지 않고 크기만 줄임), Flickr(CC0·CC BY·CC BY-SA, Openverse로 찾음).
// 원본 기록은 data/place-photos.json, 파일은 public/places/photos/(가로 800px webp + 사진마다 160px 작은 사진).
// 사람이 한 장씩 보고 고름(robom-site-work/place-photos/CHECK_NOTES.md · REPORT.md). 네이버·카카오·구글 사진은 쓰지 않는다.
// 사진마다 지은이·라이선스·원본 주소를 같이 보여 준다(/places/photo-credits/).
export { PHOTO_LICENSES, PHOTO_SOURCES, PHOTO_SOURCE_NAME, photoCredit, photoLicenseText } from "./place-photo-credit";
export type { PhotoLicense, PhotoSource, PlacePhoto } from "./place-photo-credit";

const photoData = photosRaw as { source: string; checkedAt: string; photos: Record<string, PlacePhoto[]> };
export const PLACE_PHOTOS: Readonly<Record<string, readonly PlacePhoto[]>> = photoData.photos;
export const PLACE_PHOTOS_CHECKED_AT = photoData.checkedAt;
const NO_PHOTOS: readonly PlacePhoto[] = [];

/** 그 장소의 사진(첫 장 = 달리는 곳이 가장 넓게 보이는 사진). 없으면 빈 목록. */
export function placePhotos(id: string): readonly PlacePhoto[] {
  return PLACE_PHOTOS[id] ?? NO_PHOTOS;
}
