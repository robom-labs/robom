// 플랜 화면 미리 보기 자료: 예시 러너 피리의 "10K 50분 깨기" 10주 플랜(디자인 보드 PcPlan 과 같은 숫자).
// 진짜 회원 자료가 아니다. 새 앱이 나오면 로그인한 사람의 플랜으로 바뀐다. 이름·주차·내 대회는 preview-runner 를 따른다.
import { addDays, makePlan, type GoalKey, type PhaseKey } from "./plan-maker";
import { previewRunner } from "./preview-runner";
import { PREVIEW_ANCHOR, type PreviewClock, type Weekday } from "../lib/preview-clock";
import { calendarWeekNumber, daysUntil, sundayIndex, weekSunday } from "../lib/dates";

// 플랜 자료의 날짜는 이야기 날짜(lib/preview-clock 의 PREVIEW_ANCHOR = 12/6 기준)다. 주·칸 번호(4주차 7번째 날 = 오늘)는 날짜와 상관없이
// 늘 같고, 화면의 날짜·요일 이름은 미리 보기 시계로 민다(planDayNames · planDate).
/** 미리 보기의 오늘(이야기 날짜). */
export const PLAN_TODAY = PREVIEW_ANCHOR;
/** 1주차 첫날(이야기 날짜, 이야기 속 월요일). */
export const PLAN_START = "2026-11-09";
/** 오늘이 플랜 주의 몇 번째 날인지(0 = 주 첫날). 늘 6(주 마지막 날 롱런). */
export const PLAN_TODAY_DAY = daysUntil(PLAN_TODAY, PLAN_START) % 7;
export const PLAN_WEEKS = previewRunner.plan.weeks;
export const PLAN_NOW_WEEK = previewRunner.plan.week;

export type RunKind = "easy" | "long" | "rec" | "jog" | "tempo" | "rp" | "int" | "test";
export type Reps = { d: number; n: number; off: number; p: number };
/** 달린 기록(기록 화면과 같은 숫자): 시간·페이스·심박(없으면 0). */
export type RunRecord = { time: string; pace: string; hr: number };

export type PlanSession = {
  /** 주 번호(1부터)와 원래 요일(0 = 월). */
  week: number;
  day: number;
  kind: RunKind;
  min: number;
  km: number;
  reps?: Reps;
  record?: RunRecord;
  /** 10K 측정에서 잰 기록. */
  result?: string;
  /** 매주 자동 조정이 내놓은 줄인 시간(프리미엄). */
  adjust?: number;
};

const I1: Reps = { d: 1000, n: 5, off: 150, p: 285 };
const I8: Reps = { d: 800, n: 6, off: 120, p: 280 };
type Row = [day: number, kind: RunKind, min: number, km: number, extra?: Partial<PlanSession>];
const rec = (time: string, pace: string, hr = 0): Partial<PlanSession> => ({ record: { time, pace, hr } });

