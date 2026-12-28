// 코스 쪽의 대표 그림(공유, 검색 결과). 그 코스의 사진 가운데 출처 표시만으로 쓸 수 있는 것만 고른다(공공누리 1유형, CC0, 퍼블릭 도메인).
// 카카오톡이 webp 를 못 읽는 일이 있어 scripts/build-place-share.mjs 가 구울 때 같은 사진을 jpg 로 바꿔 둔다.
import data from "@/data/place-photos.json" with { type: "json" };
import { placeSharePhoto } from "./place-share-pick.mjs";

export function placeShareImage(id: string, name: string) {
  const photo = placeSharePhoto((data.photos as Record<string, { src: string; w: number; h: number; license: string }[]>)[id]);
  return photo ? { url: `/places/share/${id}.jpg`, width: photo.w, height: photo.h, alt: `${name} 러닝 코스` } : null;
}
