// 모임 서버 스위치(원격 설정과 같은 이름). 처음 열 때는 둘 다 꺼 둔다(24판 §15-5, 12/6 피리님).
// 켜도 늘 지키는 안전 규칙: 만 19세 이상 · 3명 모여야 열림 · 1:1 없음 · 연락처 가림 · 제재 중 막힘.
export const MEET_FLAGS = {
  /** 켜면 크루방 만들기에 가입 14일 · Lv.5 또는 기록 10번 · 러닝 온도 37.0° · 90일 제재 없음 조건. */
  "crew.create_conditions": false,
  /** 켜면 정모 열기에 러닝 온도 38° 조건. */
  "meet.create_min_temp": false,
} as const;
export type MeetFlag = keyof typeof MEET_FLAGS;
export const flagOn = (flag: MeetFlag): boolean => MEET_FLAGS[flag];
