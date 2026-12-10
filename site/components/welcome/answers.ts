// 가입 답 한 창구(대개편 10 · code-map 3-1 "가입 답을 아무 데도 안 씀"). 가입 ③ 질문 4개(목표 · 지금 실력 · 주 몇 번 · 요일)의 답을
// 플랜 엔진(`data/plan-maker` MakerInput)·오늘·훈련 페이스가 같은 모양으로 읽게 여기 한 곳에서 넘긴다.
// - 서버 값: get_signup_state 의 quiz(= user_settings.settings.welcome_quiz). 화면은 `useSignupAnswers()`(./use-signup-answers) 하나만 부르면 된다.
// - 회원이 아니면(손님·확인 중) null — 예시 러너 값을 대신 넣지 않는다(빈칸은 받는 화면이 정한다).
// - 저장 번호: 요일 월 = 0 … 일 = 6(가입·플랜 엔진 같음). 화면에 보일 때만 useUnits().weekdays 순서로 바꾼다.
// 화면 없이 계산만 한다(단위 시험 tests/welcome-answers.test.mjs).
import { DAY_SETS, LEVEL_BASIS_10K, MAX_DAYS, MIN_DAYS, type MakerInput } from "../../data/plan-maker";
import { normalizeAnswers, type LevelKey, type QuizAnswers } from "../../data/welcome-plan";

/** 한 주 달리는 날 범위(플랜 엔진과 같음: 2~6일). */
export const MIN_RUN_DAYS = MIN_DAYS;
export const MAX_RUN_DAYS = MAX_DAYS;
/** ③ "주 몇 번" 고르는 칸. */
export const COUNT_CHOICES = [2, 3, 4, 5, 6] as const;

/** 질문마다 답을 쓰는 곳(누르는 것이 아니라 글자 안내). 실제로 읽는 곳만 적는다. */
export const QUESTION_USES = ["플랜 고를 때 써요", "플랜 강도에 써요", "플랜 횟수에 써요", "플랜 요일에 써요"] as const;

/** ② 실력 아래 한 줄. "최근 기록"은 아직 기록 칸이 없어서 "기록 기준"이라고 약속하지 않는다. */
const LEVEL_NOTE: Record<LevelKey, string> = {
  none: "걷뛰기부터 시작해요",
  "10min": "입문 강도로 시작해요",
  "30min": "초급 강도로 시작해요",
  recent: "중급 강도로 시작해요 · 기록은 플랜 만들 때 넣어요",
};
export const levelNote = (level: LevelKey) => LEVEL_NOTE[level];

/** 받은 답. 목표·실력 둘 다 비었으면(질문을 건너뜀) 답이 없는 것으로 본다. */
export function signupAnswers(raw: unknown): QuizAnswers | null {
  if (!raw || typeof raw !== "object") return null;
  const answers = normalizeAnswers(raw);
  return answers.goals.length === 0 && !answers.level ? null : answers;
}

/** 지금 실력 → 플랜 엔진 등급(0 입문 · 1 초급 · 2 중급 · 3 고급). "최근 기록"은 기록을 받기 전까지 중급 기준값. */
export const MAKER_LEVEL: Record<LevelKey, MakerInput["level"]> = { none: 0, "10min": 0, "30min": 1, recent: 2 };

/** 주 몇 번만 알 때 요일 묶음(플랜 엔진 DAY_SETS 그대로: 2~6번). */
export function daysForCount(count: number): number[] {
  const safe = Math.min(MAX_RUN_DAYS, Math.max(MIN_RUN_DAYS, Math.round(count)));
  return [...DAY_SETS[safe]];
}

export type MakerSeed = Pick<MakerInput, "goals" | "level" | "weekdays" | "recent10k"> & { basis10k: number; raceId: string | null };
/**
 * 가입 답 → 플랜 엔진 입력 중 가입에서 아는 칸. 거리·기간·대회 날짜·목표 기록은 플랜 만들기 화면이 정한다.
 * `makePlan({ ...화면 값, ...makerSeed(answers) })` 처럼 그대로 펼쳐 쓰면 된다. basis10k = 페이스 기준 10K 기록(초).
 */
export function makerSeed(answers: QuizAnswers): MakerSeed {
  const level = MAKER_LEVEL[answers.level ?? "none"];
  const days = [...new Set(answers.days)].filter((day) => day >= 0 && day <= 6).sort((a, b) => a - b);
  const weekdays = days.length >= MIN_RUN_DAYS ? days.slice(0, MAX_RUN_DAYS) : daysForCount(3);
  return { goals: [...answers.goals], level, weekdays, recent10k: null, basis10k: LEVEL_BASIS_10K[level], raceId: answers.raceId ?? null };
}

/** "다음"이 꺼진 이유 한 줄(다 골랐으면 null). focus 를 주면 그 문항만(폰: 0 = ①, 1 = ②, 2 = ③·④). */
export function quizReason(answers: QuizAnswers, focus?: number): string | null {
  const pick: string[] = [];
  if ((focus === undefined || focus === 0) && answers.goals.length === 0) pick.push("1번 목표");
  if ((focus === undefined || focus === 1) && !answers.level) pick.push("2번 실력");
  const days = (focus === undefined || focus === 2) && answers.days.length < MIN_RUN_DAYS;
  // 받침에 맞춰 "을/를": 마지막이 실력(받침 있음)이면 "을", 목표면 "를".
  const particle = pick.at(-1)?.endsWith("실력") ? "을" : "를";
  const parts = [pick.length ? `${pick.join(" · ")}${particle} 골라 주세요` : "", days ? `4번 요일을 ${MIN_RUN_DAYS}일 이상 골라 주세요` : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
