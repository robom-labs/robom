// 모임·톡방 미리 보기 예시 자료. 사람·방·정모·말은 모두 지어낸 예시이고(진짜 회원이 아니다), 장소만 진짜 공공 장소(data/places.json)다.
// 화면에는 늘 "미리 보기" 띠를 함께 보여 준다. 새 앱이 나오면 이 파일 대신 서버 자료를 읽는다.
import { PLACES, type Place } from "./places";
import type { MaskKind, MaskPart } from "./meet-mask";
import type { StickerSetId } from "./meet-stickers";
import { SIDO, type SidoName } from "./regions";
import { previewRunner } from "./preview-runner";
import { PREVIEW_ANCHOR as CLOCK_TODAY, chatDayLabel, isoPlus, previewClock, type PreviewClock } from "../lib/preview-clock";
import { weekday as weekdayOf } from "../lib/dates";

// 정모·톡방 날짜는 이야기 날짜(lib/preview-clock 의 PREVIEW_ANCHOR = 12/6 기준)로 적었다. 화면은 meetPreview(clock)으로
// 진짜 오늘에 맞춰 민 값(날짜·요일·"X요일" 글자·주말/평일 저녁 표시·톡방 날짜 줄)을 쓴다. 오늘·내일·N일 뒤는 그대로.

/** 러닝 온도는 모두 36.5°에서 시작한다. */
export const TEMP_START = 36.5;


export type Runner = { name: string; initial: string; color: string; temp: number; area: string; meets: number };

/** 예시 러너들(지어낸 닉네임). 피리는 미리 보기 주인공. */
export const RUNNERS: Record<string, Runner> = {
  피리: { name: "피리", initial: "피", color: "#f35f46", temp: 38.2, area: "서울 마포구", meets: 5 },
  망원달팽이: { name: "망원달팽이", initial: "망", color: "#5b8dff", temp: 42.1, area: "서울 마포구", meets: 61 },
  연남새벽: { name: "연남새벽", initial: "연", color: "#ff8a3d", temp: 40.8, area: "서울 마포구", meets: 37 },
  성산거북: { name: "성산거북", initial: "성", color: "#1fbf75", temp: 37.4, area: "서울 마포구", meets: 8 },
  합정페이서: { name: "합정페이서", initial: "합", color: "#8b5cf6", temp: 39.6, area: "서울 마포구", meets: 22 },
  상암바람: { name: "상암바람", initial: "상", color: "#0ea5b7", temp: 38.9, area: "서울 마포구", meets: 14 },
  서교발걸음: { name: "서교발걸음", initial: "서", color: "#d6457a", temp: 36.9, area: "서울 마포구", meets: 2 },
  도화동곰: { name: "도화동곰", initial: "도", color: "#a0703c", temp: 37.8, area: "서울 마포구", meets: 11 },
  여의도물개: { name: "여의도물개", initial: "여", color: "#2c5bd6", temp: 41.0, area: "서울 영등포구", meets: 45 },
  보라매토끼: { name: "보라매토끼", initial: "보", color: "#1fbf75", temp: 39.1, area: "서울 동작구", meets: 19 },
  숲길산책: { name: "숲길산책", initial: "숲", color: "#0a6a3c", temp: 40.2, area: "서울 성동구", meets: 30 },
  불광천러너: { name: "불광천러너", initial: "불", color: "#ff8a3d", temp: 38.4, area: "서울 은평구", meets: 12 },
};

export type MeetTag = "주말" | "평일 저녁" | "초보 환영";

export type Meet = {
  id: string;
  /** 지난번 같은 정모 사진(시안 2판 새 기능 「정모 사진」 · 서버 자리 없음 → 미리 보기에만). 그림 번호. */
  photos?: number[];
  /** 대기 명단(시안 2판 새 기능 · 서버 자리 없음 → 미리 보기에만). 다 찬 정모에서 기다리는 러너. */
  wait?: string[];
  title: string;
  /** 예시 날짜(이야기 날짜 12월, 미리 보기 속 오늘은 12월 6일 일요일). 화면은 meetPreview(clock)이 민 값. */
  month: number;
  day: number;
  weekday: "월" | "화" | "수" | "목" | "금" | "토" | "일";
  /** 모이는 시각(24시간 "07:00"). 화면에는 whenOf 로 "토 오전 7:00" 처럼 보여 준다. 05:00~22:00 만. */
  time: string;
  placeId: string;
  /** 모이는 곳(장소 안 자세한 자리). */
  spot: string;
  sido: SidoName;
  city: string;
  km: number;
  paces: string[];
  host: string;
  going: number;
  cap: number;
  room: string;
  tags: MeetTag[];
  /** 내 집에서 대략 거리(예시). 내 동네·가까운 곳에만. */
  away?: string;
  /** 정모 시각 예보(§15-18, 기상청 단기예보 POP %·1시간 PCP mm·SNO cm). 예보가 아직 없으면 비움. */
  rain?: { pop: number; mm: number; snow?: number };
  /** 내가 방금 연 정모(모집 중). */
  recruiting?: boolean;
  /** 오늘에서 며칠 뒤인지(서버 정모·민 미리 보기 정모가 들고 온다). */
  diff?: number;
  /** 눈에 띄는 것(#228 pin_hint · 골라서 · 30자). 미리 보기는 spot 을 씀. */
  hint?: string | null;
  /** 나와 이 정모(서버 my_status: going · host …). */
  mine?: string | null;
};

