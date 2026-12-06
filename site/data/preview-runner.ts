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
  phone: "갤럭시 S24",
  limits: { customPlans: 1, savedWorkouts: 3, chatRooms: 3, raceAlerts: 3 },
} as const;

export type PreviewRunner = typeof previewRunner;
