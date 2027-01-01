// 고객센터 자주 묻는 질문(LAYOUT_MAP 14 분류). 오늘 사실 그대로만: 결정 2(12/10) 새 앱이 나올 때까지 웹으로 끝까지 — 홈 화면에 두기로 앱처럼,
// 예전 러닝봄 앱(안드로이드)은 Google Play 에 그대로. 웹은 카카오·Google 가입(네이버는 검수 뒤), 결제는 없다.
// 탈퇴·환불·모임 안전 숫자는 data/legal.ts(처리방침·약관)와 같다.
// 답은 명사형으로 짧게(MASTER_PLAN §15-2). 모임 안전은 §15-5(1:1 대화 없음, 만 19세, 크루방 3명, 연락처 가림, 제재).
// 프리미엄은 "프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정"(날짜·D-day 없음). 연결은 갤럭시 워치·삼성 헬스 / 가민 / 애플워치 세 가지뿐.
// ㉒ §65-3: open 단계에는 "프리미엄과 결제" · "환불" 두 묶음과 프리미엄 숫자만 말하는 답(m4)을 숨기고, 섞인 답은 프리미엄 말을 뺀 글로 보인다.
// 지우지 않는다: PREMIUM_VISIBLE 이 참이면(paid) 옛 목록 그대로(faqFor(true)).
// ㉒ 22-W1(§65-3 다 · §65-4 · 시안 Free ⑥): open 단계 맨 앞에 "로봄은 무료인가요?" · "이용 한도가 있나요?" 두 질문. 한도 숫자는 lib/limits.ts 한 곳
// (약관 제11조 ⑥ 이 가리키는 글 · 숫자가 적히는 유일한 곳). 정해 둔 글이라 화면에서 data-copy="fixed"(fixed: true).
import { helpLimitRows, helpLimitsSameLine, type LimitRow } from "@/lib/limits";
import { PREMIUM_PLANS, PREMIUM_VISIBLE, REFUND_PROMISE, SUPPORT_EMAIL, won } from "@/lib/site";

const ALL_FAQ_CATS = ["계정과 로그인", "기록과 기기 연결", "훈련", "프리미엄과 결제", "환불", "대회와 코스", "모임과 신고"] as const;
export type FaqCat = (typeof ALL_FAQ_CATS)[number];
/** 프리미엄이 보일 때만 있는 묶음. */
export const PREMIUM_FAQ_CATS: readonly FaqCat[] = ["프리미엄과 결제", "환불"];
export type Faq = {
  id: string; cat: FaqCat; hot?: boolean; q: string; a: string; words?: string; link?: { href: string; label: string };
  /** 답 아래 줄(이름 · 값) — 이용 한도. */
  rows?: readonly LimitRow[];
  /** 정해 둔 글(§65-10 ⑩ 예외) — 글 규칙 검사에서 뺀다. */
  fixed?: boolean;
};

const price = (id: string) => won(PREMIUM_PLANS.find((plan) => plan.id === id)!.price);