const placeOf = (id: string): Place => {
  const place = PLACES.find((item) => item.id === id);
  if (!place) throw new Error(`없는 장소: ${id}`);
  return place;
};
/** 서버 정모(로그인 회원)는 장소를 직접 들고 온다(livePlace, lib/live/view.ts). */
export const meetPlace = (meet: Pick<Meet, "placeId"> & { livePlace?: Place }) => meet.livePlace ?? placeOf(meet.placeId);

/** 미리 보기 주인공의 동네. */
export const HOME = { sido: "서울" as SidoName, city: "마포구", label: "서울 마포구" };

/** 내 동네(마포구) 이번 주 정모. */
export const LOCAL_MEETS: Meet[] = [
  { id: "mapo-sun-8k", title: "일요일 새벽 8K", month: 12, day: 6, weekday: "일", time: "07:00", placeId: "mangwon-hangang", spot: "망원나들목 앞", sido: "서울", city: "마포구", km: 8, paces: ["6:30"], host: "연남새벽", going: 9, cap: 15, room: "hapjeong-dawn", tags: ["주말"], away: "0.8km", rain: { pop: 10, mm: 0 } },
  { id: "mapo-thu-5k", title: "목요일 저녁 5K", month: 12, day: 10, weekday: "목", time: "20:00", placeId: "pyeonghwa-park", spot: "평화의공원 난지연못 앞", sido: "서울", city: "마포구", km: 5, paces: ["6:30", "7:00"], host: "상암바람", going: 7, cap: 12, room: "mapo-hangang", tags: ["평일 저녁"], away: "3.4km", rain: { pop: 60, mm: 2 } },
  { id: "mapo-sat-10k", photos: [2, 5, 7, 9], title: "토요일 한강 10K 정모", month: 12, day: 12, weekday: "토", time: "07:00", placeId: "mangwon-hangang", spot: "망원나들목 앞", sido: "서울", city: "마포구", km: 10, paces: ["5:30", "6:00", "6:30"], host: "망원달팽이", going: 12, cap: 20, room: "mapo-hangang", tags: ["주말"], away: "0.8km", rain: { pop: 20, mm: 0 } },
  { id: "mapo-sun-first5k", title: "경의선숲길 처음 5K", month: 12, day: 13, weekday: "일", time: "09:00", placeId: "gyeongui-forest", spot: "연남동 구간 입구", sido: "서울", city: "마포구", km: 5, paces: ["7:00", "7:30"], host: "도화동곰", going: 6, cap: 15, room: "mapo-hangang", tags: ["주말", "초보 환영"], away: "1.6km", rain: { pop: 30, mm: 0.4 } },
];

/** 같은 시·도 다른 구. */
export const NEAR_MEETS: Meet[] = [
  { id: "ydp-sun-lsd", title: "일요일 롱런 15K", month: 12, day: 6, weekday: "일", time: "08:00", placeId: "yeouido-hangang", spot: "여의나루역 2번 출구 앞", sido: "서울", city: "영등포구", km: 15, paces: ["6:00", "6:30"], host: "여의도물개", going: 8, cap: 15, room: "", tags: ["주말"], away: "4.1km", rain: { pop: 10, mm: 0 } },
  { id: "dongjak-wed-6k", title: "수요일 퇴근 6K", month: 12, day: 9, weekday: "수", time: "19:30", placeId: "boramae-park", spot: "보라매공원 정문", sido: "서울", city: "동작구", km: 6, paces: ["6:00", "6:30"], host: "보라매토끼", going: 6, cap: 12, room: "", tags: ["평일 저녁"], away: "7.2km", rain: { pop: 20, mm: 0 } },
  { id: "eunpyeong-fri-5k", title: "불광천 금요일 5K", month: 12, day: 11, weekday: "금", time: "20:00", placeId: "bulgwangcheon", spot: "응암역 쪽 산책로", sido: "서울", city: "은평구", km: 5, paces: ["6:30"], host: "불광천러너", going: 10, cap: 10, wait: ["불광천바람", "하늘계단"], room: "", tags: ["평일 저녁", "초보 환영"], away: "3.9km", rain: { pop: 10, mm: 0 } },
  { id: "seongdong-sun-first", title: "서울숲 처음 5K", month: 12, day: 13, weekday: "일", time: "09:00", placeId: "seoul-forest", spot: "서울숲 방문자센터 앞", sido: "서울", city: "성동구", km: 5, paces: ["7:00", "7:30"], host: "숲길산책", going: 14, cap: 25, room: "", tags: ["주말", "초보 환영"], away: "9.8km", rain: { pop: 30, mm: 0.4 } },
];

const nation = (id: string, title: string, day: number, weekday: Meet["weekday"], time: string, placeId: string, spot: string, sido: SidoName, city: string, km: number, going: number, cap: number, tags: MeetTag[]): Meet => ({
  id, title, month: 12, day, weekday, time, placeId, spot, sido, city, km, paces: [], host: "", going, cap, room: "", tags,
});

