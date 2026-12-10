// 내 정보 › 내 목표: 가입 질문 3개(MASTER_PLAN §15-3)와 같은 답을 보고 바꾼다.
// 값과 열쇠는 s4-auth 의 data/welcome-plan.ts(GOALS·LEVELS·WEEKDAYS·MAX_GOALS)와 같다.
// 서버 저장 모양도 같다: user_settings.settings.welcome_quiz = { goals[], level, days[], race_id } (s4-auth lib/auth saveQuizAnswers·state.quiz).
// 합칠 때 data/welcome-plan.ts 가 들어오면 이 파일의 목록은 그 파일을 다시 내보내도 된다(열쇠가 같아 자료는 그대로 쓰인다).

export const GOAL_OPTIONS = [
  { key: "finish", title: "완주", sub: "끝까지 달리기" },
  { key: "record", title: "기록", sub: "더 빠르게" },
  { key: "health", title: "건강", sub: "꾸준히 몸 챙기기" },
  { key: "diet", title: "다이어트", sub: "가볍게 빼기" },
  { key: "race", title: "대회", sub: "날짜 맞춰 준비" },
] as const;
export type GoalKey = (typeof GOAL_OPTIONS)[number]["key"];
export const MAX_GOALS = 3;

export const LEVEL_OPTIONS = [
  { key: "none", title: "처음", sub: "걷기부터" },
  { key: "10min", title: "10분쯤", sub: "쉬지 않고" },
  { key: "30min", title: "30분쯤", sub: "쉬지 않고" },
  { key: "recent", title: "최근 기록", sub: "5K · 10K" },
] as const;
export type LevelKey = (typeof LEVEL_OPTIONS)[number]["key"];

/** 월(0) ~ 일(6). */
export const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;
export const MIN_DAYS = 2;
export const MAX_DAYS = 6;

/** 질문마다 "쓰는 곳"(§15-3). */
export const GOAL_USES = { goals: "→ 추천 플랜 · 훈련", level: "→ 페이스 구간", days: "→ 플랜 요일 · 알림" } as const;

/** monthKm: 한 달 거리 목표(km). 적지 않았으면 null — 기록 화면은 근거 없는 목표를 만들지 않는다(§49). */
export type GoalAnswers = { goals: GoalKey[]; level: LevelKey | null; days: number[]; raceId: string | null; monthKm: number | null };
export const MONTH_KM_MIN = 10;
export const MONTH_KM_MAX = 500;
/** 적은 글자 → 목표 km(범위 밖·숫자 아님이면 null). */
export const parseMonthKm = (value: unknown): number | null => {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isFinite(n) && n >= MONTH_KM_MIN && n <= MONTH_KM_MAX ? Math.round(n) : null;
};

/** 미리 보기 러너 피리의 답(기록·대회 · 최근 기록 · 화목토일 = 플랜 "화 이지 · 목 템포 · 토 롱런 · 일 회복"). */
export const PREVIEW_ANSWERS: GoalAnswers = { goals: ["record", "race"], level: "recent", days: [1, 3, 5, 6], raceId: "ahn-jung-geun-peace-marathon", monthKm: null };

/** 서버·예전 모양(goal 하나, race_id)을 지금 모양으로. s4-auth normalizeAnswers 와 같은 규칙. */
export function normalizeGoals(raw: unknown, fallback: GoalAnswers = PREVIEW_ANSWERS): GoalAnswers {
  if (!raw || typeof raw !== "object") return fallback;
  const value = raw as Record<string, unknown>;
  const keys = GOAL_OPTIONS.map((item) => item.key as string);
  const list = Array.isArray(value.goals) ? value.goals : typeof value.goal === "string" ? [value.goal] : [];
  const goals = [...new Set(list.filter((item): item is GoalKey => typeof item === "string" && keys.includes(item)))].slice(0, MAX_GOALS);
  const level = LEVEL_OPTIONS.some((item) => item.key === value.level) ? (value.level as LevelKey) : null;
  const days = Array.isArray(value.days) ? [...new Set(value.days.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b) : fallback.days;
  const raceId = typeof value.race_id === "string" ? value.race_id : typeof value.raceId === "string" ? value.raceId : null;
  const monthKm = parseMonthKm(value.month_km ?? value.monthKm);
  return { goals, level, days, raceId, monthKm };
}

/** 서버에 보내는 모양(save_welcome_quiz 의 p_answers). */
export function toServerShape(answers: GoalAnswers) {
  return { goals: answers.goals, level: answers.level, days: answers.days, race_id: answers.raceId, ...(answers.monthKm != null ? { month_km: answers.monthKm } : {}) };
}

export const goalsValid = (answers: GoalAnswers) => answers.goals.length >= 1 && answers.goals.length <= MAX_GOALS && Boolean(answers.level) && answers.days.length >= MIN_DAYS && answers.days.length <= MAX_DAYS;

export const sameGoals = (a: GoalAnswers, b: GoalAnswers) => a.level === b.level && a.raceId === b.raceId && a.monthKm === b.monthKm && a.goals.join() === b.goals.join() && a.days.join() === b.days.join();

/** 요일 보이는 순서(설정 › 표시 주 시작). 저장 번호는 그대로(월 = 0 … 일 = 6). */
export const dayOrder = (weekStart: "mon" | "sun" = "mon"): readonly number[] => (weekStart === "sun" ? [6, 0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]);

/** "주 4회 · 화목토일" — 주 시작 순서대로(일요일 시작이면 "일화목토"). */
export const daysLabel = (days: readonly number[], order: readonly number[] = dayOrder("mon")) => `주 ${days.length}회 · ${order.filter((day) => days.includes(day)).map((day) => WEEKDAYS[day]).join("")}`;
export const goalsLabel = (goals: readonly GoalKey[]) => goals.map((key) => GOAL_OPTIONS.find((item) => item.key === key)!.title).join(" · ");
export const levelLabel = (level: LevelKey | null) => LEVEL_OPTIONS.find((item) => item.key === level)?.title ?? "";