const ALL_FAQS: readonly Faq[] = [
  { id: "a1", cat: "계정과 로그인", hot: true, q: "앱처럼 쓰려면?", a: "아이폰은 사파리 공유에서, 안드로이드는 크롬 메뉴에서 「홈 화면에 추가」를 누르세요.", words: "출시 다운로드 설치 앱 받기 플레이 홈 화면 바로가기", link: { href: "/get/runningbom/", label: "홈 화면에 두는 법" } },
  { id: "a2", cat: "계정과 로그인", q: "아이폰에서도 쓸 수 있나요?", a: "네. 아이폰 사파리에서 robom.kr을 열면 돼요. 오늘, 훈련, 대회, 코스, 기록을 모두 쓸 수 있어요.", words: "아이폰 iOS 애플 러닝봄 설치 사파리" },
  { id: "a3", cat: "계정과 로그인", q: "로그인이 안 돼요", a: "카카오나 Google로 로그인해요. 카카오톡이나 네이버 앱 안에서 막히면 기본 브라우저로 열어 보세요. 계속 안 되면 문의해 주세요.", words: "가입 카카오 네이버 구글", link: { href: "/races/", label: "대회 보기" } },
  { id: "a4", cat: "계정과 로그인", q: "앱과 웹은 같은 계정인가요?", a: "네. 같은 계정으로 로그인하면 돼요.", words: "미리 보기 피리 동기화" },
  { id: "a5", cat: "계정과 로그인", q: "탈퇴하면 내 자료는?", a: "설정의 계정에서 「계정 지우기」를 누르면 보통 15분 안에 지워져요. 되살릴 수 없고, 법으로 남겨야 하는 기록만 정해진 기간 동안 보관해요.", words: "탈퇴 계정 삭제 지우기 개인정보", link: { href: "/account/delete/", label: "계정 지우기 안내" } },
  { id: "a6", cat: "계정과 로그인", q: "웹은 내 정보를 어디에 저장하나요?", a: "현재 위치는 허락했을 때만 가까운 동네를 찾는 데 쓰고, 보내거나 저장하지 않아요. 화면 설정은 이 브라우저에 남고, 닉네임과 동네, 모임 기록은 로봄 서버에 저장해요. 정보를 팔지 않아요.", words: "개인정보 동네 저장", link: { href: "/privacy/", label: "개인정보 처리방침" } },

  { id: "b1", cat: "기록과 기기 연결", hot: true, q: "워치 기록은 어떻게 가져오나요?", a: "로봄 앱의 내 계정에서 헬스 커넥트를 연결하세요. 갤럭시 워치, 삼성 헬스, 가민이 헬스 커넥트에 남긴 달리기를 가져와요.", words: "워치 갤럭시 삼성 헬스 가민 애플 연동 연결" },
  { id: "b2", cat: "기록과 기기 연결", q: "웹에서 달리기를 시작하나요?", a: "휴대폰에서 돼요. 아래 가운데 시작 버튼을 누르고 훈련을 고르세요. 달린 거리와 길 재기는 로봄 앱에서 해요.", words: "타이머 기록 측정" },
  { id: "b3", cat: "기록과 기기 연결", q: "다른 워치도 되나요?", a: "지금은 갤럭시 워치와 삼성 헬스, 가민이에요. 다른 기기는 문의로 알려 주세요.", words: "워치 코로스 순토 폴라 연동" },
  { id: "b4", cat: "기록과 기기 연결", q: "러닝 점수는 어떻게 매기나요?", a: "고른 동네의 체감 온도, 바람, 비, 습도, 햇볕, 밝기로 0점부터 100점까지 매겨요.", words: "점수 날씨 오늘 동네" },

  { id: "t1", cat: "훈련", q: "훈련 계획은 어떻게 만드나요?", a: "훈련에서 한 주에 뛸 거리와 뛸 요일을 정하면 날마다 나눠 줘요. 하루 거리와 훈련 종류는 그날을 눌러 바꿔요.", words: "플랜 계획 대회 준비", link: { href: "/train/", label: "훈련 보기" } },
  { id: "t2", cat: "훈련", q: "헬스 계획도 짤 수 있나요?", a: "네. 헬스에서 요일마다 할 운동을 골라요. 기구, 덤벨, 맨몸 중에서 고를 수 있어요.", words: "근력 헬스 운동 덤벨 맨몸", link: { href: "/train/", label: "훈련 보기" } },
  { id: "t3", cat: "훈련", q: "PC에서 짠 훈련을 휴대폰에서 보려면?", a: "두 곳에서 같은 계정으로 로그인하면 돼요.", words: "플랜 휴대폰 PC 계획 로그인" },

  { id: "p1", cat: "프리미엄과 결제", hot: true, q: "결제는 어디서 하나요?", a: "지금은 결제 없음, 결제 방법은 정식 오픈 때 프리미엄 쪽과 여기에서 먼저 안내.", words: "결제 구독 카드 웹", link: { href: "/premium/", label: "프리미엄 보기" } },
  { id: "p2", cat: "프리미엄과 결제", q: "프리미엄 값은?", a: `정식 오픈 뒤 월 ${price("monthly")}, 연 ${price("yearly")}, 평생 ${price("lifetime")}(첫 1,000명, 그 뒤 129,000원), 세 가지 모두 같은 기능.`, words: "가격 요금 값 구독", link: { href: "/premium/", label: "프리미엄 보기" } },
  { id: "p3", cat: "프리미엄과 결제", q: "지금 프리미엄을 쓰나요?", a: "프리미엄 사전 체험 이벤트, 곧 정식 오픈 예정, 결제 없음, 정해진 개수만큼 프리미엄 기능 사전 체험, 오픈 날 정해지면 2주 전, 3일 전 알림.", words: "사전 체험 이벤트 오픈", link: { href: "/premium/", label: "사전 체험 개수" } },
  { id: "p4", cat: "프리미엄과 결제", hot: true, q: "해지는 어디서 하나요?", a: "Google Play › 정기 결제 › 로봄 해지, 결제한 기간 끝까지 프리미엄 그대로, 평생은 자동 결제 없음.", words: "해지 구독 취소 정기 결제" },
  { id: "p5", cat: "프리미엄과 결제", q: "웹에 광고가 있나요?", a: "없음. robom.kr 광고 없음.", words: "광고" },

  { id: "r1", cat: "환불", hot: true, q: "환불받을 수 있나요?", a: `${REFUND_PROMISE}, 월, 연, 평생 같음, 7일 뒤 환불 없음, 해지하면 다음 결제만 멈춤.`, words: "환불 취소 돈", link: { href: "/refund/", label: "환불 안내" } },
  { id: "r2", cat: "환불", q: "환불은 어디서 신청하나요?", a: `결제 후 7일 안, Google Play 주문 내역 또는 ${SUPPORT_EMAIL} 에 주문 번호, 요청 받은 날부터 3영업일 안 처리.`, words: "환불 신청 요청 메일", link: { href: "/refund/", label: "환불 안내" } },
  { id: "r3", cat: "환불", q: "환불하면 무엇이 달라지나요?", a: "프리미엄 자동 꺼짐, 평생 환불은 창립 러너 번호 반납, 기록, 레벨, 배지 그대로.", words: "환불 기록 배지" },

  { id: "c1", cat: "대회와 코스", q: "빠진 대회나 코스를 알리려면?", a: "문의하기로 알려 주세요. 확인하고 넣을게요.", words: "제보 추가 대회 장소 코스", link: { href: "#ask", label: "문의하기" } },
  { id: "c2", cat: "대회와 코스", q: "대회 날짜와 참가비는 믿을 만한가요?", a: "공식 사이트와 공개된 안내를 보고 정리해요. 접수하기 전에 공식 사이트에서 한 번 더 확인하세요.", words: "대회 날짜 참가비 접수" },
  { id: "c4", cat: "대회와 코스", q: "코스에 별점이 없는 이유", a: "진짜 후기가 모이기 전에는 별점을 보여 주지 않아요. 지어낸 숫자를 쓰지 않아요.", words: "후기 별점 리뷰" },

  { id: "m1", cat: "모임과 신고", hot: true, q: "1:1 대화가 있나요?", a: "없어요. 대화는 톡방에서만 해요.", words: "1:1 개인 메시지 DM 채팅 안전" },
  { id: "m2", cat: "모임과 신고", q: "모임은 몇 살부터?", a: "만 19세 이상이에요.", words: "나이 19세 미성년 모임 정모" },
  { id: "m3", cat: "모임과 신고", q: "새 톡방은 언제 열리나요?", a: "만든 사람을 포함해 3명이 모이면 열려요. 7일 안에 3명이 안 되면 저절로 닫혀요.", words: "크루방 톡방 만들기 열기 조건" },
  { id: "m4", cat: "모임과 신고", q: "톡방, 크루방은 몇 개까지?", a: "들어가는 톡방: 무료 3개, 프리미엄 30개, 운영하는 크루방: 무료 1개, 프리미엄 5개.", words: "톡방 크루방 한도 개수" },
  { id: "m5", cat: "모임과 신고", q: "연락처를 보내면?", a: "휴대폰 번호, 이메일, 계좌, 메신저 아이디, 외부 링크는 저절로 가려져요. 회비나 입금을 요구하는 글은 바로 신고함으로 가요.", words: "연락처 번호 카톡 오픈채팅 계좌 가림" },
  { id: "m6", cat: "모임과 신고", q: "제재는 어떻게 되나요?", a: "세 명이 신고하면 글이 먼저 가려지고, 운영자가 보고 정해요. 경고부터 1일, 3일, 7일, 30일, 영구 순서예요. 결정이 잘못됐다면 문의로 이의 신청을 해 주세요.", words: "제재 신고 차단 욕설 노쇼 정지" },
  { id: "m7", cat: "모임과 신고", q: "불편한 일 신고하기", a: `톡방의 글이나 러너 프로필에서 「신고」를 누르세요. ${SUPPORT_EMAIL}로 알려 주셔도 돼요. 누가 신고했는지는 상대에게 알리지 않아요.`, words: "신고 불편 괴롭힘" },
  { id: "m8", cat: "모임과 신고", q: "러닝 온도는 무엇인가요?", a: "함께 뛴 러너가 보는 매너 점수예요. 36.5도에서 시작하고 모임에서만 보여요.", words: "온도 매너 레벨" },
];