/** 서울 밖 정모(행정 순서로 보여 준다). 충남은 일부러 0개 — 빈 지역도 숨기지 않는다. */
export const NATION_MEETS: Meet[] = [
  nation("busan-gwangalli", "광안리 새벽 8K", 6, "일", "06:30", "gwangalli-beach", "만남의 광장 앞", "부산", "수영구", 8, 9, 15, ["주말"]),
  nation("busan-oncheon", "온천천 수요일 6K", 9, "수", "19:30", "oncheoncheon", "온천장역 쪽 산책로", "부산", "동래구", 6, 6, 12, ["평일 저녁"]),
  nation("daegu-sincheon", "신천 둔치 저녁 7K", 9, "수", "19:30", "sincheon", "수성교 아래", "대구", "수성구", 7, 7, 12, ["평일 저녁"]),
  nation("daegu-suseongmot", "수성못 두 바퀴", 12, "토", "07:00", "suseongmot", "상화동산 앞", "대구", "수성구", 4, 10, 15, ["주말", "초보 환영"]),
  nation("incheon-songdo", "송도 센트럴파크 5K", 12, "토", "08:00", "songdo-central-park", "센트럴파크역 4번 출구", "인천", "연수구", 5, 11, 20, ["주말", "초보 환영"]),
  nation("daejeon-gapcheon", "갑천 롱런 18K", 12, "토", "07:30", "gapcheon", "엑스포다리 아래", "대전", "유성구", 18, 11, 16, ["주말"]),
  nation("ulsan-taehwa", "태화강 국가정원 7K", 13, "일", "08:00", "taehwagang", "십리대숲 입구", "울산", "중구", 7, 8, 15, ["주말"]),
  nation("sejong-lake", "세종호수공원 저녁 5K", 10, "목", "19:30", "sejong-lake", "수상무대 앞", "세종", "세종시", 5, 9, 15, ["평일 저녁", "초보 환영"]),
  nation("goyang-ilsan", "일산호수공원 10K", 13, "일", "07:30", "ilsan-lake", "한울광장 앞", "경기", "고양시", 10, 13, 20, ["주말"]),
  nation("chuncheon-uiam", "의암호 10K", 13, "일", "08:00", "uiamho", "공지천 조각공원 입구", "강원", "춘천시", 10, 10, 20, ["주말"]),
  nation("cheongju-musim", "무심천 목요일 6K", 10, "목", "20:00", "musimcheon", "꽃다리 아래", "충북", "청주시", 6, 5, 10, ["평일 저녁"]),
  nation("jeonju-jeonjucheon", "전주천 새벽 8K", 13, "일", "07:00", "jeonjucheon", "남천교 아래", "전북", "전주시", 8, 6, 12, ["주말"]),
  nation("jeonju-deokjin", "덕진공원 한 바퀴", 9, "수", "20:00", "deokjin-park", "연못 둘레길 입구", "전북", "전주시", 3, 7, 12, ["평일 저녁", "초보 환영"]),
  nation("gwangju-pungam", "풍암호수 두 바퀴", 10, "목", "19:30", "pungam-lake", "호수 산책로 입구", "전남광주", "서구", 5, 8, 15, ["평일 저녁"]),
  nation("gwangju-yeongsan", "영산강 롱런 15K", 13, "일", "07:30", "yeongsangang-gwangju", "자전거길 쉼터", "전남광주", "광산구", 15, 6, 12, ["주말"]),
  nation("gyeongju-bomun", "보문호 한 바퀴 8K", 12, "토", "08:00", "bomunho", "물너울교 앞", "경북", "경주시", 8, 9, 15, ["주말"]),
  nation("changwon-yongji", "용지호수 저녁 5K", 11, "금", "19:30", "yongji-lake", "호수 분수 앞", "경남", "창원시", 5, 7, 12, ["평일 저녁", "초보 환영"]),
  nation("jeju-aewol", "애월 해안 6K", 13, "일", "07:00", "aewol-coast", "한담해안산책로 입구", "제주", "제주시", 6, 6, 10, ["주말"]),
  nation("jeju-sarabong", "사라봉 언덕 반복", 10, "목", "19:00", "sarabong", "사라봉공원 주차장", "제주", "제주시", 5, 4, 10, ["평일 저녁"]),
];

export const ALL_MEETS: Meet[] = [...LOCAL_MEETS, ...NEAR_MEETS, ...NATION_MEETS];
export const findMeet = (id: string) => ALL_MEETS.find((meet) => meet.id === id);
/** 미리 보기 속 피리가 이미 참석한 정모. */
export const PREVIEW_JOINED_MEETS = ["mapo-sun-8k"];
export const DEFAULT_MEET = "mapo-sat-10k";

/** 미리 보기 속 오늘(이야기 날짜 12월 6일 일요일). 화면은 meetPreview(clock).PREVIEW_TODAY. */
export const PREVIEW_TODAY = { month: previewClock().day.month, day: previewClock().day.day, weekday: previewClock().day.weekday };

/** 정모 시각 말(9-6 · 63-A ⑤ — 24시 표기 없음): "07:00" → "오전 7:00", "19:30" → "오후 7:30", "12:00" → "낮 12:00", "00:00" → "밤 12:00". lib/meet-find clock12 와 같음. */
export function clockWord(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const hour = ((Number.isFinite(h) ? h : 0) % 24 + 24) % 24;
  const word = hour === 0 ? "밤" : hour === 12 ? "낮" : hour < 12 ? "오전" : "오후";
  const minute = String(Number.isFinite(m) ? m : 0).padStart(2, "0");
  return `${word} ${hour % 12 || 12}:${minute}`;
}

