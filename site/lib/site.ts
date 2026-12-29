// 사이트 전체에서 쓰는 이름·주소·가격을 한곳에 둔다. 화면에 값을 직접 적지 않고 여기서 읽는다.
export const SITE_ORIGIN = "https://robom.kr";
export const SITE_NAME = "로봄";
export const SITE_TAGLINE = "달리는 모든 날, 로봄";
export const SUPPORT_EMAIL = "hello.robom@gmail.com";

/** 공유 그림(카톡·블로그·검색 미리 보기, 1200×630). 그림을 바꿀 때는 이름도 바꾼다(카톡이 옛 그림을 주소로 기억). scripts/generate-og-image.mjs 가 만든다. */
export const OG_IMAGE = { url: "/og-v2.png", width: 1200, height: 630, alt: "로봄 러너 마스코트 · 전국 마라톤 대회 일정과 동네 러닝 코스" } as const;

/** 지금 Google Play에 올라와 있는 앱(대회 달력 앱). 새 로봄은 같은 앱의 업데이트로 나온다. */
export const PLAY_URL = "https://play.google.com/store/apps/details?id=kr.robom.runningbom";
/** 바뀌지 않는 설치 주소와 그 주소를 담은 QR(빌드 때 만든 SVG). */
export const INSTALL_URL = `${SITE_ORIGIN}/get/runningbom`;
export const INSTALL_QR_SRC = "/install/qr/runningbom.svg";

/** 웹 "현재 위치"(REVISION §47·§48). 12/8 피리님 결정으로 켬 — 방침·위치 약관을 같이 고쳤고, 소상공인 특례로
 *  켠 날부터 1개월 안에 위치기반서비스사업 신고(OPS I3). 끄면 동네는 직접 고르기만 남는다. */
export const WEB_LOCATE_ENABLED = true;
/** 웹에서 러닝할 때 브라우저 위치로 거리와 길을 잰다(좌표는 이 기기에만). 위치 약관에 알린 시행일(data/legal.ts LOC_USE_NOTICE.effective)부터 켠다. 꺼져 있으면 웹 러닝은 시간만 잰다. 앱의 러닝과는 무관. */
export const WEB_RUN_TRACK_ON: boolean = false;
/** 로그인 문. 켜면 로그인하지 않은 사람에게는 로그인 화면과 약관, 방침, 계정 삭제 안내만 열린다. 날짜가 되어도 저절로 켜지지 않는다: 시행일(LOGIN_NOTICE.effective)에 이 줄을 바꾸는 커밋으로 켠다. */
export const LOGIN_GATE_ON: boolean = false;

/** 새 화면(/m/) 스위치 하나. 켜면 첫 화면 여덟 곳에 온 사람이 새 화면으로 넘어간다(규칙은 lib/new-ui). 끄면 옛 화면 그대로.
 *  빌드 때 NEXT_PUBLIC_NEW_UI=on 또는 off 를 주면 그 값으로 굽는다(검수 · 시험용). 되돌릴 때는 아래와 NEW_UI_MEET_ON 을 함께 false 로 바꾼다. */
const NEW_UI_DEFAULT: boolean = true;
/** 새 화면의 피드. 방침에 피드 글 · 댓글 · 응원 이야기를 더하고 알린 뒤에만 켠다(옛 화면도 서버 피드는 닫혀 있음). 꺼져 있으면 피드 칸과 올리기가 안 보이고 서버에 묻지도 않는다. */
export const NEW_UI_FEED_ON: boolean = false;
/** 톡의 답장 · 사진 · 투표 · 위치, 정모 고치기 · 자리 알림, 친구(20261227090000). 서버에 표를 넣고, 방침 8번에 적고 알린 뒤에만 켠다. 꺼져 있으면 단추가 없고 서버에 묻지도 않는다. 켠 뒤에도 하나씩은 서버 스위치가 정한다. */
export const NEW_UI_MORE_ON: boolean = false;
/** 화면 오류 알림(lib/live/ui-errors.ts, 20261227093000). 방침 시행일(data/legal.ts TOGETHER_NOTICE)부터만 켠다. 꺼져 있으면 듣지도 보내지도 않는다. */
export const UI_ERRORS_ON: boolean = false;
/** 새 화면의 정모와 톡(휴대폰과 PC 가 같이 읽는다). 꺼져 있으면 정모는 목록과 「계획에 추가」만, 톡은 이미 들어간 방만 읽는다(쓰기는 이전 화면). 참가, 만들기, 보내기가 없다. 옛 화면(/meet/)에는 걸리지 않는다. 새 화면을 여는 날 NEW_UI_DEFAULT 와 같은 배포에서 함께 켠다. */
export const NEW_UI_MEET_ON: boolean = true;
/** 정모 장소를 지도 아무 곳에서나 고르기. 2027-01-05(data/legal.ts 의 MEET_PLACE_NOTICE) 전에는 켜지 않는다(tests/meet-place-notice.test.mjs). 핀을 집과 숙소 밖으로 옮기는 것과 서버의 정모 알림을 먼저 고친다. 꺼져 있으면 로봄 장소 목록에서만 고른다. */
export const MEET_PIN_ANYWHERE_ON: boolean = false;
/** 정모 장소의 건물 이름을 네이버 지도로 찾기. 2027-01-27(data/legal.ts 의 MEET_NAME_NOTICE) 전에는 켜지 않는다. 대표 계정과 무료 횟수를 확인하기 전에도 켜지 않는다. */
export const MEET_NAVER_NAME_ON: boolean = false;
/** PC 와 태블릿도 새 화면으로(휴대폰이 아닌 기기). 꺼져 있으면 PC 와 태블릿은 옛 화면 그대로이고 휴대폰만 넘어간다. 새 PC 화면이 다 되면 켠다. */
export const NEW_UI_PC_ON: boolean = true;
/** 가민 연결. 방침 공지의 시행일(data/legal.ts GARMIN_NOTICE.effective) 전에는 켜지 않는다. 그 전 시험은 운영자 본인 계정으로만. */
export const GARMIN_ON: boolean = false;
export const NEW_UI_ON: boolean = process.env.NEXT_PUBLIC_NEW_UI === "on" || (process.env.NEXT_PUBLIC_NEW_UI !== "off" && NEW_UI_DEFAULT);