/** 프리미엄 숫자만 말하는 답: open 단계에는 숨김(이용 한도 안내는 22-W1 이 새로 넣음). */
const PREMIUM_ONLY_IDS: readonly string[] = ["m4"];
/** 프리미엄 말이 섞인 답: open 단계에는 그 말을 뺀 글. */
const OPEN_ANSWERS: Readonly<Record<string, string>> = {
};
const ALL_FAQ_KEYWORDS = ["환불", "워치", "해지", "훈련", "톡방", "탈퇴"];
const PREMIUM_FAQ_KEYWORDS: readonly string[] = ["환불", "해지"];

/** 22-W1: open 단계에만 맨 앞에 붙는 두 질문(시안 Free ⑥). freeOpen = 서버 스위치를 켜는 날 갈래(lib/limits LIMITS_FREE_OPEN). */
export function freeFaqs(freeOpen?: boolean): Faq[] {
  const same = helpLimitsSameLine(freeOpen);
  return [
    { id: "f1", cat: "계정과 로그인", hot: true, fixed: true, q: "로봄은 무료인가요?", a: "네. 지금은 로봄의 모든 기능을 무료로 쓸 수 있어요.", words: "무료 요금 가격 값 돈", link: { href: "/terms/", label: "이용약관" } },
    { id: "f2", cat: "모임과 신고", hot: true, fixed: true, q: "이용 한도가 있나요?", a: same ?? "", rows: helpLimitRows(freeOpen), words: "한도 개수 톡방 크루방 정모 도배 몇 개" },
  ];
}