/** 정모 날짜 보기(24판 §15-7): 큰 글씨 "토 오전 7:00"(오늘·내일은 "오늘 저녁 7:30"), 작은 글씨 "12월 14일 · 3일 뒤". */
export function whenOf(meet: Pick<Meet, "month" | "day" | "weekday" | "time"> & { diff?: number }) {
  // 서버 정모와 민 미리 보기 정모(meetPreview)는 오늘에서 며칠 뒤인지(diff)를 들고 온다. 없으면 이야기 날짜(12월, 오늘 12/6) 기준.
  const diff = meet.diff ?? previewClock().daysUntil(`${CLOCK_TODAY.slice(0, 4)}-${String(meet.month).padStart(2, "0")}-${String(meet.day).padStart(2, "0")}`);
  const time = clockWord(meet.time);
  const big = diff === 0 ? `오늘 ${time}` : diff === 1 ? `내일 ${time}` : `${meet.weekday} ${time}`;
  const small = diff <= 1 ? `${meet.month}월 ${meet.day}일 (${meet.weekday})` : `${meet.month}월 ${meet.day}일 · ${diff}일 뒤`;
  return { big, small, diff };
}

/** 정모 열기 규칙(24판 §15-5). */
export const MEET_RULES = { minPeople: 3, capMin: 4, capMax: 30, cancelBeforeHours: 2, openFrom: "05:00", openTo: "22:00", tempToOpen: 38 } as const;
/** 정모 열기에서 고르는 공공장소(네이버 지도 장소 핀, 내 동네 가까운 곳). 집·건물 안·숙소는 고를 수 없다. */
export const MEET_PLACE_CHOICES = [
  { placeId: "mangwon-hangang", spot: "망원나들목 앞" },
  { placeId: "nanji-hangang", spot: "난지 캠핑장 입구" },
  { placeId: "pyeonghwa-park", spot: "평화의공원 난지연못 앞" },
  { placeId: "haneul-park", spot: "하늘공원 입구" },
  { placeId: "gyeongui-forest", spot: "연남동 구간 입구" },
  { placeId: "hongjecheon", spot: "홍제천 산책로 입구" },
  { placeId: "yanghwa-hangang", spot: "양화한강공원 선유도역 쪽" },
] as const;
export const DISTANCE_CHOICES = [3, 5, 7, 10] as const;
export const PACE_CHOICES = ["5:30", "6:00", "6:30", "7:00", "7:30"] as const;
export const TIME_CHOICES = [{ label: "오전 6", value: "06:00" }, { label: "오전 7", value: "07:00" }, { label: "오전 8", value: "08:00" }, { label: "오후 7", value: "19:00" }, { label: "오후 8", value: "20:00" }] as const;
/** 2주 날짜 타일(미리 보기 속 오늘부터 14일). */
const dateTiles = (today: string) => Array.from({ length: 14 }, (_, index) => {
  const iso = isoPlus(today, index);
  const wd = weekdayOf(iso) as Meet["weekday"];
  return { month: +iso.slice(5, 7), day: +iso.slice(8, 10), weekday: wd, label: index === 0 ? "오늘" : index === 1 ? "내일" : wd, diff: index };
});
export const DATE_TILES = dateTiles(CLOCK_TODAY);

/** 피드 예시 글. */
export const FEED = [
  { id: "f1", comments: [{ who: "망원달팽이", text: "멋져요" }, { who: "상암바람", text: "저도 갈래요" }], who: "합정페이서", when: "1시간 전", where: "망원한강공원", area: "서울 마포구", text: "오늘 아침 6:00 페이스로 10km 다녀왔어요. 바람이 생각보다 잔잔해서 뛰기 좋았어요.", km: "10.0", pace: "6:02", cheers: 8 },
  { id: "f2", comments: [{ who: "연남새벽", text: "처음 5K 정모에서 봬요" }], who: "서교발걸음", when: "3시간 전", where: "경의선숲길", area: "서울 마포구", text: "처음으로 쉬지 않고 5km 뛰었어요! 다음 주 처음 5K 정모에서 뵐게요.", km: "5.0", pace: "7:24", cheers: 21 },
  { id: "f3", who: "도화동곰", when: "어제", where: "평화의공원", area: "서울 마포구", text: "목요일 저녁 정모 코스 미리 돌아봤어요. 연못 쪽 길이 밝아서 저녁에도 괜찮아요.", km: "5.2", pace: "6:41", cheers: 5 },
  // 다른 동네 러너(내 위치 기준 피드 §55 — 위치가 바뀌면 그 근처 글이 먼저).
  { id: "f4", who: "여의도물개", when: "2시간 전", where: "여의도한강공원", area: "서울 영등포구", text: "물빛광장에서 반환해서 8km. 저녁엔 자전거가 많아서 안쪽 길로 뛰었어요.", km: "8.1", pace: "5:48", cheers: 11 },
  { id: "f5", who: "호수공원달리기", when: "4시간 전", where: "일산호수공원", area: "경기 고양시", text: "호수 두 바퀴 하고 왔어요. 한 바퀴 4.7km라 롱런 거리 맞추기 좋아요.", km: "9.4", pace: "6:15", cheers: 9 },
  { id: "f6", who: "광안새벽", when: "어제", where: "광안리해변", area: "부산 수영구", text: "해 뜨는 거 보면서 5km. 모래 말고 산책로 쪽이 훨씬 편해요.", km: "5.0", pace: "6:30", cheers: 14 },
  { id: "f7", who: "갑천물총새", when: "어제", where: "갑천", area: "대전 유성구", text: "엑스포다리까지 갔다 오는 롱런 했어요. 다음 주 정모도 같은 길이에요.", km: "15.2", pace: "6:48", cheers: 6 },
  { id: "f8", who: "수성못오리", when: "2일 전", where: "수성못", area: "대구 수성구", text: "못 둘레가 2km쯤이라 인터벌 하기 좋아요. 처음 오시는 분 환영해요.", km: "6.0", pace: "5:55", cheers: 7 },
] as const;

