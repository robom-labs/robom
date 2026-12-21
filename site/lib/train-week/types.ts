// 훈련 화면(내 플랜 · 러닝 · 근력 · 프로그램)의 자료 모양 약속. 계산은 lib/train-week, 그림은 components/train-week(pc · tablet · mobile · parts).
// 화면 부품은 아래 모양만 읽고, 바꿀 일은 TrainWeekApi 의 함수만 불러요. 저장 · 계산을 화면에서 하지 않아요.
import type { Block, BlockLine, BlockWorkout, MoveRef } from "../blocks/types";
import type { Step } from "../plan-engine/steps";

/** 훈련 묶음: 이지런 · 템포런 · 인터벌 · 롱런 · 회복주 · 대회 페이스 · 걷기·달리기 · 걷기 · 빌드업 · 언덕 */
export type TagKey = "jog" | "tp" | "iv" | "ls" | "rc" | "rp" | "wr" | "wk" | "bu" | "hl";
/** 색 이름 = styles/tokens.css 의 --t-<tone> · --t-<tone>-ink · --t-<tone>-tint · --t-<tone>-on */
export type Tone = "easy" | "tempo" | "interval" | "lsd" | "rest" | "race" | "strength";

/** 훈련 순서 한 줄(트랙 그림의 동그란 번호와 같은 번호). */
export type StepRow = { n: number; tone: Tone; label: string; sub: string; pace: string; effort: string };

/** 러닝 훈련 하나. */
export type RunItem = {
  /** 같은 훈련인지 가리는 값(목록 · 달력 · 폰이 같은 값을 씀) */
  key: string;
  tag: TagKey;
  tagName: string;
  tone: Tone;
  name: string;
  /** 구간을 모두 더한 분(워밍업 · 쿨다운 구간 포함). */
  min: number;
  /** 거리(기록으로 맞출 때만, 없으면 null) */
  km: number | null;
  /** 화면에 적는 거리(설정 › 표시의 단위). km 가 없으면 없음 */
  dist: { value: number; unit: string } | null;
  /** 주 구간 페이스 "5:32/km"(없으면 빈 글) */
  pace: string;
  /** 힘든 정도 글 · 1~3 */
  effort: string;
  effortN: 1 | 2 | 3;
  /** 트랙 그림(components/train/TrackArt 의 steps) */
  steps: readonly Step[];
  rows: readonly StepRow[];
  /** 오늘 시간이 모자랄 때 필요한 분(0 = 됨). 누르면 그 분으로 담겨요. */
  lock: number;
  /** 고른 시간보다 짧게 끝나는 훈련의 가장 긴 분("40분까지"). 시간을 다 쓰면 없음 */
  cap?: number;
  workout: BlockWorkout;
};

export type GymGroup = "pre" | "post" | "rest" | "fix";
export type GymMoveRow = { n: number; moveId: string; name: string; /** "12회" · "좌우 10회" · "40초" */ amount: string; sets: number; tip: string };
/** 근력 루틴 하나(시간에 맞춘 것). */
export type GymItem = {
  id: string;
  name: string;
  group: GymGroup;
  min: number;
  sets: number;
  /** 어디에 좋은지 짧은 말("엉덩이 · 발목") */
  use: string;
  /** 하체(다음 날 인터벌 · 롱런이면 알려 줌) */
  legs: boolean;
  moves: readonly GymMoveRow[];
  refs: readonly MoveRef[];
};