// 주마다 [요일, 종류, 분, km]. km 는 피리 페이스(편하게 6:27 · 템포 5:30 · 인터벌 4:45 · 목표 5:00)로 계산한 값.
const ROWS: Row[][] = [
  [[1, "easy", 40, 6.0, rec("40:30", "6:45", 136)], [3, "tempo", 30, 5.0, rec("28:20", "5:40", 155)], [5, "long", 70, 11.0, rec("1:13:42", "6:42", 139)], [6, "rec", 30, 4.0, rec("28:08", "7:02")]],
  [[1, "easy", 40, 6.0, rec("40:12", "6:42")], [3, "test", 67, 10.0, { result: "52:10", ...rec("52:10", "5:13") }], [5, "long", 75, 11.6, rec("1:17:40", "6:42", 141)], [6, "rec", 30, 4.2]],
  [[1, "easy", 40, 6.0, rec("40:20", "6:43")], [3, "tempo", 30, 5.4, rec("30:14", "5:36", 157)], [5, "long", 85, 12.9, rec("1:25:08", "6:36", 142)], [6, "rec", 30, 4.3, rec("30:06", "7:00")]],
  [[1, "easy", 40, 6.0, rec("40:05", "6:41", 138)], [3, "tempo", 35, 6.2, rec("35:02", "5:39", 156)], [5, "long", 90, 13.8], [6, "rec", 30, 4.2]],
  [[1, "easy", 40, 6.0], [3, "int", 50, 8.8, { reps: I1 }], [5, "long", 90, 13.8, { adjust: 80 }], [6, "rec", 30, 4.2]],
  [[1, "easy", 40, 6.0], [3, "int", 50, 8.8, { reps: I8 }], [5, "long", 85, 13.0], [6, "rec", 25, 3.5]],
  [[1, "easy", 45, 6.8], [3, "rp", 40, 7.3], [5, "long", 90, 13.8], [6, "rec", 35, 4.9]],
  [[1, "easy", 40, 6.0], [3, "rp", 40, 7.3], [5, "long", 80, 12.3], [6, "rec", 30, 4.2]],
  [[1, "easy", 45, 6.8], [3, "tempo", 25, 4.2], [5, "long", 60, 9.2], [6, "rec", 35, 4.9]],
  [[1, "easy", 20, 3.1], [3, "jog", 15, 2.0], [5, "jog", 15, 2.0], [6, "test", 65, 10.0]],
];

export const SESSIONS: readonly PlanSession[] = ROWS.flatMap((rows, index) => rows.map(([day, kind, min, km, extra]) => ({ week: index + 1, day, kind, min, km, ...extra })));
export const sessionKey = (session: Pick<PlanSession, "week" | "day">) => `${session.week}-${session.day}`;

/** 이미 정한 일: 2주차는 목요일 10K 측정을 금요일에, 토요일 롱런을 일요일에 달렸고 회복런은 건너뛰었다.
 *  4주차(이번 주)도 토요일 롱런을 오늘(일)로 옮기고 회복런은 건너뜀. */
export const PAST_MOVES: Readonly<Record<string, number>> = { "2-3": 4, "2-5": 6, "2-6": 5, "4-5": 6, "4-6": 5 };
export const PAST_SKIPS: readonly string[] = ["2-6", "4-6"];

export type Phase = { key: "base" | "speed" | "race" | "taper"; name: string; from: number; to: number };
export const PHASES: readonly Phase[] = [
  { key: "base", name: "바탕", from: 1, to: 4 },
  { key: "speed", name: "스피드", from: 5, to: 6 },
  { key: "race", name: "대회 연습", from: 7, to: 8 },
  { key: "taper", name: "줄이기", from: 9, to: 10 },
];
export const phaseOf = (week: number) => PHASES.find((phase) => week >= phase.from && week <= phase.to)!;

/** 주마다 핵심 훈련 한 줄. */
export const WEEK_KEY = ["", "템포런 30분 · 롱런 70분", "10K 기록 측정 · 롱런 75분", "템포런 30분 · 롱런 85분", "템포런 35분 · 롱런 90분", "인터벌 1km × 5 · 롱런 90분", "800m × 6 · 롱런 85분", "대회 페이스 40분 · 롱런 90분", "대회 페이스 40분 · 롱런 80분", "템포런 25분 · 롱런 60분", "가볍게 3번 · 10K 기록 측정"];

/** 같이 하는 헬스(러너 엉덩이 6주): 2~7주차 월 A · 화 B. */
export const gymAt = (week: number, day: number) => (week >= 2 && week <= 7 && day <= 1 ? (day === 0 ? "A" : "B") : "");
export const GYM_MOVES: Record<"A" | "B", readonly [string, string, string][]> = {
  A: [["고블릿 스쿼트", "허벅지 앞", "3×10"], ["한 발 브리지", "큰 엉덩이", "3×10"], ["코펜하겐 플랭크", "안쪽 허벅지", "3×20초"], ["데드버그", "코어", "3×8"]],
  B: [["루마니안 데드리프트", "허벅지 뒤", "3×10"], ["클램쉘", "옆 엉덩이", "3×15"], ["한 발 카프레이즈", "종아리", "3×12"], ["사이드 플랭크", "코어", "3×30초"]],
};
export const gymStage = (week: number) => { const n = week - 1; return n <= 2 ? "적응" : n <= 4 ? "힘" : "파워"; };