// ── 톡방 ──
export type RoomType = "동네" | "크루" | "대회" | "지역";

export type Room = {
  id: string;
  name: string;
  type: RoomType;
  area: string;
  members: number;
  host: string;
  /** 다음 정모(있으면). */
  meetId?: string;
  last: { who: string; text: string; time: string };
  unread: number;
  sido: SidoName;
  /** 운영팀이 미리 연 "로봄 ○○ 러너" 공식 방(조건 없이 들어감, 만 19세 이상). */
  official?: boolean;
  /** 부방장(최대 2명, 방장이 지정). */
  coLeaders?: string[];
};

export const ROOMS: Room[] = [
  { id: "mapo-hangang", name: "마포 한강 러너", type: "크루", area: "서울 마포구", members: 46, host: "망원달팽이", meetId: "mapo-sat-10k", last: { who: "연남새벽", text: "늦으면 문자 주세요", time: "어제" }, unread: 12, sido: "서울" },
  { id: "hapjeong-dawn", name: "합정 새벽 크루", type: "크루", area: "서울 마포구", members: 21, host: "피리", coLeaders: ["연남새벽"], meetId: "mapo-sun-8k", last: { who: "성산거북", text: "내일 장갑 꼭 챙길게요", time: "어제" }, unread: 4, sido: "서울" },
  // 추천(내 동네)
  { id: "ahn-half", name: "안중근 하프 준비방", type: "대회", area: "내 대회 · 3월 7일", members: 64, host: "여의도물개", last: { who: "여의도물개", text: "이번 주 롱런은 다들 몇 km 하세요?", time: "어제" }, unread: 0, sido: "서울" },
  { id: "robom-mapo", name: "로봄 마포 러너", type: "동네", area: "서울 마포구", members: 318, host: "로봄 운영팀", last: { who: "상암바람", text: "월드컵공원 둘레 불이 밝아졌어요", time: "어제" }, unread: 0, sido: "서울", official: true },
  { id: "robom-seoul", name: "로봄 서울 러너", type: "지역", area: "서울 전체", members: 540, host: "로봄 운영팀", last: { who: "숲길산책", text: "이번 주 서울 정모 모아 봤어요", time: "어제" }, unread: 0, sido: "서울", official: true },
  // 다른 지역
  { id: "busan-gwangalli-room", name: "광안리 새벽 러너", type: "동네", area: "부산 수영구", members: 47, host: "광안새벽", last: { who: "광안새벽", text: "내일 해 뜨는 시간 7시 20분이에요", time: "오전 10:12" }, unread: 0, sido: "부산" },
  { id: "busan-oncheon-room", name: "온천천 저녁 런", type: "동네", area: "부산 동래구", members: 29, host: "온천천물결", last: { who: "온천천물결", text: "수요일 7시 반에 봬요", time: "어제" }, unread: 0, sido: "부산" },
  { id: "daegu-room", name: "수성못 러너", type: "동네", area: "대구 수성구", members: 33, host: "수성못오리", last: { who: "수성못오리", text: "토요일 두 바퀴 같이 돌아요", time: "오전 8:40" }, unread: 0, sido: "대구" },
  { id: "incheon-room", name: "송도 주말 러너", type: "동네", area: "인천 연수구", members: 41, host: "송도갈매기", last: { who: "송도갈매기", text: "센트럴파크 한 바퀴가 2km쯤이에요", time: "어제" }, unread: 0, sido: "인천" },
  { id: "daejeon-room", name: "갑천 러너", type: "동네", area: "대전 유성구", members: 52, host: "갑천물총새", last: { who: "갑천물총새", text: "롱런 끝나고 같이 아침 먹어요", time: "오전 7:55" }, unread: 0, sido: "대전" },
  { id: "ulsan-room", name: "태화강 러너", type: "동네", area: "울산 중구", members: 26, host: "대숲바람", last: { who: "대숲바람", text: "십리대숲 길 정비 끝났대요", time: "어제" }, unread: 0, sido: "울산" },
  { id: "sejong-room", name: "세종 호수 러너", type: "동네", area: "세종 세종시", members: 30, host: "호수한바퀴", last: { who: "호수한바퀴", text: "목요일 저녁 처음 오시는 분 환영해요", time: "오후 12:30" }, unread: 0, sido: "세종" },
  { id: "goyang-room", name: "일산 호수 러너", type: "동네", area: "경기 고양시", members: 58, host: "호수공원달리기", last: { who: "호수공원달리기", text: "일요일 10K 페이스 조 나눴어요", time: "오전 9:18" }, unread: 0, sido: "경기" },
  { id: "chuncheon-room", name: "의암호 러너", type: "동네", area: "강원 춘천시", members: 24, host: "의암호안개", last: { who: "의암호안개", text: "아침엔 영하라 귀마개 챙기세요", time: "오전 7:02" }, unread: 0, sido: "강원" },
  { id: "cheongju-room", name: "무심천 러너", type: "동네", area: "충북 청주시", members: 19, host: "무심천징검다리", last: { who: "무심천징검다리", text: "꽃다리 아래에서 모여요", time: "어제" }, unread: 0, sido: "충북" },
  { id: "jeonju-room", name: "전주천 새벽런", type: "동네", area: "전북 전주시", members: 36, host: "전주천돌다리", last: { who: "전주천돌다리", text: "남천교 아래 벤치 앞이에요", time: "오전 6:48" }, unread: 0, sido: "전북" },
  { id: "gwangju-room", name: "풍암호수 저녁런", type: "동네", area: "전남광주 서구", members: 31, host: "풍암호수등불", last: { who: "풍암호수등불", text: "목요일 7시 반 그대로예요", time: "오후 1:15" }, unread: 0, sido: "전남광주" },
  { id: "gyeongju-room", name: "보문호 러너", type: "동네", area: "경북 경주시", members: 17, host: "보문호오리배", last: { who: "보문호오리배", text: "토요일 8시, 물너울교 앞이에요", time: "어제" }, unread: 0, sido: "경북" },
  { id: "changwon-room", name: "용지호수 러너", type: "동네", area: "경남 창원시", members: 22, host: "용지분수", last: { who: "용지분수", text: "금요일 저녁 처음 오셔도 괜찮아요", time: "오전 10:40" }, unread: 0, sido: "경남" },
  { id: "jeju-room", name: "애월 해안 러너", type: "동네", area: "제주 제주시", members: 28, host: "애월노을", last: { who: "애월노을", text: "바닷바람 세니 바람막이 꼭이요", time: "오전 8:05" }, unread: 0, sido: "제주" },
];