// ── 달력 ──
export type CellRun = { blockId: string; item: RunItem };
export type CellGym = { blockId: string; id: string | null; name: string; min: number };
export type DayCell = {
  date: string;
  /** 일 = 0 … 토 = 6 */
  day: number;
  /** "일" … "토" */
  dayName: string;
  /** 날짜 숫자 */
  dayNum: number;
  isToday: boolean;
  isPast: boolean;
  /** 담고 · 빼고 · 옮길 수 있는 날(오늘부터 다음 주 토요일까지) */
  canEdit: boolean;
  /** done = 완료 · missed = 안 함 · open = 앞으로 · rest = 지난 쉬는 날 */
  state: "done" | "missed" | "open" | "rest";
  run: CellRun | null;
  /** 예전 화면에서 하루에 두 번 넣은 러닝 등(보이고 뺄 수만 있음) */
  extra: readonly CellRun[];
  gyms: readonly CellGym[];
  /** 본 운동 분(준비 운동 · 마무리 뺀 값). 내 러닝이 없는 날은 프로그램 훈련까지 더한 값(폰에 담기는 것과 같게) */
  min: number;
  /** 짠 것 없이 기록만 있는 날: "5km · 33분"(없으면 빈 글) */
  log: string;
  empty: boolean;
  /** "내일 인터벌" · 없으면 빈 글 */
  warn: string;
  /** 등록한 프로그램의 그날 훈련(흐린 한 줄 · 근력도 있으면 "이지런, 코어"). 없으면 null */
  program: { name: string; min: number } | null;
};
export type WeekView = {
  sunday: string;
  /** "지난주" · "이번 주" · "다음 주" · 더 옛날은 "11/29 주" */
  title: string;
  /** "12/20 ~ 12/26" */
  range: string;
  /** "러닝 3 · 근력 2 · 3시간 10분"(없으면 빈 글) */
  sum: string;
  cells: readonly DayCell[];
  /** 비어 있어 [내 기록에 맞게 채우기] · [지난주 그대로]를 보일 주 */
  canFill: boolean;
  /** 바로 앞 주에 옮길 것이 있을 때만 [지난주 그대로] */
  canCopy: boolean;
  /** 그 단추의 이름: 다음 주 줄에서는 "이번 주 그대로" */
  copyName: string;
};

// ── 폰(오늘) ──
export type Side = "mine" | "program";
export type TodayGym = CellGym & { item: GymItem | null };
export type TodayView = {
  date: string;
  /** "12월 20일 일" */
  label: string;
  /** 지금 폰에 든 러닝이 어디 것인지 */
  side: Side;
  /** 내 훈련표와 프로그램이 둘 다 있어 위 두 칸으로 고를 수 있음 */
  canSwitch: boolean;
  run: RunItem | null;
  gyms: readonly TodayGym[];
  done: boolean;
  /** 준비 운동 · 마무리 줄(러닝이 들었을 때만 show). pre = 달리기 전 몸풀기를 담아 그것이 준비 운동을 대신함(warm 은 0) */
  care: { show: boolean; on: boolean; warm: number; cool: number; pre: boolean };
  /** 본 운동 분 · 준비 운동과 마무리까지 더한 분 */
  mainMin: number;
  totalMin: number;
  empty: boolean;
  /** [시작] 주소(비었으면 빈 글) */
  startHref: string;
  /** 비었을 때 권하는 훈련 하나 */
  suggest: RunItem | null;
};

// ── 기록 ──
export type DistKey = "5k" | "10k" | "half" | "full";
export type RecordView = {
  /** rec = 거리 기록 · min = 한 번에 몇 분 */
  mode: "rec" | "min";
  dist: DistKey;
  distName: string;
  /** 지금 · 목표(rec = 분, min = 한 번에 달리는 분). 목표는 없을 수 있음 */
  now: number;
  goal: number | null;
  /** "52분" · "1시간 55분" */
  nowText: string;
  goalText: string;
  /** 적어 둔 목표를 지금 기록이 따라잡음: 새 목표를 권해요 */
  passed: boolean;
  /** [목표 넣기]로 들어갈 값 */
  nextGoal: number;
  nextGoalText: string;
  /** "4분 남음"(목표 없으면 빈 글) */
  gapText: string;
  /** 목표가 많이 멀 때 중간 목표(분). 없으면 null */
  mid: number | null;
  midText: string;
  perWeek: number;
  canNowDown: boolean; canNowUp: boolean; canGoalDown: boolean; canGoalUp: boolean;
  /** 아직 기록을 정하지 않음(처음 온 사람) — 맨 위 줄을 펼친 채로 보여요 */
  fresh: boolean;
};