/**
 * ㉒(REVISION §65-3 가): 여는 단계 스위치 하나. 사이트는 정적 파일이라 빌드할 때 정해진다(서버 스위치를 읽고 그리면 옛 화면이 번쩍임).
 *   open   = 지금. 전부 무료 · 프리미엄 화면 · 값 · 버튼 · 칩 · 메뉴를 통째로 가림(지우지 않음).
 *   notice = 나중. 무료 그대로 · 바뀔 것 알림(한도가 open 과 같아 프리미엄은 여전히 가림 · 보이는 것은 paid 뿐).
 *   paid   = 나중. 일부 유료(옛 프리미엄 화면 그대로).
 * 빌드 때 NEXT_PUBLIC_LAUNCH_PHASE=paid 를 주면 그 값으로 굽는다(검수 · 시험용). 다른 곳은 PREMIUM_VISIBLE 만 읽는다.
 * PREMIUM_OPEN · PREMIUM_PLANS · PREMIUM_LIMITS · TASTE_ROWS · TASTE_LIMIT 값은 그대로 두고 읽는 곳만 감싼다.
 */
export type LaunchPhase = "open" | "notice" | "paid";
export const LAUNCH_PHASES: readonly LaunchPhase[] = ["open", "notice", "paid"];
/** 빌드 값 → 단계. 모르는 값 · 빈 값은 fallback(기본 "open"). */
export function pickLaunchPhase(raw: string | undefined | null, fallback: LaunchPhase = "open"): LaunchPhase {
  const value = (raw ?? "").trim().toLowerCase();
  return (LAUNCH_PHASES as readonly string[]).includes(value) ? (value as LaunchPhase) : fallback;
}
/** 프리미엄이 보이는 단계인가(paid 일 때만 · notice 는 한도가 open 과 같아 잠금 · 칩 · 프리미엄 화면을 켜지 않음). */
export const premiumVisibleIn = (phase: LaunchPhase) => phase === "paid";
export const LAUNCH_PHASE: LaunchPhase = pickLaunchPhase(process.env.NEXT_PUBLIC_LAUNCH_PHASE, "open");
export const PREMIUM_VISIBLE = LAUNCH_PHASE === "paid";

export const PREMIUM_NAME = "로봄 프리미엄";
export const REFUND_PROMISE = "결제 후 7일 안 전액 환불";

export type PremiumPlan = {
  id: "monthly" | "yearly" | "lifetime";
  name: string;
  price: number;
  period: string;
  note: string;
  badge?: string;
};

export const PREMIUM_PLANS: readonly PremiumPlan[] = [
  { id: "monthly", name: "프리미엄 월", price: 11900, period: "매달", note: "혜택 16가지 전부" },
  { id: "yearly", name: "프리미엄 연", price: 59900, period: "1년", note: "월로 5개월 값", badge: "추천" },
  { id: "lifetime", name: "프리미엄 평생", price: 99000, period: "한 번만", note: "첫 1,000명 · 그 뒤 129,000원", badge: "창립 러너" },
];

export const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;

