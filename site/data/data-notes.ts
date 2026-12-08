// 설정 › 자료 안내(REVISION §56, 12/8 밤 피리님): 화면마다 아래에 있던 출처·기준일 작은 글씨를 한 곳에 모은다.
// 각 화면 세션(§53 대회 · §54 러닝 코스 · §55 모임 · §47 날씨)이 화면에서 지운 줄은
// robom-site-work/NIGHT_UPGRADE_2026-12-08.md 맨 아래 "자료 안내 모음"에 적고, 여기에 한 줄씩 옮긴다.
// 사진·지도 저작권처럼 법으로 그 자리에 있어야 하는 표시는 화면에도 작게 남는다(여기는 모아 보기).
import { PLACE_INFO_CREDIT, PLACE_INFO_AS_OF } from "./place-info";
import { PLACES_AS_OF } from "./places";
import { RACES_AS_OF } from "./races";

export type DataNote = { what: string; source: string; asOf?: string; link?: { href: string; label: string } };
export type DataNoteGroup = { key: string; title: string; notes: readonly DataNote[] };

export const DATA_NOTES: readonly DataNoteGroup[] = [
  {
    key: "weather",
    title: "날씨",
    notes: [
      { what: "지금 날씨 · 시간별 예보 · 비 소식 · 러닝 점수", source: "기상청 단기예보·초단기예보(공공데이터포털) · 매시간 받음" },
      { what: "4~10일 뒤 비 확률", source: "기상청 중기예보(공공데이터포털)" },
    ],
  },
  {
    key: "races",
    title: "대회",
    notes: [
      { what: "대회 날짜 · 종목 · 참가비 · 접수 일정", source: "각 대회 공식 사이트에서 확인한 것 · 3시간마다 다시 확인 · 바뀔 수 있으니 신청 전 공식 사이트에서 꼭 다시 확인", asOf: RACES_AS_OF },
      { what: "대회 출발 시각 날씨", source: "기상청 단기예보" },
      { what: "지난 5년 같은 날 날씨", source: "기상청 지상관측(ASOS) · 공공누리 제1유형" },
    ],
  },
  {
    key: "places",
    title: "러닝 코스",
    notes: [
      { what: "러닝 코스 목록 · 요금 · 여는 시간", source: "관리 기관 공식 안내", asOf: PLACES_AS_OF },
      { what: "장소 안내(주소·전화·쉬는 날)", source: `${PLACE_INFO_CREDIT.text} · ${PLACE_INFO_CREDIT.license}`, asOf: PLACE_INFO_AS_OF },
      { what: "지도 위 코스 선", source: "© OpenStreetMap 기여자(ODbL) · 한국관광공사 두루누비" },
      { what: "거리 · 코스 길이", source: "곧게 잰 대략 · 후기·별점은 준비 중" },
      { what: "장소 사진", source: "위키미디어 공용 · 한국관광공사(공공누리) 등 · 사진마다 지은이·라이선스", link: { href: "/places/photo-credits/", label: "사진·코스 선 출처" } },
    ],
  },
  {
    key: "map",
    title: "지도",
    notes: [
      { what: "모든 지도", source: "네이버 지도" },
    ],
  },
];
