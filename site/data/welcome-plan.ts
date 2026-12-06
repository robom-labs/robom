// 가입 ③ 질문 3개의 선택지와, 오늘 첫 방문 "플랜 고르기 3개"(첫 5K · 10K 60분 · 하프)로 만드는 첫 플랜(REVISION_v24 §39).
// 가입 흐름에는 플랜 단계가 없다. 플랜은 오늘 화면에서 원하는 사람만 고른다.
// 앱의 플랜 엔진(packages/core)이 나오기 전까지 쓰는 "입문 안전 플랜" 판이다. 사이트의 기본 훈련법(data/workouts.ts) 이름을 쓴다.
// 질문 답은 plan_json.inputs 로 같이 저장해서, 앱이 같은 답으로 플랜을 다시 만들 수 있게 한다.

export const GOALS = [
  { key: "finish", title: "완주", sub: "끝까지 달리기", use: "첫 5K · 10K" },
  { key: "record", title: "기록", sub: "더 빠르게", use: "기록 예측" },
  { key: "health", title: "건강", sub: "꾸준히 몸 챙기기", use: "걷뛰기 · 심박 구간" },
  { key: "diet", title: "다이어트", sub: "가볍게 빼기", use: "헬스 · 식단 연결" },
  { key: "race", title: "대회", sub: "날짜 맞춰 준비", use: "대회 카드 먼저" },
] as const;
export type GoalKey = (typeof GOALS)[number]["key"];
/** 목표는 1~3개(MASTER_PLAN §15-3). */
export const MAX_GOALS = 3;

export const LEVELS = [
  { key: "none", title: "처음", sub: "걷기부터", use: "걷뛰기부터" },
  { key: "10min", title: "10분쯤", sub: "쉬지 않고", use: "입문 페이스" },
  { key: "30min", title: "30분쯤", sub: "쉬지 않고", use: "초급 페이스" },
  { key: "recent", title: "최근 기록", sub: "5K · 10K", use: "기록 기준 페이스" },
] as const;
export type LevelKey = (typeof LEVELS)[number]["key"];

/** 질문마다 "쓰는 곳" 칩(§15-3). */
export const QUIZ_USES = ["→ 추천 플랜 · 훈련", "→ 페이스 구간", "→ 플랜 요일 · 알림"] as const;

/** 월(0) ~ 일(6). */
export const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;

/** 질문 3개 답. 서버 user_settings.settings.welcome_quiz = { goals[], level, days[], race_id } 로 저장(오늘·플랜 화면이 읽음). */
export type QuizAnswers = { goals: GoalKey[]; level: LevelKey | null; days: number[]; raceId?: string | null; pick?: string };
export const DEFAULT_ANSWERS: QuizAnswers = { goals: [], level: null, days: [1, 3, 5] };

export const quizComplete = (answers: QuizAnswers) => answers.goals.length >= 1 && answers.goals.length <= MAX_GOALS && Boolean(answers.level) && answers.days.length >= 2;

