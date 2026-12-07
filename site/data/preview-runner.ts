// 미리 보기용 러너 "피리"의 이야기. 디자인 보드와 같은 숫자를 쓴다. 진짜 회원 자료가 아니다.
// 새 앱이 나오면 이 파일 대신 로그인한 사람의 자료를 읽는다. 화면에는 늘 "미리 보기" 띠를 함께 보여 준다.
// 날짜는 이야기 날짜(lib/preview-clock 의 PREVIEW_ANCHOR, 12/6 기준)로 적고, 화면은 미리 보기 시계로 민 날짜를 보여 준다.
// 이번 주 숫자·시즌·D-day 는 lib/preview-story 하나에서 계산한다. 내 대회 날짜는 진짜 날짜라 밀지 않는다.
import { PREVIEW_ANCHOR, type PreviewClock } from "../lib/preview-clock";
export const PREVIEW_NOTICE = "미리 보기 · 새 앱이 나오면 내 기록으로 바뀌어요";

/** 하프 기록 예측(분석 화면 lib/insights 의 예측과 같은 값, 하프는 1분 단위로 맞춤). 모든 화면이 이 값 하나를 쓴다.
 *  tests/insights.test.mjs 가 buildInsights(insightsPreview) 예측과 같은지 본다. */
export const PREVIEW_HALF_FORECAST_SEC = 6960;
export const PREVIEW_HALF_FORECAST = "1:56:00";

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
  /** 미리 보기 속 '오늘'의 이야기(날짜·요일은 미리 보기 시계 clock.day 를 쓴다). */
  today: { storyDate: PREVIEW_ANCHOR, clock: "오후 2:10", temp: 6, feel: 3, score: 74, bestWindow: "오후 4~6시", bestScore: 87 },
  plan: {
    name: "10K 50분 깨기",
    week: 4,
    weeks: 10,
    perWeek: 4,
    days: "화 이지 · 목 템포 · 토 롱런 · 일 회복",
    todaySession: { name: "롱런", minutes: 90, pace: "6:20~6:50" },
  },
  strengthProgram: { name: "러너 엉덩이 6주", week: 3, weeks: 6, perWeek: 2 },
  /** 이번 주(4주차). 토요일 롱런을 오늘(일)로 옮기고 회복런은 건너뜀(data/plan 의 PAST_MOVES·PAST_SKIPS 와 같은 이야기). */
  //  이야기 날짜(storyDate)라 화면에서는 previewWeek(clock)으로 민 날짜·요일을 쓴다.
  week: [
    { storyDate: "2026-11-30", title: "헬스 A", state: "done" },
    { storyDate: "2026-12-01", title: "이지런 40분", state: "done" },
    { storyDate: "2026-12-02", title: "쉼", state: "rest" },
    { storyDate: "2026-12-03", title: "템포런 35분", state: "done" },
    { storyDate: "2026-12-04", title: "쉼", state: "rest" },
    { storyDate: "2026-12-05", title: "옮김", state: "rest" },
    { storyDate: "2026-12-06", title: "롱런 90분", state: "today" },
  ] as const,
  /** 미리 보기 속 '내 대회'. 보드의 예시이며, 공식 날짜는 대회 자료(data/races.json)를 따른다. */
  myRace: { raceId: "ahn-jung-geun-peace-marathon", name: "제15회 안중근 평화 마라톤", distance: "하프", date: "2027-03-07", startTime: "08:00", venue: "여의도한강공원 물빛광장", goal: "1:55:00", forecast: PREVIEW_HALF_FORECAST },
  /** 겨울 시즌 이름·목표. 달린 거리는 lib/preview-story 의 PREVIEW_SEASON(플랜 기록에서 계산, 12.2km). */
  season: { name: "겨울", goalKm: 200 },
  year: { km: 1284, goalKm: 1300 },
  /** 미리 보기 속 대회 접수 알림(3개 한도 중). 진짜 대회 id. */
  raceAlerts: ["ahn-jung-geun-peace-marathon", "chuncheon-soyanggang-marathon"] as readonly string[],
  /** 미리 보기 속 들어가 있는 톡방(3개 한도 중 2개). 모임·톡방·설정이 같은 값(data/meet-preview 가 다시 내보냄). */
  chatRooms: ["mapo-hangang", "hapjeong-dawn"] as readonly string[],
  streakWeeks: 6,
  /** 오늘 화면 미리 보기: 요일마다 할 일(이번 주 4주차 · 다음 주 5주차). 미리 보기 시계의 요일에 맞춰 보여 준다.
   *  이번 주 토요일 롱런은 일요일(오늘)로 옮김("moved"), 회복런은 건너뜀. */
  plan2: {
    thisWeek: ["gymA", "easy+gymB", "rest", "tempo", "rest", "moved", "long"],
    nextWeek: ["gymA", "easy+gymB", "rest", "interval", "rest", "long*", "recovery"],
  },
  phone: "갤럭시 S24",
  limits: { customPlans: 1, savedWorkouts: 3, chatRooms: 3, raceAlerts: 3 },
} as const;

export type PreviewRunner = typeof previewRunner;

/** 이번 주(플랜 4주차) 7일: 민 날짜·요일. 첫날은 이야기 속 월요일(11/30)을 민 날, 마지막 날이 오늘. */
export const previewWeek = (clock: PreviewClock) => previewRunner.week.map((item) => ({ ...item, date: clock.at(item.storyDate), day: clock.weekdayOf(item.storyDate) }));

export type SessionKind = "long" | "easy" | "tempo" | "interval" | "recovery" | "gymA" | "gymB" | "rest" | "moved";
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
  /** 훈련을 다른 날로 옮긴 날(쉬는 날처럼 보이고 칸에는 "옮김"). */
  moved: { kind: "rest", title: "롱런 옮김", short: "옮김", run: false, minutes: 0, segs: [], coach: "롱런은 다음 날로 옮김.", tail: "물 넉넉히 · 일찍 자기" },
};

/** 비 오는 날 바꿔 주는 실내 훈련. */
export const INDOOR: Session = { kind: "easy", title: "러닝머신 이지 40분", short: "러닝머신\n40분", run: true, feel: "편하게", pace: "6:20~6:50", km: 6.0, minutes: 40, segs: [{ label: "천천히 5분", min: 5, tone: "warm" }, { label: "이지 30분", min: 30, tone: "main" }, { label: "마무리 5분", min: 5, tone: "cool" }], coach: "밖은 비가 와요. 경사 1%로 맞추면 길에서 달리는 느낌과 비슷해요.", tail: "실내라 물 넉넉히 · 헬스 쉬는 날" };

/** "easy+gymB" → [이지런, 헬스 B], "long*" → 조정 제안이 붙은 롱런 */
export function sessionsOf(code: string) {
  const adjust = code.endsWith("*");
  return { adjust, list: code.replace("*", "").split("+").map((key) => SESSIONS[key as SessionKind]) };
}
