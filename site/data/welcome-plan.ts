// 가입 ③ 질문 3개의 선택지와, 오늘 첫 방문 "플랜 고르기 3개"(첫 5K · 10K 60분 · 하프)로 만드는 첫 플랜(REVISION_v24 §39).
// 가입 흐름에는 플랜 단계가 없다. 플랜은 오늘 화면에서 원하는 사람만 고른다.
// 앱의 플랜 엔진(packages/core)이 나오기 전까지 쓰는 "입문 안전 플랜" 판이다. 사이트의 기본 훈련법(data/workouts.ts) 이름을 쓴다.
// 질문 답은 plan_json.inputs 로 같이 저장해서, 앱이 같은 답으로 플랜을 다시 만들 수 있게 한다.

export const GOALS = [
  { key: "finish", title: "완주", sub: "끝까지 달리기", feedback: "완주, 가장 멋진 첫 목표예요" },
  { key: "record", title: "기록", sub: "더 빠르게", feedback: "기록은 쉬운 날이 쌓여야 줄어요" },
  { key: "health", title: "건강", sub: "꾸준히 몸 챙기기", feedback: "꾸준함이 제일 센 훈련이에요" },
  { key: "diet", title: "다이어트", sub: "가볍게 빼기", feedback: "오래 걷고 뛰는 날을 늘려요" },
  { key: "race", title: "대회", sub: "날짜 정하고 준비", feedback: "대회 날까지 거꾸로 짜 드려요" },
] as const;
export type GoalKey = (typeof GOALS)[number]["key"];

export const LEVELS = [
  { key: "none", title: "거의 못 달려요", sub: "걷기부터", feedback: "걷기부터 시작해도 충분해요" },
  { key: "10min", title: "10분쯤", sub: "쉬지 않고", feedback: "10분이면 출발선은 넘었어요" },
  { key: "30min", title: "30분쯤", sub: "쉬지 않고", feedback: "30분이면 10K도 멀지 않아요" },
  { key: "recent", title: "최근 기록", sub: "5K · 10K", feedback: "기록에 맞춰 페이스를 정해요" },
] as const;
export type LevelKey = (typeof LEVELS)[number]["key"];

/** 월(0) ~ 일(6). */
export const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;

export type QuizAnswers = { goal: GoalKey | null; level: LevelKey | null; days: number[]; raceId?: string | null; pick?: string };
export const DEFAULT_ANSWERS: QuizAnswers = { goal: null, level: null, days: [1, 3, 5] };

export const quizComplete = (answers: QuizAnswers) => Boolean(answers.goal && answers.level && answers.days.length >= 2);

export function daysFeedback(days: readonly number[]) {
  const rest = 7 - days.length;
  if (days.length < 2) return "두 번 이상 골라 주세요";
  if (days.length > 5) return "처음엔 주 5번까지가 안전해요";
  const sorted = [...days].sort((a, b) => a - b);
  const backToBack = sorted.some((day, index) => index > 0 && day - sorted[index - 1] === 1) || (sorted.includes(0) && sorted.includes(6));
  return backToBack ? `쉬는 날 ${rest}일 · 이틀 연속은 가볍게` : `쉬는 날 ${rest}일 · 하루씩 쉬어 딱 좋아요`;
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
  const goal = answers.goal ?? "finish";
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
    pick ? `'${shape.name}'을 골라서 ${shape.goalText}을 ${shape.weeks}주 뒤에 둬요` : `목표가 '${goalWord}'이라 ${shape.goalText}을 ${shape.weeks}주 뒤에 둬요`,
    `지금 '${levelWord}'에서 시작해서 한 주에 조금씩만 늘려요`,
    `${dayWords} 주 ${runDays.length}번, 사이사이 쉬는 날을 둬요`,
  ];
  const endOn = iso(new Date(today.getTime() + (shape.weeks * 7 - 1) * 86_400_000));
  return {
    name: shape.name, tier: shape.tier, weeks: shape.weeks, goalText: shape.goalText, reasons, week1, ladder: shape.ladder,
    startOn: iso(today), endOn, engineVersion: PLAN_ENGINE_VERSION, inputs: { goal, level, days: runDays, raceId: answers.raceId ?? null, ...(pick ? { pick } : {}) },
  };
}

/** 서버 plans.plan_json 으로 보낼 모양(40KB 한도 안). */
export function planJson(plan: PreviewPlan) {
  return { inputs: plan.inputs, name: plan.name, tier: plan.tier, weeks: plan.weeks, goal: plan.goalText, week1: plan.week1.map(({ day, date, title, minutes, detail, workoutId }) => ({ day, date, title, minutes, detail, workoutId })), ladder: plan.ladder, source: "web-today-pick" };
}