/** 서버·예전 초안의 답을 지금 모양으로(예전 goal 하나 → goals 배열). */
export function normalizeAnswers(raw: unknown): QuizAnswers {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const keys = GOALS.map((item) => item.key as string);
  const list = Array.isArray(value.goals) ? value.goals : typeof value.goal === "string" ? [value.goal] : [];
  const goals = [...new Set(list.filter((item): item is GoalKey => typeof item === "string" && keys.includes(item)))].slice(0, MAX_GOALS);
  const level = LEVELS.some((item) => item.key === value.level) ? (value.level as LevelKey) : null;
  const days = Array.isArray(value.days) ? [...new Set(value.days.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b) : DEFAULT_ANSWERS.days;
  const raceId = typeof value.raceId === "string" ? value.raceId : typeof value.race_id === "string" ? value.race_id : null;
  return { goals, level, days, raceId };
}

export function daysFeedback(days: readonly number[]) {
  const rest = 7 - days.length;
  if (days.length < 2) return "2일 이상 선택";
  if (days.length > 5) return `주 ${days.length}회 · 처음엔 5회까지 권장`;
  const sorted = [...days].sort((a, b) => a - b);
  const backToBack = sorted.some((day, index) => index > 0 && day - sorted[index - 1] === 1) || (sorted.includes(0) && sorted.includes(6));
  return backToBack ? `주 ${days.length}회 · 쉬는 날 ${rest}일 · 이틀 연속은 가볍게` : `주 ${days.length}회 · 쉬는 날 ${rest}일 · 하루씩 쉼`;
}

/** 목표에 맞춘 "플랜 고르기 3개" 순서(§15-3): 대회 → 하프 먼저, 기록 → 10K 먼저, 그 밖 → 첫 5K 먼저. */
export function orderedPicks(goals: readonly string[]) {
  const first = goals.includes("race") ? "half" : goals.includes("record") ? "10k" : "5k";
  return [...PLAN_PICKS].sort((a, b) => Number(b.key === first) - Number(a.key === first));
}

export type PlanSession = { day: number; date: string; title: string; minutes: number; detail: string; workoutId: string; today: boolean };
export type PreviewPlan = {
  name: string;
  tier: "입문" | "초급" | "중급";
  weeks: number;
  goalText: string;
  reasons: [string, string, string];
  week1: PlanSession[];
  ladder: { week: number; text: string }[];
  startOn: string;
  endOn: string;
  engineVersion: number;
  inputs: QuizAnswers;
};

export const PLAN_ENGINE_VERSION = 1;

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}
/** 한국 날짜(UTC+9) 기준 오늘. */
export function kstToday(now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3_600_000);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
}
const weekdayOf = (date: Date) => (date.getUTCDay() + 6) % 7;

/** 오늘 첫 방문 L2 "플랜 고르기 3개". */
export const PLAN_PICKS = [
  { key: "5k", title: "첫 5K", sub: "걷뛰기부터 8주" },
  { key: "10k", title: "10K 60분", sub: "30분 달리면 8주" },
  { key: "half", title: "하프", sub: "10K 달리면 12주" },
] as const;
export type PlanPick = (typeof PLAN_PICKS)[number]["key"];

type Shape = { name: string; tier: PreviewPlan["tier"]; weeks: number; goalText: string; base: { title: string; minutes: number; detail: string; workoutId: string }; long?: { title: string; minutes: number; detail: string; workoutId: string }; ladder: { week: number; text: string }[] };

function shapeForPick(pick: PlanPick): Shape {
  if (pick === "5k") return shapeFor("finish", "none");
  if (pick === "10k") return { ...shapeFor("finish", "30min"), name: "10K 60분", goalText: "10K 60분 안에" };
  return {
    name: "하프 완주", tier: "중급", weeks: 12, goalText: "하프 21.1km 완주",
    base: { title: "이지런", minutes: 40, detail: "말할 수 있는 속도로 · 끝나고 스트라이드 4번", workoutId: "easy-run" },
    long: { title: "롱런", minutes: 70, detail: "한 주에서 가장 긴 달리기 · 천천히", workoutId: "long-run" },
    ladder: [{ week: 1, text: "롱런 70분" }, { week: 6, text: "롱런 100분" }, { week: 12, text: "하프 완주" }],
  };
}

