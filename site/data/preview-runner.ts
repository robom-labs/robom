// 미리 보기용 러너 "피리"의 이야기. 디자인 보드와 같은 숫자를 쓴다. 진짜 회원 자료가 아니다.
// 새 앱이 나오면 이 파일 대신 로그인한 사람의 자료를 읽는다. 화면에는 늘 "미리 보기" 띠를 함께 보여 준다.
export const PREVIEW_NOTICE = "미리 보기 · 새 앱이 나오면 내 기록으로 바뀌어요";

export const previewRunner = {
  nickname: "피리",
  region: "서울 마포구",
  membership: "무료" as const,
  level: 23,
  xp: { now: 2340, next: 2600 },
  temperature: 38.2,
  tier: { running: "중급", strength: "중급", toNext: "고급까지 2:10" },
  best10k: "52:10",
  paces: { easy: "6:20~6:50", tempo: "5:25~5:35", interval1k: "4:45", half: "5:27", race10k: "5:13" },
  /** 보드의 '오늘'. 미리 보기 화면의 날짜 글자는 이 값을 쓴다. */
  today: { date: "2026-12-05", weekday: "토", clock: "오후 2:10", temp: 6, feel: 3, score: 74, bestWindow: "오후 4~6시", bestScore: 87 },
  plan: {
    name: "10K 50분 깨기",
    week: 4,
    weeks: 10,
    perWeek: 4,
    days: "화 이지 · 목 템포 · 토 롱런 · 일 회복",
    todaySession: { name: "롱런", minutes: 90, pace: "6:20~6:50" },
  },
  strengthProgram: { name: "러너 엉덩이 6주", week: 3, weeks: 6, perWeek: 2 },
  week: [
    { day: "월", date: "2026-11-30", title: "헬스 A", state: "done" },
    { day: "화", date: "2026-12-01", title: "이지런 40분", state: "done" },
    { day: "수", date: "2026-12-02", title: "헬스 B", state: "done" },
    { day: "목", date: "2026-12-03", title: "템포런 35분", state: "done" },
    { day: "금", date: "2026-12-04", title: "쉼", state: "rest" },
    { day: "토", date: "2026-12-05", title: "롱런 90분", state: "today" },
    { day: "일", date: "2026-12-06", title: "회복런 30분", state: "upcoming" },
  ] as const,
  /** 미리 보기 속 '내 대회'. 보드의 예시이며, 공식 날짜는 대회 자료(data/races.json)를 따른다. */
  myRace: { raceId: "ahn-jung-geun-peace-marathon", name: "제15회 안중근 평화 마라톤", distance: "하프", date: "2027-03-07", startTime: "08:00", venue: "여의도한강공원 물빛광장", dday: 92, goal: "1:55:00", forecast: "1:55:30" },
  season: { name: "겨울", km: 26, goalKm: 200 },
  year: { km: 1284, goalKm: 1300 },
  /** 미리 보기 속 대회 접수 알림(3개 한도 중). 진짜 대회 id. */
  raceAlerts: ["ahn-jung-geun-peace-marathon"] as readonly string[],
  streakWeeks: 6,
  /** 오늘 화면 미리 보기: 요일마다 할 일(이번 주 4주차 · 다음 주 5주차). 진짜 오늘 요일에 맞춰 보여 준다. */
  plan2: {
    thisWeek: ["gymA", "easy+gymB", "rest", "tempo", "rest", "long", "recovery"],
    nextWeek: ["gymA", "easy+gymB", "rest", "interval", "rest", "long*", "recovery"],
  },
  phone: "갤럭시 S24",
  limits: { customPlans: 1, savedWorkouts: 3, chatRooms: 3, raceAlerts: 3 },
} as const;

export type PreviewRunner = typeof previewRunner;

export type SessionKind = "long" | "easy" | "tempo" | "interval" | "recovery" | "gymA" | "gymB" | "rest";
export type Session = {
  kind: SessionKind;
  title: string;
  short: string;
  run: boolean;
  feel?: string;
  pace?: string;
  km?: number;
  minutes: number;
  segs: readonly { label: string; min: number; tone: "warm" | "main" | "cool" | "gym" }[];
  coach: string;
  /** 오늘 헬스·식단 한 줄 */
  tail: string;
};