export const KIND_NAME: Record<RunKind, string> = { easy: "이지런", rec: "회복런", long: "롱런", jog: "조깅", tempo: "템포런", rp: "페이스런", int: "인터벌", test: "10K 측정" };
/** 달력 칸 색 묶음: e 편하게 · h 조금 힘들게 · i 힘들게 · g 기록 재기. */
export const KIND_TONE: Record<RunKind, "e" | "h" | "i" | "g"> = { easy: "e", rec: "e", long: "e", jog: "e", tempo: "h", rp: "h", int: "i", test: "g" };
export const KIND_FEEL: Record<RunKind, [string, string]> = { easy: ["편하게", "6:20~6:50"], long: ["편하게", "6:20~6:50"], rec: ["아주 편하게", "7:06"], jog: ["아주 편하게", "7:20"], tempo: ["템포", "5:25~5:35"], rp: ["목표 속도", "5:00"], int: ["빠르게", ""], test: ["목표", "5:00"] };
export const KIND_HR: Record<RunKind, number> = { easy: 128, rec: 121, long: 134, jog: 118, tempo: 158, rp: 162, int: 171, test: 176 };

export const COACH: Record<RunKind, string> = {
  easy: "느릴수록 잘하는 날 · 다리 쉬기",
  rec: "숨이 편한 만큼만 · 쉬는 것도 훈련",
  long: "이번 주 가장 긴 날 · 말할 수 있는 속도로 오래",
  jog: "대회 주 · 다리만 깨우고 힘은 아끼기",
  tempo: "10K 50분의 열쇠 · 버틸 만한 빠르기로 오래",
  rp: "목표 속도 5:00 익히기 · 첫 1km는 여유 있게",
  int: "숨이 턱까지 · 횟수보다 고른 속도",
  test: "10주 확인 · 첫 1km 5:05로 참으면 50분 깨기",
};