function shapeFor(goal: GoalKey, level: LevelKey): Shape {
  if (level === "none") {
    return {
      name: goal === "diet" ? "걷뛰기로 가볍게" : "첫 5K 완주", tier: "입문", weeks: 8, goalText: "5K 쉬지 않고 완주",
      base: { title: "걷뛰기", minutes: 30, detail: "걷기 5분 · 1분 뛰고 2분 걷기 × 6 · 걷기 5분", workoutId: "run-walk" },
      ladder: [{ week: 1, text: "뛰기 1분" }, { week: 4, text: "뛰기 5분" }, { week: 8, text: "뛰기 25분" }],
    };
  }
  if (level === "10min") {
    return {
      name: goal === "record" ? "5K 기록 다지기" : "30분 쉬지 않고", tier: "입문", weeks: 8, goalText: goal === "record" ? "5K 기록 재기" : "30분 쉬지 않고 달리기",
      base: { title: "이지런", minutes: 30, detail: "걷기 5분 · 뛰기 5분 걷기 1분 × 3 · 걷기 5분", workoutId: "easy-run" },
      ladder: [{ week: 1, text: "뛰기 5분 × 3" }, { week: 4, text: "뛰기 12분 × 2" }, { week: 8, text: "뛰기 30분" }],
    };
  }
  const record = goal === "record" || goal === "race" || level === "recent";
  return {
    name: record ? "10K 기록 줄이기" : "10K 완주", tier: level === "recent" ? "중급" : "초급", weeks: level === "recent" ? 10 : 8, goalText: record ? "10K 기록 재기" : "10K 완주",
    base: { title: "이지런", minutes: 35, detail: "말할 수 있는 속도로 · 끝나고 스트라이드 4번", workoutId: "easy-run" },
    long: { title: "롱런", minutes: 50, detail: "한 주에서 가장 긴 달리기 · 천천히", workoutId: "long-run" },
    ladder: [{ week: 1, text: "롱런 50분" }, { week: 4, text: "롱런 65분" }, { week: level === "recent" ? 10 : 8, text: "10K 재기" }],
  };
}

/** 답(+ 고른 플랜) → 첫 플랜. 같은 답이면 늘 같은 결과(날짜만 오늘 기준). */
export function buildPreviewPlan(answers: QuizAnswers, today = kstToday(), pick?: PlanPick): PreviewPlan {
  const goal: GoalKey = answers.goals[0] ?? "finish";
  const level = answers.level ?? "none";
  const days = [...new Set(answers.days.filter((day) => day >= 0 && day <= 6))].sort((a, b) => a - b);
  const runDays = days.length >= 2 ? days.slice(0, 5) : [1, 3, 5];
  const shape = pick ? shapeForPick(pick) : shapeFor(goal, level);

  const week1: PlanSession[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(today.getTime() + offset * 86_400_000);
    const day = weekdayOf(date);
    if (!runDays.includes(day)) continue;
    const isLong = shape.long && day === runDays.at(-1) && runDays.length >= 3;
    const pick = isLong ? shape.long! : shape.base;
    const first = week1.length === 0;
    week1.push({ day, date: iso(date), title: first ? `첫 달리기 · ${pick.title}` : pick.title, minutes: pick.minutes, detail: pick.detail, workoutId: pick.workoutId, today: offset === 0 });
  }

  const goalWord = GOALS.find((item) => item.key === goal)!.title;
  const levelWord = LEVELS.find((item) => item.key === level)!.title;
  const dayWords = runDays.map((day) => WEEKDAYS[day]).join("·");
  const reasons: [string, string, string] = [
    `${pick ? shape.name : `목표 ${goalWord}`} · ${shape.weeks}주 뒤 ${shape.goalText}`,
    `지금 ${levelWord} · 한 주에 조금씩`,
    `${dayWords} · 주 ${runDays.length}회`,
  ];
  const endOn = iso(new Date(today.getTime() + (shape.weeks * 7 - 1) * 86_400_000));
  return {
    name: shape.name, tier: shape.tier, weeks: shape.weeks, goalText: shape.goalText, reasons, week1, ladder: shape.ladder,
    startOn: iso(today), endOn, engineVersion: PLAN_ENGINE_VERSION, inputs: { goals: answers.goals.length ? answers.goals : [goal], level, days: runDays, raceId: answers.raceId ?? null, ...(pick ? { pick } : {}) },
  };
}

/** 서버 plans.plan_json 으로 보낼 모양(40KB 한도 안). */
export function planJson(plan: PreviewPlan) {
  return { inputs: plan.inputs, name: plan.name, tier: plan.tier, weeks: plan.weeks, goal: plan.goalText, week1: plan.week1.map(({ day, date, title, minutes, detail, workoutId }) => ({ day, date, title, minutes, detail, workoutId })), ladder: plan.ladder, source: "web-today-pick" };
}