// 시·도마다 운영팀이 미리 연 공식 방(서울은 위에). 조건 없이 들어감.
for (const sido of SIDO) {
  if (sido.name === "서울") continue;
  ROOMS.push({ id: `robom-${sido.slug}`, name: `로봄 ${sido.name} 러너`, type: "지역", area: `${sido.name} 전체`, members: 0, host: "로봄 운영팀", last: { who: "로봄 운영팀", text: `${sido.name} 정모·대회 소식 모음`, time: "어제" }, unread: 0, sido: sido.name, official: true });
}

export const findRoom = (id: string) => ROOMS.find((room) => room.id === id);
/** 미리 보기 속 피리가 들어가 있는 방(사전 체험 3개 중 2개, data/preview-runner 하나의 값). */
export const PREVIEW_JOINED_ROOMS: string[] = [...previewRunner.chatRooms];
/** 안 읽은 톡(들어가 있는 방 합). 모임 머리줄과 톡방 머리줄이 같은 값으로 시작한다. */
export const PREVIEW_UNREAD = PREVIEW_JOINED_ROOMS.reduce((sum, id) => sum + (ROOMS.find((room) => room.id === id)?.unread ?? 0), 0);
export const RECOMMENDED_ROOMS = ["robom-mapo", "ahn-half", "robom-seoul"];
/** 톡방 참여 한도(무료·사전 체험 3개, 프리미엄 30개 — §15-20, 서버 plan_limits chat_rooms 3/30). */
export const ROOM_LIMIT = 3;
export const ROOM_LIMIT_PREMIUM = 30;
/** 한 사람이 운영하는 크루방(무료 1개, 프리미엄 5개 — 서버 crew_rooms_owned 1/5). */
export const RUN_LIMIT = 1;
export const RUN_LIMIT_PREMIUM = 5;
/** 크루방: 만든 사람 포함 3명이면 열림, 7일 안에 못 채우면 자동으로 닫힘. */
export const CREW_OPEN_AT = 3;
export const CREW_RECRUIT_DAYS = 7;

/** 크루방 만들기 조건(24판 §15-5)과 미리 보기 속 피리의 상태. 레벨 값은 사람 옆에 쓰지 않는다. */
export const CREW_CONDITIONS = [
  { label: "가입 14일", now: "가입 45일", ok: true },
  { label: "Lv.5 또는 기록 10번", now: "기록 38번", ok: true },
  { label: "러닝 온도 37.0°", now: "38.2°", ok: true },
  { label: "90일 제재 없음", now: "제재 없음", ok: true },
  { label: "만 19세 이상", now: "확인됨", ok: true },
] as const;

/** 제재 중 화면(미리 보기): 글쓰기·들어가기·만들기·정모 열기 막힘. */
export const SANCTION_PREVIEW = { stage: "글쓰기 3일 정지", left: "1일 7시간", reason: "욕설·비하", until: "12월 7일 (월) 오후 9:12까지" } as const;
/** 제재 끝나는 날(이야기 날짜, 내일). */
const SANCTION_UNTIL = "2026-12-07";

/** 톡방 규칙 3줄. */
export const ROOM_RULES = [
  { icon: "heart", title: "서로 존중", text: "나쁜 말 전송 막힘 · 신고 3명이면 가림" },
  { icon: "lock", title: "연락처는 톡방 안에서만", text: "전화번호·이메일·계좌·아이디·링크 자동 가림" },
  { icon: "calendar", title: "정모 약속 지키기", text: "노쇼 러닝 온도 −1.0°" },
] as const;

/** 신고 사유 6가지(폰 신고 화면과 같다). */
export const REPORT_REASONS = ["욕설·비하", "성적인 말·사진", "광고·도배", "개인정보 노출", "사기·판매", "기타"] as const;

// ── 대화 ──
export type Part = MaskPart;
export type ChatItem =
  | { k: "date"; id: string; text: string }
  | { k: "msg"; id: string; who: string; parts: Part[]; time: string; likes?: number; masks?: MaskKind[]; reply?: { who: string; text: string } }
  | { k: "filtered"; id: string; who: string; shown: string; time: string }
  | { k: "meet"; id: string; who: string; meetId: string; time: string }
  | { k: "sticker"; id: string; who: string; set: StickerSetId; n: number; time: string }
  /** 톡 투표(시안 2판 새 기능 · 서버 자리 없음 → 미리 보기에만). votes = 나를 뺀 표 수. */
  | { k: "poll"; id: string; who: string; q: string; options: { label: string; votes: number }[]; time: string }
  /** 방 알림 한 줄(내보내기·말 막기·방장 넘기기·방 닫기 예고). leaderNote 는 방장·운영자만 보는 이유. */
  | { k: "sys"; id: string; text: string; leaderNote?: string };