/** 미리 보기 훈련 내용(예시 러너 피리의 10K 50분 깨기 플랜). */
export const SESSIONS: Record<SessionKind, Session> = {
  long: { kind: "long", title: "롱런 90분", short: "롱런\n90분", run: true, feel: "편하게", pace: "6:20~6:50", km: 13.8, minutes: 90, segs: [{ label: "천천히 5분", min: 5, tone: "warm" }, { label: "롱런 80분", min: 80, tone: "main" }, { label: "마무리 5분", min: 5, tone: "cool" }], coach: "이번 주 가장 긴 날이에요. 말할 수 있는 속도로, 오래 버티는 힘을 쌓아요.", tail: "롱런 전 식사 오후 1시 · 헬스 쉬는 날" },
  easy: { kind: "easy", title: "이지런 40분", short: "이지런\n6.0km", run: true, feel: "편하게", pace: "6:20~6:50", km: 6.0, minutes: 40, segs: [{ label: "천천히 5분", min: 5, tone: "warm" }, { label: "이지 30분", min: 30, tone: "main" }, { label: "마무리 5분", min: 5, tone: "cool" }], coach: "숨이 편한 속도로 다리를 풀어요. 대화가 될 만큼이면 충분해요.", tail: "달린 뒤 단백질 한 끼 · 저녁 헬스 B 25분" },
  tempo: { kind: "tempo", title: "템포런 35분", short: "템포런\n6.2km", run: true, feel: "조금 힘들게", pace: "5:25~5:35", km: 6.2, minutes: 35, segs: [{ label: "천천히 10분", min: 10, tone: "warm" }, { label: "템포 20분", min: 20, tone: "main" }, { label: "마무리 5분", min: 5, tone: "cool" }], coach: "말은 짧게 할 수 있는 속도예요. 마지막 5분이 제일 중요해요.", tail: "달리기 2시간 전 가벼운 간식 · 헬스 쉬는 날" },
  interval: { kind: "interval", title: "인터벌 1km × 5", short: "인터벌\n1km×5", run: true, feel: "힘들게", pace: "4:45", km: 8.0, minutes: 50, segs: [{ label: "천천히 12분", min: 12, tone: "warm" }, { label: "1km × 5", min: 30, tone: "main" }, { label: "마무리 8분", min: 8, tone: "cool" }], coach: "빠르게 1km, 천천히 2분. 다섯 번 모두 같은 속도가 목표예요.", tail: "달린 뒤 단백질 한 끼 · 헬스 쉬는 날" },
  recovery: { kind: "recovery", title: "회복런 30분", short: "회복런\n30분", run: true, feel: "아주 편하게", pace: "6:50~7:20", km: 4.3, minutes: 30, segs: [{ label: "회복 30분", min: 30, tone: "main" }], coach: "어제 롱런의 피로를 푸는 날이에요. 느려도 괜찮아요.", tail: "물 넉넉히 · 헬스 쉬는 날" },
  gymA: { kind: "gymA", title: "헬스 A 25분", short: "헬스 A\n25분", run: false, minutes: 25, segs: [{ label: "준비 5분", min: 5, tone: "warm" }, { label: "엉덩이·다리 15분", min: 15, tone: "gym" }, { label: "스트레칭 5분", min: 5, tone: "cool" }], coach: "러너 엉덩이 6주 · 3주차예요. 무게보다 바른 자세가 먼저예요.", tail: "단백질 한 끼 · 달리기 쉬는 날" },
  gymB: { kind: "gymB", title: "헬스 B 25분", short: "헬스 B\n25분", run: false, minutes: 25, segs: [{ label: "준비 5분", min: 5, tone: "warm" }, { label: "코어 15분", min: 15, tone: "gym" }, { label: "스트레칭 5분", min: 5, tone: "cool" }], coach: "코어가 단단하면 오래 달려도 자세가 안 무너져요.", tail: "단백질 한 끼" },
  rest: { kind: "rest", title: "쉬는 날", short: "쉼", run: false, minutes: 0, segs: [], coach: "쉬는 것도 훈련이에요. 가볍게 걷거나 스트레칭만 해요.", tail: "물 넉넉히 · 일찍 자기" },
};

/** 비 오는 날 바꿔 주는 실내 훈련. */
export const INDOOR: Session = { kind: "easy", title: "러닝머신 이지 40분", short: "러닝머신\n40분", run: true, feel: "편하게", pace: "6:20~6:50", km: 6.0, minutes: 40, segs: [{ label: "천천히 5분", min: 5, tone: "warm" }, { label: "이지 30분", min: 30, tone: "main" }, { label: "마무리 5분", min: 5, tone: "cool" }], coach: "밖은 비가 와요. 경사 1%로 맞추면 길에서 달리는 느낌과 비슷해요.", tail: "실내라 물 넉넉히 · 헬스 쉬는 날" };

/** "easy+gymB" → [이지런, 헬스 B], "long*" → 조정 제안이 붙은 롱런 */
export function sessionsOf(code: string) {
  const adjust = code.endsWith("*");
  return { adjust, list: code.replace("*", "").split("+").map((key) => SESSIONS[key as SessionKind]) };
}
