// 달리기 좋은 장소(진짜 공공 장소만). 원본은 data/places.json. 후기·별점은 아직 없으므로 숫자를 지어내지 않는다.
import raw from "./places.json";
import type { SidoName } from "./regions";

/** 실내 = 공공 실내 트랙. 겨울에만 덮는 비닐하우스 트랙은 운영 기간(indoorSeason) 안에만 실내, 밖에는 운동장(placeKindOn). */
/** 강변 = 한강·낙동강 같은 큰 강, 하천 = ○○천 천변길, 성곽길 = 한양도성·산성 성곽 따라 난 길(REVISION §54). */
export const PLACE_KINDS = ["강변", "하천", "공원", "호수", "해변", "숲길", "둘레길", "성곽길", "언덕", "운동장", "실내"] as const;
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
  /** 이용 요금(공식 안내 그대로, 예: "무료"). 확인 안 됐으면 없음. */
  fee?: string;
  /** 개방 시간(공식 안내 그대로). */
  hours?: string;
  /** 철 따라 실내(겨울 비닐하우스 트랙 등): 이 기간(한국 날짜, 양 끝 포함) 안에만 kind 가 실내, 밖에서는 운동장. */
  indoorSeason?: { from: string; to: string };
  /** 차와 같이 쓰는 길(순환도로 등) → 카드에 "차와 같이 쓰는 길 · 조심". */
  sharedRoad?: boolean;
  /** 이 장소를 공식 출처로 확인한 날(없으면 자료 전체 기준일 PLACES_AS_OF). */
  checkedAt?: string;
  /** 확인한 공식 안내 주소. */
  sourceUrl?: string;
  /** 공식 안내에서 확인한 편의 시설만(화장실·급수대·야간 조명). 모르면 없음 — 지어내지 않는다. 지도 "지도에 더 보기" 층이 쓴다. */
  amenities?: { toilet?: boolean; water?: boolean; light?: boolean };
};

const data = raw as { asOf: string; count: number; places: Place[] };

export const PLACES: readonly Place[] = data.places;
export const PLACES_AS_OF = data.asOf;

/** 그날(한국 날짜 YYYY-MM-DD)의 종류. 철 따라 실내인 곳은 기간 밖이면 운동장. */
export function placeKindOn(place: Pick<Place, "kind" | "indoorSeason">, today: string): PlaceKind {
  if (place.kind !== "실내" || !place.indoorSeason) return place.kind;
  return today >= place.indoorSeason.from && today <= place.indoorSeason.to ? "실내" : "운동장";
}

/** 그날 기준 종류로 바꾼 목록(화면은 이것을 쓴다). */
export function placesOn(today: string, list: readonly Place[] = PLACES): Place[] {
  return list.map((place) => {
    const kind = placeKindOn(place, today);
    return kind === place.kind ? place : { ...place, kind };
  });
}

/** 장소 확인 날짜(없으면 자료 전체 기준일). */
/** 지역 한 줄: "부산 수영구", 시·도와 시 이름이 같으면(세종시) 한 번만. 서버·브라우저 같이 쓴다. */
export function placeArea(place: Pick<Place, "sido" | "city">) {
  return place.sido === place.city.replace(/시$/, "") ? place.city : `${place.sido} ${place.city}`;
}

export function placeCheckedAt(place: Pick<Place, "checkedAt">) {
  return place.checkedAt ?? PLACES_AS_OF;
}

export function placesOf(sido: SidoName) {
  return PLACES.filter((place) => place.sido === sido);
}

/** 네이버 지도에서 이 장소를 여는 주소(열쇠 없이 되는 검색 주소). */
export function naverMapUrl(place: Pick<Place, "name" | "sido">) {
  return `https://map.naver.com/p/search/${encodeURIComponent(`${place.sido} ${place.name}`)}`;
}

/**
 * "네이버 지도에서 사진·리뷰 보기"(MASTER_PLAN §15-21): 네이버 사진은 복사해 오지 않고 그 장소 검색으로 바로 보낸다.
 * 긁어 오기·네이버 사진 API 없음 — 그냥 링크.
 */
export function naverPhotosUrl(place: Pick<Place, "name">) {
  return `https://map.naver.com/p/search/${encodeURIComponent(place.name)}`;
}

// 장소 사진·출처는 data/place-photos.ts(사진이 필요한 화면만 받음 · 대개편 0-B: 모든 쪽에 실리던 347KB 떼기).