const say = (id: string, who: string, text: string, time: string, likes?: number): ChatItem => ({ k: "msg", id, who, parts: [{ t: "text", v: text }], time, likes });

/** 톡방 대화(이야기). 날짜 줄은 clock 의 오늘에서 센다. */
const chatsFor = (clock: PreviewClock): Record<string, ChatItem[]> => ({
  "mapo-hangang": [
    { k: "date", id: "d1", text: chatDayLabel(isoPlus(clock.today, -2), clock) },
    { k: "meet", id: "m1", who: "망원달팽이", meetId: "mapo-sat-10k", time: "오후 9:02" },
    say("m2", "합정페이서", "이번엔 6:00 조로 가 볼게요. 지난번엔 6:30이었는데 몸이 좀 올라왔어요", "오후 9:10", 4),
    say("m3", "망원달팽이", "좋아요! 6:00 조는 제가 앞에서 끌게요", "오후 9:14"),
    { k: "date", id: "d2", text: chatDayLabel(isoPlus(clock.today, -1), clock) },
    say("m4", "성산거북", "내일 아침 한강 바람 많이 불까요?", "오후 1:42"),
    say("m5", "상암바람", "예보로는 잔잔한 편이래요. 체감은 영하라 장갑은 챙기세요", "오후 1:43", 6),
    { k: "filtered", id: "m6", who: "서교발걸음", shown: "아 오늘 바람 ** 차갑네요 ㅎㅎ", time: "오후 1:58" },
    { k: "msg", id: "m7", who: "피리", parts: [{ t: "text", v: "저 6:00 조예요! 토요일에 봬요" }], time: "오후 2:02" },
    { k: "msg", id: "m8", who: "연남새벽", parts: [{ t: "text", v: "처음 오시는 분, 늦으면 " }, { t: "mask", kind: "phone", label: "010-****-****" }, { t: "text", v: " 로 문자 주세요" }], time: "오후 2:07", masks: ["phone"] },
    { k: "msg", id: "m9", who: "새벽첫걸음", parts: [{ t: "text", v: "따로 모이실 분은 " }, { t: "mask", kind: "link", label: "링크 가림" }, { t: "text", v: " 오픈채팅으로 와요" }], time: "오후 2:11", masks: ["link"] },
  ],
  "hapjeong-dawn": [
    { k: "date", id: "d1", text: chatDayLabel(isoPlus(clock.today, -1), clock) },
    { k: "meet", id: "h1", who: "연남새벽", meetId: "mapo-sun-8k", time: "오전 10:30" },
    say("h2", "도화동곰", "내일 7시 정각 출발 맞죠? 6시 50분까지 갈게요", "오전 10:41"),
    say("h3", "연남새벽", "네, 망원나들목 앞이에요. 끝나고 따뜻한 국물 먹으러 가요", "오전 10:45", 5),
    say("h4", "성산거북", "내일 장갑 꼭 챙길게요", "오후 1:59"),
    { k: "sticker", id: "h5", who: "도화동곰", set: "meetup", n: 1, time: "오후 2:01" },
    { k: "poll", id: "h6", who: "연남새벽", q: "다음 정모 언제가 좋아요", options: [{ label: "토요일 7시", votes: 7 }, { label: "일요일 7시", votes: 3 }, { label: "토요일 19시", votes: 2 }], time: "오후 2:10" },
    say("h7", "도화동곰", "저도 첫 번째로 했어요", "오후 2:12"),
  ],
  "ahn-half": [
    { k: "date", id: "d1", text: chatDayLabel(isoPlus(clock.today, -1), clock) },
    say("a1", "여의도물개", "이번 주 롱런은 다들 몇 km 하세요?", "오전 11:20"),
    say("a2", "보라매토끼", "저는 18km요. 마지막 3km만 대회 페이스로 올려 보려고요", "오전 11:26", 3),
  ],
  "robom-mapo": [
    { k: "date", id: "d1", text: chatDayLabel(isoPlus(clock.today, -1), clock) },
    say("s1", "상암바람", "월드컵공원 둘레 불이 밝아졌어요. 저녁에 뛰기 훨씬 편해요", "오후 8:50", 2),
  ],
  "robom-seoul": [
    { k: "date", id: "d1", text: chatDayLabel(isoPlus(clock.today, -1), clock) },
    say("e1", "숲길산책", "이번 주 서울 정모 모아 봤어요. 처음 5K 정모가 두 곳이에요", "오전 9:05", 7),
  ],
});
export const CHATS: Record<string, ChatItem[]> = chatsFor(previewClock());

/** 다른 지역 방은 마지막 말 하나로 대화를 보여 준다. */
function chatOfFor(clock: PreviewClock, chats: Record<string, ChatItem[]>, room: Room): ChatItem[] {
  const yesterday = room.last.time === "어제";
  return chats[room.id] ?? [{ k: "date", id: "d1", text: chatDayLabel(isoPlus(clock.today, yesterday ? -1 : 0), clock) }, say("x1", room.last.who, room.last.text, room.last.time)];
}
export const chatOf = (room: Room): ChatItem[] => chatOfFor(previewClock(), CHATS, room);

