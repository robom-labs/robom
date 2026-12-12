// 장소 사진과 출처(대개편 0-B 에서 data/places.ts 에서 떼어 냄). 사진 출처 목록이 커서(원본 788KB, 묶음 347KB)
// 장소 목록·거리만 쓰는 화면(오늘·모임·알림 종 등)에는 싣지 않는다. 사진을 그리는 화면만 이 파일을 부른다.
import photosRaw from "./place-photos.json";
import type { PlacePhoto } from "./photo-credit";

export * from "./photo-credit";

const photoData = photosRaw as { source: string; checkedAt: string; photos: Record<string, PlacePhoto[]> };
export const PLACE_PHOTOS: Readonly<Record<string, readonly PlacePhoto[]>> = photoData.photos;
export const PLACE_PHOTOS_CHECKED_AT = photoData.checkedAt;
const NO_PHOTOS: readonly PlacePhoto[] = [];

/** 그 장소의 사진(첫 장 = 달리는 곳이 가장 넓게 보이는 사진). 없으면 빈 목록. */
export function placePhotos(id: string): readonly PlacePhoto[] {
  return PLACE_PHOTOS[id] ?? NO_PHOTOS;
}