/** 지금은 "프리미엄 사전 체험 이벤트" 기간. 정식 오픈 날은 아직 정해지지 않았다. 날짜·D-day·"몇 월 오픈"은 쓰지 않는다(24판 §15, 12/6 피리님 말). */
export const PREMIUM_STATUS = "프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정";
export const PREMIUM_EVENT_CHIP = "사전 체험 중";
export const PREMIUM_STATUS_SHORT = "곧 오픈";
export const PREMIUM_NOTIFY = "오픈하면 알림 받기";
export const PREMIUM_NOTIFY_MESSAGE = "알림은 새 로봄 앱에서 · 오픈 날 정해지면 2주 전·3일 전 알림";
/** 정식 오픈 스위치(원격 설정 premium_open). 오픈 전 한도 창의 주 버튼은 "오픈하면 알림 받기", 오픈 뒤 "프리미엄 보기"(24판 §2-2·§15-20). */
export const PREMIUM_OPEN = false;
/**
 * §15-20(12/6 밤 피리님 최종 "넉넉하게, 운영은 지킬 만큼"): 프리미엄(월·연·평생) 개수 한도. 무료는 조금 모자라게, 사전 체험은 무료 숫자.
 * 서버 plan_limits.pass_limit 과 같은 값(서버가 null 을 주면 무제한). 톡방·운영 숫자는 data/meet-preview 의 ROOM_LIMIT_PREMIUM·RUN_LIMIT_PREMIUM 과 같음(시험이 확인).
 */
export const PREMIUM_LIMITS = { chatRooms: 30, crewRoomsOwned: 5, meetupsHosting: 7, activePlans: 5, raceAlerts: 30, savedWorkouts: 100, placeRequests: 5 } as const;
/** 무료가 한도에 닿았을 때 한 줄: "프리미엄은 30개". */
export const premiumHas = (count: number) => `프리미엄은 ${count}개`;
/** 프리미엄 소개 혜택 줄(§15-6). */
export const PREMIUM_PERK_LINE = `톡방 ${PREMIUM_LIMITS.chatRooms}개 · 크루방 운영 ${PREMIUM_LIMITS.crewRoomsOwned}개`;
/** 사전 체험: 프리미엄 기능을 정해진 횟수만큼 써 보는 버튼. */
export const TASTE_LIMIT = 3;
export const tasteTryLabel = (left: number) => `사전 체험하기 (남은 ${left}/${TASTE_LIMIT})`;

/** 사전 체험 · 남은 개수: 이벤트 기간에 모두에게 열리는 개수(24판 §0 표). 무료 칸은 정식 오픈 뒤 기준. 서버가 개수를 센다. 날짜는 적지 않는다. */
export type TasteRow = { label: string; free: string; taste: string; premium: string };
export const TASTE_ROWS: readonly TasteRow[] = [
  { label: "달린 기록·기록 목록·상세", free: "전부", taste: "전부", premium: "전부" },
  { label: "달·해 분석", free: "최근 4주", taste: "전체 기간", premium: "전체 기간" },
  { label: "매주 바뀌는 맞춤 플랜", free: "1개", taste: "1개", premium: "매주 조정" },
  { label: "대회 맞춤 플랜", free: "없음", taste: "1개", premium: "대회마다" },
  { label: "달리는 중 페이스 코칭·지난번의 나와 달리기", free: "없음", taste: "5번 달리기까지", premium: "매번" },
  { label: "코치 목소리", free: "봄 1명", taste: "봄·한결", premium: "전부" },
  { label: "대회 기록 예측", free: "잰 거리 1개", taste: "전부", premium: "전부" },
  { label: "무리 신호·심박 구간 분석", free: "없음", taste: "있음", premium: "있음" },
  { label: "프리미엄 훈련법", free: "기본 훈련만", taste: "프리미엄 훈련 3개 골라 열기", premium: "전부" },
  { label: "러너 헬스 프로그램", free: "기본 6개", taste: "기본 6개 + 3개", premium: "전부" },
  { label: "내가 만든 훈련·루틴 저장", free: "3개씩", taste: "3개씩", premium: "100개씩" },
  { label: "대회 접수 알림", free: "3개", taste: "3개", premium: "30개" },
  { label: "톡방 참여", free: "3개", taste: "3개", premium: "30개" },
  { label: "동시에 여는 정모", free: "3개", taste: "3개", premium: "7개" },
  { label: "진행 중 플랜", free: "1개", taste: "1개", premium: "5개" },
  { label: "장소 추가 요청", free: "2개", taste: "2개", premium: "5개" },
  { label: "공유 카드 디자인", free: "기본 1종", taste: "기본 + 2종", premium: "전부" },
  { label: "앱 광고", free: "있음", taste: "없음", premium: "없음" },
];

export function mailto(subject: string) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