export const mmss = (seconds: number) => { const value = Math.round(seconds); return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`; };
const repLabel = (reps: Reps) => (reps.d >= 1000 ? `${reps.d / 1000}km` : `${reps.d}m`);

/** 달력 칸의 짧은 양("90분", "1km×5", "52:10"). */
export function amountOf(session: PlanSession) {
  if (session.kind === "int" && session.reps) return `${repLabel(session.reps)}×${session.reps.n}`;
  if (session.kind === "test") return session.result ?? "49:59";
  return `${session.min}분`;
}

/** 훈련 이름 전체("인터벌 1km × 5", "대회 페이스런 40분"). */
export function titleOf(session: PlanSession) {
  if (session.kind === "int" && session.reps) return `인터벌 ${repLabel(session.reps)} × ${session.reps.n}`;
  if (session.kind === "test") return "10K 기록 측정";
  if (session.kind === "rp") return `대회 페이스런 ${session.min}분`;
  return `${KIND_NAME[session.kind]} ${session.min}분`;
}

export type SegTone = "warm" | "easy" | "hard" | "off" | "cool";
export type Segment = { tone: SegTone; name: string; sub: string; seconds: number; rep?: string };

/** 훈련 구성: 준비·본 훈련·마무리 조각(막대와 줄에 같이 쓴다). */
export function segmentsOf(session: PlanSession): { bar: { tone: SegTone; seconds: number }[]; rows: Segment[] } {
  const bar: { tone: SegTone; seconds: number }[] = [];
  const rows: Segment[] = [];
  const add = (tone: SegTone, name: string, sub: string, seconds: number) => { bar.push({ tone, seconds }); rows.push({ tone, name, sub, seconds }); };
  const { kind, min } = session;
  if (kind === "easy" || kind === "long" || kind === "rec" || kind === "jog") {
    const band = kind === "rec" ? "7:06" : kind === "jog" ? "7:20" : "6:20~6:50";
    const warm = min >= 25 ? 5 : 0;
    const cool = min >= 30 ? 5 : 0;
    if (warm) add("warm", "천천히 시작", "7:00/km", warm * 60);
    add("easy", KIND_NAME[kind], `${kind === "rec" || kind === "jog" ? "아주 편하게" : "편하게"} · ${band}/km`, (min - warm - cool) * 60);
    if (cool) add("cool", "천천히 마무리", "7:20/km", cool * 60);
  } else if (kind === "tempo" || kind === "rp") {
    const warm = min < 30 ? 5 : 10;
    add("warm", "워밍업 조깅", "6:30/km", warm * 60);
    add("hard", kind === "tempo" ? "템포" : "대회 페이스", `꾸준히 · ${kind === "tempo" ? "5:25~5:35" : "5:00"}/km`, (min - warm - 5) * 60);
    add("cool", "쿨다운 조깅", "6:50/km", 300);
  } else if (kind === "int" && session.reps) {
    const reps = session.reps;
    const on = Math.round((reps.d * reps.p) / 1000);
    const used = reps.n * on + (reps.n - 1) * reps.off;
    add("warm", "워밍업 조깅", "6:30/km", 600);
    for (let index = 0; index < reps.n; index += 1) { bar.push({ tone: "hard", seconds: on }); if (index < reps.n - 1) bar.push({ tone: "off", seconds: reps.off }); }
    rows.push({ tone: "hard", name: `${repLabel(reps)} + 회복 ${mmss(reps.off)}`, sub: `${mmss(reps.p)}/km · 한 번 ${mmss(on)}`, seconds: used, rep: `× ${reps.n}` });
    add("cool", "쿨다운 조깅", "6:50/km", min * 60 - 600 - used);
  } else if (kind === "test") {
    add("warm", "워밍업 조깅", "가볍게 빠르게 4번", 600);
    add("hard", "10km 기록 재기", session.result ? `기록 ${session.result} · 5:13/km` : "목표 49:59 · 5:00/km", session.result ? 3130 : 3000);
    add("cool", "쿨다운 걷기", "천천히", 300);
  }
  return { bar, rows };
}

/** 오른쪽 위 진행 중 플랜 카드(최대 3장). 날짜가 든 글(달리는 요일·기간)은 planRunMeta(clock), 대회 맞춤은 racePlanFor(clock). */
export const ACTIVE_PLANS = {
  run: { key: "run", tag: "10K", tagGroup: "10k", kind: "기록 깨기 · 중급", name: previewRunner.plan.name, goal: "목표 49:59" },
  race: { key: "race", tag: "하프", tagGroup: "half", kind: "대회 맞춤", name: "안중근 하프 준비" },
  gym: { key: "gym", tag: "헬스", kind: "초급–중급", name: previewRunner.strengthProgram.name, meta: "주 2회 · 월 A · 화 B · 25분", done: 6, total: 12 },
} as const;
export type ActiveKey = keyof typeof ACTIVE_PLANS;

/** 내 페이스(1km · 10K 52:10 기준). 11/20 측정 뒤 새로 맞춘 값과 줄어든 초. */
export const MY_PACES = [
  { key: "easy", name: "편하게", value: previewRunner.paces.easy, delta: "−10초", tone: "green" },
  { key: "tempo", name: "템포", value: previewRunner.paces.tempo, delta: "−8초", tone: "coral" },
  { key: "int", name: "인터벌", value: previewRunner.paces.interval1k, delta: "−7초", tone: "purple" },
  { key: "goal", name: "목표", value: "5:00", delta: "10K", tone: "gold" },
] as const;

/** 아래 "플랜 고르기" 갤러리: [이름, 주, 주 횟수, 등급 최소, 등급 최대]. 등급 0 입문 ~ 5 선수급. */
export const LEVELS = ["입문", "초급", "중급", "고급", "마스터즈", "선수급"] as const;
export const MY_LEVEL = 2;
export type GalleryGroup = "5K" | "10K" | "하프" | "풀" | "평소";
export type GalleryPlan = { group: GalleryGroup; name: string; weeks: number; perWeek: number; min: number; max: number };
const G = (group: GalleryGroup, rows: [string, number, number, number, number][]) => rows.map(([name, weeks, perWeek, min, max]) => ({ group, name, weeks, perWeek, min, max }));
export const GALLERY: readonly GalleryPlan[] = [
  ...G("5K", [["처음 30분 달리기", 6, 3, 0, 0], ["5K 첫 완주", 8, 3, 0, 1], ["5K 30분 깨기", 8, 3, 1, 1], ["5K 25분 깨기", 8, 4, 2, 2], ["5K 22분 깨기", 8, 4, 3, 3], ["5K 20분 깨기", 8, 5, 3, 4], ["5K 18분 깨기", 10, 5, 4, 4]]),
  ...G("10K", [["10K 첫 완주", 8, 3, 1, 1], ["10K 60분 깨기", 10, 3, 1, 1], ["10K 55분 깨기", 10, 4, 2, 2], ["10K 50분 깨기", 10, 4, 2, 2], ["10K 45분 깨기", 10, 4, 3, 3], ["10K 42분 깨기", 10, 5, 3, 3], ["10K 40분 깨기", 12, 5, 4, 4], ["10K 36분 깨기", 12, 6, 4, 5]]),
  ...G("하프", [["하프 첫 완주", 12, 3, 1, 1], ["하프 2:15 깨기", 12, 4, 1, 2], ["하프 2시간 깨기", 12, 4, 2, 2], ["하프 1:55 깨기", 13, 4, 2, 2], ["하프 1:45 깨기", 12, 5, 3, 3], ["하프 1:35 깨기", 14, 5, 3, 4], ["하프 1:30 깨기", 14, 5, 4, 4], ["하프 1:20 깨기", 14, 6, 5, 5]]),
  ...G("풀", [["풀 첫 완주", 16, 4, 2, 2], ["풀 서브 4:30", 16, 4, 2, 2], ["풀 서브 4", 16, 5, 2, 3], ["풀 서브 3:45", 16, 5, 3, 3], ["풀 서브 3:30", 18, 5, 3, 3], ["풀 서브 3:15", 18, 6, 4, 4], ["풀 서브 3", 18, 6, 4, 4], ["풀 2:45 깨기", 18, 6, 5, 5]]),
  ...G("평소", [["다시 시작하기", 4, 3, 0, 5], ["겨울 기초 체력", 6, 3, 0, 5], ["평소 체력 유지", 4, 3, 0, 5], ["대회 뒤 회복", 2, 3, 0, 5], ["체중 관리 러닝", 8, 4, 0, 2], ["트레일 입문", 6, 3, 2, 5]]),
];
export type GymPlan = { name: string; weeks: number; perWeek: number; minutes: number; min: number; max: number; free: boolean };
const GYM_ROWS: [string, number, number, number, number, number][] = [
  ["러너 엉덩이 6주", 6, 2, 25, 2, 2], ["처음 헬스 3주", 3, 2, 20, 0, 1], ["무릎 지키기 루틴", 4, 2, 20, 0, 2], ["러너 종아리 강화", 4, 3, 15, 0, 2], ["달린 뒤 스트레칭 8분", 2, 7, 8, 0, 5], ["고관절 풀기 매일 10분", 2, 7, 10, 0, 5],
  ["기구로 러너 하체 6주", 6, 2, 35, 2, 3], ["하프 스쿼트 4×4 8주", 8, 2, 30, 3, 4], ["아킬레스 지키기 12주", 12, 7, 10, 1, 3], ["발바닥 힘 기르기 4주", 4, 5, 8, 0, 2], ["코어 안정 6주", 6, 2, 20, 1, 3], ["맥길 빅3 매일 10분", 4, 7, 10, 0, 2], ["등·자세 6주", 6, 2, 25, 2, 4],
  ["점프 기초 4주", 4, 2, 15, 2, 3], ["러너 플라이오 6주", 6, 2, 20, 3, 5], ["옆 엉덩이 지키기 4주", 4, 3, 15, 0, 3], ["정강이 통증 예방 4주", 4, 3, 15, 0, 2], ["하프 대비 근지구력 8주", 8, 2, 30, 2, 3], ["풀 대비 하체 힘 10주", 10, 2, 35, 3, 4], ["대회 전 유지 2주", 2, 2, 15, 0, 5],
];
/** 헬스 프로그램: 기본 6개는 무료, 나머지는 프리미엄(사전 체험으로 3개). */
export const GYM_GALLERY: readonly GymPlan[] = GYM_ROWS.map(([name, weeks, perWeek, minutes, min, max], index) => ({ name, weeks, perWeek, minutes, min, max, free: index < 6 }));
export const RECOMMENDED = ["5K 첫 완주", "10K 60분 깨기", "10K 50분 깨기", "하프 2시간 깨기", "하프 1:55 깨기", "풀 첫 완주", "풀 서브 4"] as const;

/** 예시 러너의 가입 답(질문 3개, MASTER_PLAN §15-3): 목표 기록·대회 · 실력 중급(10K 52:10) · 이야기 날짜로 화·목·토·일(플랜 주의 1·3·5·6번째 날).
 *  화면의 요일은 previewAnswers(clock)으로 민다. */
export const PREVIEW_ANSWERS: { goals: GoalKey[]; level: number; weekdays: number[] } = { goals: ["record", "race"], level: MY_LEVEL, weekdays: [1, 3, 5, 6] };

// ── 미리 보기 시계로 민 날짜·요일 ──
const shortMd = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
/** 플랜 주 칸(0 = 주 첫날)의 화면 요일 이름. 오늘이 12/6 이면 월~일, 12/7 이면 화~월. */
export const planDayNames = (clock: PreviewClock): readonly Weekday[] => Array.from({ length: 7 }, (_, day) => clock.weekdayOf(addDays(PLAN_START, day)));
/** 플랜 week 주 day 칸의 화면 날짜. */
export const planDate = (clock: PreviewClock, week: number, day: number) => clock.at(addDays(PLAN_START, (week - 1) * 7 + day));
/** 가입 답의 요일(월 = 0)을 화면 요일로 민 것. */
export function previewAnswers(clock: PreviewClock) {
  const shift = ((clock.offset % 7) + 7) % 7;
  return { ...PREVIEW_ANSWERS, weekdays: PREVIEW_ANSWERS.weekdays.map((day) => (day + shift) % 7).sort((a, b) => a - b) };
}
/** "로봄 기본 · 화·목·토·일 · 11/9 → 1/17" */
export function planRunMeta(clock: PreviewClock) {
  const names = planDayNames(clock);
  const days = PREVIEW_ANSWERS.weekdays.map((day) => names[day]).join("·");
  return `로봄 기본 · ${days} · ${shortMd(planDate(clock, 1, 0))} → ${shortMd(planDate(clock, PLAN_WEEKS, 6))}`;
}

/** 하프 맞춤 플랜이 되는 가장 짧은 주(맞춤 플랜 만들기와 같은 규칙). */
const RACE_MIN_WEEKS = 6;

export type RacePrepWeek = { n: number; start: string; phase: PhaseKey; km: number; key: string };
export type RacePrep = { start: string; end: string; perWeek: number; weeks: RacePrepWeek[] };

/** 대회까지 6주보다 짧을 때의 짧은 플랜(날 세우기 → 줄이기). 끝에서 셈: 대회 주 · 1주 전 · 2주 전 …
 *  주는 달력 주(일 ~ 토). 1주차는 시작 날부터, 그다음 주는 일요일부터. */
const SHORT_WEEKS: readonly Omit<RacePrepWeek, "n" | "start">[] = [
  { phase: "taper", km: 16, key: "가볍게 2번 · 대회 하프" },
  { phase: "taper", km: 22, key: "대회 페이스 4km · 롱런 12km" },
  { phase: "race", km: 28, key: "대회 페이스 6km · 롱런 15km" },
  { phase: "race", km: 30, key: "템포런 25분 · 롱런 16km" },
  { phase: "speed", km: 28, key: "인터벌 1km × 5 · 롱런 14km" },
];
/** 일요일 대회: 대회 주는 대회 날 하나뿐이라, 가볍게 2번은 그 전 주로 간다(§51 7-5). */
const RACE_ONLY_WEEK: Omit<RacePrepWeek, "n" | "start"> = { phase: "taper", km: 21, key: "하프 대회" };
const shortEnds = (raceDate: string) => (sundayIndex(raceDate) === 0 ? [RACE_ONLY_WEEK, { ...SHORT_WEEKS[0], key: "가볍게 2번 · 대회 준비" }, ...SHORT_WEEKS.slice(1)] : SHORT_WEEKS);
function shortPrep(start: string, weeks: number, raceDate: string, perWeek: number): RacePrep {
  const ends = shortEnds(raceDate);
  const count = Math.min(weeks, ends.length);
  return {
    start,
    end: raceDate,
    perWeek,
    weeks: Array.from({ length: count }, (_, index) => {
      const week = { n: index + 1, start: index ? addDays(weekSunday(start), index * 7) : start, ...ends[count - 1 - index] };
      // 짧은 1주차(며칠뿐)는 줄이기 주가 아니면 편하게 몸만 푼다.
      const days = 7 - sundayIndex(start);
      return index === 0 && count > 1 && days < 7 && week.phase !== "taper" ? { ...week, km: Math.max(3, Math.round((week.km * days) / 14)), key: "편하게 몸 풀기" } : week;
    }),
  };
}

/** 대회 맞춤(안중근 하프 준비). 대회 날짜는 진짜 날짜라 밀지 않는다.
 *  · 10K 플랜이 끝난 다음 날부터 대회까지 6주(달력 주) 이상이면 그 플랜(mode "after10k").
 *  · 아니면 "지금 바꾸면 N주 하프 플랜": 오늘부터 대회까지(mode "now"). 6주 이상이면 맞춤 플랜 만들기와 같은 플랜,
 *    6주 아래(1~5주)는 날 세우기·줄이기 짧은 플랜이라 대회 전까지 늘 플랜이 있다. 주는 일 ~ 토(§51 7-1).
 *  · 대회가 지나면 끝남(플랜 없음). 10K 플랜(오늘 = 4주차)은 그대로다. */
export function racePlanFor(clock: PreviewClock) {
  const race = previewRunner.myRace;
  const left = clock.daysUntil(race.date);
  const weeksFrom = (start: string) => (start > race.date ? 0 : calendarWeekNumber(start, race.date));
  const weekdays = previewAnswers(clock).weekdays;
  const made = (start: string) => {
    const plan = makePlan({ dist: "하프", goal: 6900, mode: "race", raceDate: race.date, weeks: RACE_MIN_WEEKS, weekdays, goals: PREVIEW_ANSWERS.goals, level: 2, recent10k: 3130, today: clock.today, start });
    return plan.ok ? { start: plan.start, end: plan.end, perWeek: plan.perWeek, weeks: plan.weeks.map(({ n, start, phase, km, key }) => ({ n, start, phase, km, key })) } : null;
  };
  if (left < 0) return { mode: "ended" as const, label: "대회 끝남", start: race.date, weeks: 0, left, ended: true, plan: null };
  const tenKEnd = planDate(clock, PLAN_WEEKS, 6);
  const after = addDays(tenKEnd, 1);
  const afterWeeks = weeksFrom(after);
  if (afterWeeks >= RACE_MIN_WEEKS) {
    const plan = made(after);
    if (plan) return { mode: "after10k" as const, label: `10K 플랜 뒤 ${plan.weeks.length}주`, start: plan.start, weeks: plan.weeks.length, left, ended: false, plan };
  }
  // 지금 바꾸면: 오늘부터
  const start = clock.today;
  const weeks = Math.max(1, weeksFrom(start));
  const plan = (weeks >= RACE_MIN_WEEKS ? made(start) : null) ?? shortPrep(start, weeks, race.date, weekdays.length);
  return { mode: "now" as const, label: `지금 바꾸면 ${plan.weeks.length}주 하프 플랜`, start: plan.start, weeks: plan.weeks.length, left, ended: false, plan };
}
export type RacePlan = ReturnType<typeof racePlanFor>;

const hasTime = (name: string) => /\d+:\d+|\d+분 깨기|\d+시간 깨기|서브 \d/.test(name);
const fits = (plan: GalleryPlan, level: number) => level >= plan.min && level <= plan.max;
const MY_RACE_GROUP: GalleryGroup = previewRunner.myRace.distance === "하프" ? "하프" : previewRunner.myRace.distance === "풀" ? "풀" : "10K";

/** 목표별 추천: 고른 목표 순서대로 맞는 플랜을 모으고(같은 주 횟수 먼저), 모자라면 기본 추천으로 채운다. */
export function recommendFor(goals: readonly GoalKey[], level: number, perWeek: number) {
  const byWeek = (list: GalleryPlan[]) => [...list].sort((a, b) => Math.abs(a.perWeek - perWeek) - Math.abs(b.perWeek - perWeek));
  const match: Record<GoalKey, (plan: GalleryPlan) => boolean> = {
    race: (plan) => plan.group === MY_RACE_GROUP && fits(plan, level),
    record: (plan) => plan.group !== "평소" && hasTime(plan.name) && fits(plan, level),
    finish: (plan) => /완주/.test(plan.name) && plan.min <= level,
    health: (plan) => plan.group === "평소" && !/체중|트레일|회복/.test(plan.name),
    diet: (plan) => /체중/.test(plan.name),
  };
  const picked: { plan: GalleryPlan; goal: GoalKey | null }[] = [];
  const add = (plan: GalleryPlan, goal: GoalKey | null) => { if (picked.length < 7 && !picked.some((item) => item.plan === plan)) picked.push({ plan, goal }); };
  // 대회를 고르면 대회 플랜이 맨 위(§15-3), 나머지는 고른 순서.
  const ordered = [...goals].sort((a, b) => Number(b === "race") - Number(a === "race"));
  for (const goal of ordered) {
    const list = byWeek(GALLERY.filter(match[goal]));
    // 대회: 내 대회 목표 기록과 같은 플랜을 맨 앞에.
    if (goal === "race") list.sort((a, b) => Number(b.name.includes(previewRunner.myRace.goal.slice(0, 4))) - Number(a.name.includes(previewRunner.myRace.goal.slice(0, 4))));
    list.slice(0, goals.length === 1 ? 7 : 4).forEach((plan) => add(plan, goal));
  }
  for (const name of RECOMMENDED) add(GALLERY.find((plan) => plan.name === name)!, null);
  const gym = goals.includes("diet") ? GYM_GALLERY.find((plan) => plan.name === "러너 엉덩이 6주")! : GYM_GALLERY[0];
  return { runs: picked, gym };
}

export const levelRange = (min: number, max: number) => (min === 0 && max === 5 ? "모든 등급" : min === max ? LEVELS[min] : `${LEVELS[min]}–${LEVELS[max]}`);
