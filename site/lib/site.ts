// 사이트 전체에서 쓰는 이름·주소·가격을 한곳에 둔다. 화면에 값을 직접 적지 않고 여기서 읽는다.
export const SITE_ORIGIN = "https://robom.kr";
export const SITE_NAME = "로봄";
export const SITE_TAGLINE = "달리는 모든 날의 러닝 코치, 로봄";
export const SUPPORT_EMAIL = "hello.robom@gmail.com";

/** 지금 Google Play에 올라와 있는 앱(대회 달력 앱). 새 로봄은 같은 앱의 업데이트로 나온다. */
export const PLAY_URL = "https://play.google.com/store/apps/details?id=kr.robom.runningbom";
/** 바뀌지 않는 설치 주소와 그 주소를 담은 QR(빌드 때 만든 SVG). */
export const INSTALL_URL = `${SITE_ORIGIN}/get/runningbom`;
export const INSTALL_QR_SRC = "/install/qr/runningbom.svg";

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

export function mailto(subject: string) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
