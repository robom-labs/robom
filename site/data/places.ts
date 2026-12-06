// 달리기 좋은 장소(진짜 공공 장소만). 원본은 data/places.json. 후기·별점은 아직 없으므로 숫자를 지어내지 않는다.
import raw from "./places.json";
import type { SidoName } from "./regions";

export const PLACE_KINDS = ["강변", "공원", "호수", "해변", "숲길", "둘레길", "언덕", "운동장"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export type Place = {
  id: string;
  name: string;
  kind: PlaceKind;
  sido: SidoName;
  city: string;
  lat: number;
  lng: number;
  /** 알려진 코스 길이(대략). 모르면 null. */
  course: string | null;
};

const data = raw as { asOf: string; count: number; places: Place[] };

export const PLACES: readonly Place[] = data.places;
export const PLACES_AS_OF = data.asOf;

export function placesOf(sido: SidoName) {
  return PLACES.filter((place) => place.sido === sido);
}

/** 네이버 지도에서 이 장소를 여는 주소(열쇠 없이 되는 검색 주소). */
export function naverMapUrl(place: Pick<Place, "name" | "sido">) {
  return `https://map.naver.com/p/search/${encodeURIComponent(`${place.sido} ${place.name}`)}`;
}
