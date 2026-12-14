// ㉒ 22-W1(REVISION §65-4): 피리님이 정한 안내 글 — 글자 · 느낌표까지 그대로. 고치거나 늘리지 않는다.
// 자리는 내 정보 맨 아래 · 설정 "이용 안내" 두 곳뿐(앱 계정 화면은 앱 방). 달리는 화면 · 팝업 · 띠 · 알림 · 첫 화면 · 오늘에는 넣지 않는다.
// 프리미엄이 보이는 단계(paid)에는 "모든 기능 무료"가 사실이 아니라 그리지 않는다(open · notice 는 무료 그대로).
import { PREMIUM_VISIBLE } from "./site";

export const FREE_NOTICE_LEAD = "지금은 로봄의 모든 기능을 무료로 마음껏 경험해 보세요!";
export const FREE_NOTICE_SUB = "달리고, 기록하고, 함께 나누는 모든 걸 열어 두었어요.";
export const FREE_NOTICE_VISIBLE = !PREMIUM_VISIBLE;