// ── 프로그램 ──
export type PhaseKey = "base" | "speed" | "race" | "taper";
export type ProgramWeek = {
  n: number;
  phase: PhaseKey;
  /** "기초" · "스피드" · "대회 연습" · "테이퍼" */
  phaseName: string;
  tone: Tone;
  range: string;
  km: number;
  min: number;
  now: boolean;
  past: boolean;
  /** 일~토 7칸 */
  days: readonly { date: string; dayName: string; isToday: boolean; run: RunItem | null; gym: GymItem | null; done: boolean }[];
};
export type ProgramDraft = {
  dist: DistKey;
  /** 고를 수 있는 기간(엔진이 되는 것만): weeks 또는 대회 */
  period: { kind: "weeks"; weeks: number } | { kind: "race"; date: string; name: string };
  weekChoices: readonly number[];
  /** 내 대회(대회 화면에서 고른 것)가 있으면 */
  race: { date: string; name: string; weeks: number } | null;
  /** 만들 수 없을 때 짧은 까닭(예: "6주부터") */
  problem: string;
  /** 달리는 요일(0 = 일 … 6 = 토), 시안 TrainD 「시작할 때」 */
  days: readonly number[];
};
export type ProgramView = {
  /** 등록한 것(없으면 null) */
  on: null | { id: string; title: string; weeks: number; now: number; leftDays: number; raceDate: string | null };
  draft: ProgramDraft;
  /** 등록했으면 그 프로그램, 아니면 미리 보기 */
  weeks: readonly ProgramWeek[];
  /** 주마다 한 구간인 트랙 한 바퀴(핀 = 주 번호) */
  lap: readonly { n: number; tone: Tone; weight: number; now: boolean; past: boolean }[];
  /** 등록한 프로그램의 '근력 같이 · 주 2번' */
  gym: boolean;
  /** 등록한 것이 있을 때 [다른 프로그램]의 미리 보기. 등록 전이거나 만들 수 없는 기간이면 null(등록 전 미리 보기는 weeks · lap). */
  preview: { weeks: readonly ProgramWeek[]; lap: ProgramView["lap"] } | null;
  /** 대회 상세에서 [이 대회로 프로그램 짜기]로 넘어와 고르는 중(등록한 것이 있어도 고르기 칸부터) */
  asked: boolean;
};

// ── 담기 ──
/** 끌거나 눌러서 담는 것. from = 달력 · 폰에서 꺼낸 것이면 그 날짜와 블록. */
export type Payload =
  | { kind: "run"; item: RunItem; from?: { date: string; blockId: string } | "program-today" }
  | { kind: "gym"; item: GymItem; from?: { date: string; blockId: string } };

export type Tab = "plan" | "run" | "gym" | "program";
export type Selected = { kind: "run"; item: RunItem; date: string | null } | { kind: "gym"; item: GymItem; /** 달력에서 연 날 */ date?: string } | null;