/** 멤버 목록 예시(앞의 몇 명만). */
export const ROOM_MEMBERS: Record<string, string[]> = {
  "mapo-hangang": ["망원달팽이", "연남새벽", "합정페이서", "피리", "성산거북"],
  "hapjeong-dawn": ["피리", "연남새벽", "도화동곰", "성산거북", "서교발걸음"],
};

/** 미리 보기 속 오늘 줄("오늘 · 12월 6일 일요일"). 보낸 말 시각은 진짜 시계를 쓴다. 화면은 meetPreview(clock).PREVIEW_TODAY_LABEL. */
export const PREVIEW_TODAY_LABEL = chatDayLabel(CLOCK_TODAY);

// ── 미리 보기 시계로 민 모임·톡방 ──
const WEEK_NAMES = ["월", "화", "수", "목", "금", "토", "일"] as const;
/** 이야기 글 속 "토요일" 같은 요일 말을 민 날짜의 요일로 바꾼다(offset 1 이면 토요일 → 일요일). */
export function rotateWeekdays(text: string, offset: number) {
  const shift = ((offset % 7) + 7) % 7;
  if (!shift) return text;
  return text.replace(/([월화수목금토일])요일/g, (_, name: string) => `${WEEK_NAMES[(WEEK_NAMES.indexOf(name as (typeof WEEK_NAMES)[number]) + shift) % 7]}요일`);
}
/** 이야기 정모(12월 day일) → 민 날짜의 정모: 날짜·요일·제목 요일 말·주말/평일 저녁 표시·며칠 뒤. */
export function shiftMeet(meet: Meet, clock: PreviewClock): Meet {
  const iso = clock.at(`${CLOCK_TODAY.slice(0, 7)}-${String(meet.day).padStart(2, "0")}`);
  const weekday = weekdayOf(iso) as Meet["weekday"];
  const weekend = weekday === "토" || weekday === "일";
  const evening = +meet.time.slice(0, 2) >= 17;
  const timed = meet.tags.some((tag) => tag === "주말" || tag === "평일 저녁");
  const tags: MeetTag[] = [...(timed ? (weekend ? (["주말"] as const) : evening ? (["평일 저녁"] as const) : []) : []), ...meet.tags.filter((tag) => tag !== "주말" && tag !== "평일 저녁")];
  return { ...meet, month: +iso.slice(5, 7), day: +iso.slice(8, 10), weekday, title: rotateWeekdays(meet.title, clock.offset), tags, diff: clock.daysUntil(iso) };
}
const shiftChat = (item: ChatItem, offset: number): ChatItem => (item.k === "msg" ? { ...item, parts: item.parts.map((part) => (part.t === "text" ? { ...part, v: rotateWeekdays(part.v, offset) } : part)) } : item);

const VIEW_CACHE = new Map<number, ReturnType<typeof buildMeetPreview>>();
function buildMeetPreview(clock: PreviewClock) {
  const local = LOCAL_MEETS.map((meet) => shiftMeet(meet, clock));
  const near = NEAR_MEETS.map((meet) => shiftMeet(meet, clock));
  const nation = NATION_MEETS.map((meet) => shiftMeet(meet, clock));
  const all = [...local, ...near, ...nation];
  const rooms = ROOMS.map((room) => ({ ...room, last: { ...room.last, text: rotateWeekdays(room.last.text, clock.offset) } }));
  const chats = Object.fromEntries(Object.entries(chatsFor(clock)).map(([id, items]) => [id, items.map((item) => shiftChat(item, clock.offset))]));
  const until = clock.at(SANCTION_UNTIL);
  return {
    LOCAL_MEETS: local,
    NEAR_MEETS: near,
    NATION_MEETS: nation,
    ALL_MEETS: all,
    findMeet: (id: string) => all.find((meet) => meet.id === id),
    ROOMS: rooms,
    findRoom: (id: string) => rooms.find((room) => room.id === id),
    chatOf: (room: Room) => chatOfFor(clock, chats, room),
    DATE_TILES: dateTiles(clock.today),
    PREVIEW_TODAY: { month: clock.day.month, day: clock.day.day, weekday: clock.day.weekday },
    PREVIEW_TODAY_LABEL: chatDayLabel(clock.today, clock),
    SANCTION_PREVIEW: { ...SANCTION_PREVIEW, until: `${+until.slice(5, 7)}월 ${+until.slice(8, 10)}일 (${weekdayOf(until)}) 오후 9:12까지` },
    FEED: FEED.map((post) => ({ ...post, text: rotateWeekdays(post.text, clock.offset) })),
  };
}
/** 그날의 모임·톡방 미리 보기(12/6 이면 적어 둔 값 그대로). */
export function meetPreview(clock: PreviewClock) {
  let view = VIEW_CACHE.get(clock.offset);
  if (!view) { view = buildMeetPreview(clock); VIEW_CACHE.set(clock.offset, view); }
  return view;
}
export type MeetPreview = ReturnType<typeof meetPreview>;

// ── 말 거르기 ──
/** 보낼 수 없는 말(작은 목록). 띄어쓰기·점을 끼워 넣어도 찾는다. */
export const BLOCKED_WORDS = ["ㅅㅂ", "ㅆㅂ", "시발", "씨발", "병신", "ㅂㅅ", "개새", "존나", "ㅈㄴ", "미친놈"];

export function findBlocked(text: string): string | null {
  const squeezed = text.replace(/[\s.\-_,!~*·]/g, "");
  return BLOCKED_WORDS.find((word) => squeezed.includes(word)) ?? null;
}
