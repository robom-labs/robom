/** 대표 그림으로 쓸 사진 하나(화면과 굽는 스크립트가 같이 쓴다). 가로가 세로의 3배를 넘거나 작은 사진은 네이버가 쓰지 않는다. */
const FREE = new Set(["KOGL Type 1", "CC0 1.0", "Public Domain"]);
export function placeSharePhoto(photos) {
  return (photos ?? []).find((photo) => FREE.has(photo.license) && photo.w >= 400 && photo.h >= 200 && photo.w / photo.h <= 3 && photo.h / photo.w <= 1.5) ?? null;
}
