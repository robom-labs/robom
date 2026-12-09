// 러닝 코스 카드의 같은 틀(§54): 모든 장소에 "코스 길이" 한 줄과 "한 줄 설명"이 빈칸 없이 있다.
// 글은 지어내지 않고 자료에서 만든다 — 종류(places.json) · 코스 선 길이와 모양(places-courses.json) · 화장실·조명·요금(place-info.json·amenities).
import { placeInfo } from "./place-info";
import { placeCourse } from "./places-courses";
import type { Place, PlaceKind } from "./places";

/** 종류마다 어떤 길인지(종류 뜻 그대로). */
const KIND_SAY: Record<PlaceKind, string> = {
  강변: "강 따라 이어진 길",
  하천: "하천 따라 이어진 천변길",
  공원: "공원 안 산책로",
  호수: "호수 둘레 길",
  해변: "바다 보며 달리는 길",
  숲길: "나무 그늘 숲길",
  둘레길: "둘레길 구간 · 오르내림",
  성곽길: "성곽 따라 오르내리는 길",
  언덕: "오르막 훈련 길",
  운동장: "육상 트랙",
  실내: "실내 트랙 · 비·미세먼지 날",
};

const lengthOf = (km: number) => (km < 1 ? `${Math.round(km * 100) * 10}m` : `${km.toFixed(1)}km`);

/** 한 번 달리는 거리(km): 한 바퀴면 그 길이, 편도 구간이면 왕복. 선이 없으면(실내) null. */
export function placeRunKm(place: Pick<Place, "id">): number | null {
  const course = placeCourse(place.id);
  if (!course) return null;
  return course.loop ? course.km : course.km * 2;
}

/** 카드의 코스 줄: "코스 2.3km · 왕복 4.6km" / "한 바퀴 2.4km" / "트랙 한 바퀴 400m" / "실내 트랙". */
export function placeLengthText(place: Pick<Place, "id" | "kind">): string {
  const course = placeCourse(place.id);
  if (!course) return place.kind === "실내" ? "실내 · 바깥 코스 없음" : "코스 선 준비 중";
  if (course.loop) return `${place.kind === "운동장" ? "트랙 " : ""}한 바퀴 ${lengthOf(course.km)}`;
  return `코스 ${lengthOf(course.km)} · 왕복 ${lengthOf(course.km * 2)}`;
}

/** 공식 안내로 확인한 편의(화장실 300m 안 · 야간 조명 · 유료 · 차 조심)만 붙인다. */
function extras(place: Pick<Place, "id" | "fee" | "sharedRoad" | "amenities">): string[] {
  const info = placeInfo(place.id);
  // 안전 경고가 맨 앞(한 줄 설명은 셋까지만 보여 준다).
  const out: string[] = place.sharedRoad ? ["차와 같이 쓰는 길 조심"] : [];
  const toilet = info.toilet && /^(있음|\d+곳|실내외 \d+곳|옥외 화장실 있음)/.test(info.toilet);
  if (toilet || place.amenities?.toilet || (info.nearToilet && info.nearToilet.meters <= 300)) out.push("화장실 가까움");
  if (place.amenities?.light) out.push("야간 조명");
  const fee = place.fee ?? info.fee;
  if (fee && !/^무료/.test(fee)) out.push("유료");
  return out;
}

/** 한 줄 설명: "하천 따라 이어진 천변길 · 화장실 가까움". 모든 장소에 있다. */
export function placeSummary(place: Pick<Place, "id" | "kind" | "fee" | "sharedRoad" | "amenities">): string {
  return [KIND_SAY[place.kind], ...extras(place)].slice(0, 3).join(" · ");
}

/** 코스 길이 칩(§54). 실내(선 없음)는 길이 칩에 들지 않는다. */
export const LENGTH_FILTERS = [
  { id: "short", label: "3km 미만", test: (km: number) => km < 3 },
  { id: "mid", label: "3~5km", test: (km: number) => km >= 3 && km <= 5 },
  { id: "long", label: "5km 이상", test: (km: number) => km > 5 },
] as const;
export type LengthFilterId = (typeof LENGTH_FILTERS)[number]["id"];

/** 고른 코스 칸의 출처 링크 이름: 공공데이터포털(TourAPI 자료 쪽)이면 그 이름, 아니면 관리 기관 안내. */
export function sourceLinkText(url: string): string {
  return /(^|\.)data\.go\.kr\//.test(url.replace(/^https?:\/\//, "")) ? "한국관광공사 자료(공공데이터포털)" : "관리 기관 안내";
}
