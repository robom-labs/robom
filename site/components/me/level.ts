// 회원 레벨 한 곳(⑲ 62-2): 폰 머리줄 프로필 동그라미 · "나" 프로필 카드 · 내 정보(MeMember)가 같이 쓴다 — 새 계산을 따로 만들지 않는다.
// 웹에는 아직 달린 기록이 들어오지 않아(기록은 앱) 첫 달리기 전 그대로 Lv.1 · 띠 0 이다. 기록이 들어오면 여기 한 곳만 바꾼다.
export type MemberLevel = { level: number; pct: number };

export function memberLevel(): MemberLevel {
  return { level: 1, pct: 0 };
}

/** 레벨 딱지 글자(62-14 ③): 40px 프로필 = 숫자만 "12", 큰 자리 = "Lv12". */
export function levelTabText(level: number, small: boolean): string {
  return small ? String(level) : `Lv${level}`;
}