/** 단계마다 고객센터 목록. visible = 프리미엄이 보이는가(PREMIUM_VISIBLE). 시험이 두 갈래를 다 본다. */
export function faqFor(visible: boolean) {
  if (visible) return { cats: [...ALL_FAQ_CATS] as FaqCat[], faqs: ALL_FAQS, keywords: ALL_FAQ_KEYWORDS };
  const cats = ALL_FAQ_CATS.filter((cat) => !PREMIUM_FAQ_CATS.includes(cat));
  const faqs = [...freeFaqs(), ...ALL_FAQS.filter((item) => !PREMIUM_FAQ_CATS.includes(item.cat) && !PREMIUM_ONLY_IDS.includes(item.id)).map((item) => (OPEN_ANSWERS[item.id] ? { ...item, a: OPEN_ANSWERS[item.id] } : item))];
  return { cats, faqs, keywords: ALL_FAQ_KEYWORDS.filter((word) => !PREMIUM_FAQ_KEYWORDS.includes(word)) };
}

const NOW = faqFor(PREMIUM_VISIBLE);
export const FAQ_CATS: readonly FaqCat[] = NOW.cats;
export const FAQS: readonly Faq[] = NOW.faqs;
/** 많이 찾는 말(검색 칩). 옛 목록: "환불", "워치", "해지", "플랜", "톡방", "탈퇴". */
export const FAQ_KEYWORDS: readonly string[] = NOW.keywords;