export type TrainWeekApi = {
  /** 브라우저에서 기기 값을 읽은 뒤 true. false 면 뼈대만 그려요. */
  ready: boolean;
  today: string;
  tab: Tab;
  setTab: (tab: Tab) => void;

  record: RecordView;
  recordOpen: boolean;
  setRecordOpen: (open: boolean) => void;
  setRecord: (patch: Partial<{ mode: "rec" | "min"; dist: DistKey; now: number; goal: number | null; perWeek: number }>) => void;
  stepNow: (by: 1 | -1) => void;
  stepGoal: (by: 1 | -1) => void;

  // 내 플랜
  /** 0 = 이번 주가 맨 위. -1 = 한 주 전(보기만). 2주를 같이 보여요. */
  weekOffset: number;
  shiftWeek: (by: 1 | -1) => void;
  canPrevWeek: boolean;
  canNextWeek: boolean;
  /** PC · 태블릿: weekOffset 부터 두 주 · 모바일은 weeks[0] 만 */
  weeks: readonly WeekView[];
  /** 폰 아래 · 태블릿 아래의 이번 주 7칸(늘 이번 주) */
  strip: readonly DayCell[];
  /** 지난주에 못 한 러닝(시안 2판 TrainB 「못 한 훈련」): 그날 · 러닝 · 옮길 빈 날(오늘부터) */
  missed: readonly { date: string; item: RunItem; to: string | null; toName: string }[];
  fillWeek: (sunday: string) => void;
  copyLastWeek: (sunday: string) => void;

  // 러닝
  runMin: number;
  stepRunMin: (by: 1 | -1) => void;
  canRunDown: boolean; canRunUp: boolean;
  menu: readonly RunItem[];
  /** 훈련 90(내 기록에 맞는 것) */
  family: "all" | TagKey;
  families: readonly { key: "all" | TagKey; name: string }[];
  setFamily: (key: "all" | TagKey) => void;
  library: readonly RunItem[];
  /** 내가 만든 러닝(시안 2판 TrainE) */
  mine: readonly { run: import("./settings").MyRun; item: RunItem }[];
  /** 만든 것을 미리 보기(트랙 · 분) */
  previewMine: (run: Pick<import("./settings").MyRun, "parts" | "reps" | "name">) => RunItem | null;
  saveMine: (run: import("./settings").MyRun) => boolean;
  dropMine: (id: string) => void;
  /** 이 수준 선반의 종류마다 첫 훈련 하나(시안 2판 TrainC 러닝 목록: 여섯 종류가 늘 다 보이게) */
  kinds: readonly RunItem[];
  libraryAll: number;
  more: boolean;
  setMore: (more: boolean) => void;

  // 근력
  gymMin: 10 | 15 | 20;
  stepGymMin: (by: 1 | -1) => void;
  gymGroups: readonly { key: GymGroup; name: string; items: readonly GymItem[] }[];

  // 프로그램
  program: ProgramView;
  setDraft: (patch: Partial<{ dist: DistKey; weeks: number; race: boolean; days: number[] }>) => void;
  register: () => void;
  stopProgram: () => void;
  setProgramGym: (on: boolean) => void;
  programWeek: number;
  setProgramWeek: (n: number) => void;

  // 폰(오늘)
  todayView: TodayView;
  setSide: (side: Side) => void;
  setCare: (patch: Partial<{ on: boolean; warm: number; cool: number }>) => void;

  // 담기 · 빼기 · 옮기기(모두 한 번 되돌릴 수 있어요)
  /** 저장했으면 true(못 했으면 「저장하지 못했어요」를 띄우고 false). */
  put: (payload: Payload, date: string) => boolean;
  takeOut: (payload: Payload) => void;
  moveDay: (from: string, to: string) => void;
  clearDay: (date: string) => void;
  /** 그날을 이 러닝 하나로 바꿈(비우기 + 넣기를 한 번에 저장 · 되돌리기 한 번). */
  swapDay: (date: string, item: RunItem) => boolean;
  /** 같은 종류를 M분에 맞춘 러닝(시안 2판 TrainB 「길이」). 그 종류가 그 길이로 없으면 null */
  runFor: (tag: TagKey, min: number) => RunItem | null;
  /** 이미 그날 든 것인지(오늘 = 폰) */
  isIn: (payload: Payload, date: string) => boolean;
  /** 담을 수 있는 날(오늘부터 다음 주 토요일까지) */
  dayChoices: readonly { date: string; name: string; isToday: boolean; nextWeek: boolean }[];
  canUndo: boolean;
  undo: () => void;

  /** 상세에 펼친 것 */
  selected: Selected;
  select: (next: Selected) => void;
};

export type { Block, BlockLine, BlockWorkout, Step };
