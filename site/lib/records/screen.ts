// 기록 화면(⑱-7 판 Sync)이 쓰는 순수 계산: 종류 칩 · 큰 글씨 시간 · 넣기 폼 → 기록 · 합치기 단추 · 도장 판 · 오늘 플랜 블록 · 내 수준 카드.
// 화면(app/log)은 이것만 불러 그려요. 저장 · 읽기는 quick · manual · merge · match · relevel 의 함수 그대로.
import { FIT_LEVEL_NAME, isFitLevel, type Block, type BlockLine, type Feel, type FitLevel } from "../blocks/types";
import { addDaysIso, weekSunday } from "../dates";
import type { StoredPlan } from "../plan-store/store";
import { ok, type Result } from "../tools-engine/result";
import { manualEntry, recordFromEntry, type ManualForm } from "./manual";
import { doneBlocks, matchCandidate, type MatchCandidate } from "./match";
import type { LogCard } from "./merge";
import { kindOf, originOf, type DeviceRun, type RecordKind } from "./quick";
import { relevel, relevelOffer, type Relevel, type RelevelMemory, type RelevelOffer } from "./relevel";
import type { ImportedRun } from "./types";

// ── 종류 칩(⑱-9 기록: 걷기 · 걷뛰 · 달리기) ──
export type KindChip = "all" | "walk" | "walkrun" | "run" | "strength";
export const KIND_CHIPS: readonly { key: KindChip; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "walk", label: "걷기" },
  { key: "walkrun", label: "걷뛰" },
  { key: "run", label: "달리기" },
  { key: "strength", label: "근력" },
];
export const CHIP_LABEL: Record<Exclude<KindChip, "all">, string> = { walk: "걷기", walkrun: "걷뛰", run: "달리기", strength: "근력" };

/** 기록 한 줄의 칩. 달리기인데 쉬지 않고 달린 분이 전체의 90% 아래면 걷뛰. */
export function chipOf(run: Pick<DeviceRun, "kind" | "sec" | "nonstopMin">): Exclude<KindChip, "all"> {
  const kind = kindOf(run);
  if (kind !== "run") return kind;
  if (typeof run.nonstopMin === "number" && run.sec >= 120 && run.nonstopMin * 60 < run.sec * 0.9) return "walkrun";
  return "run";
}

export const filterCards = (cards: readonly LogCard[], chip: KindChip) => (chip === "all" ? [...cards] : cards.filter((card) => chipOf(card.run) === chip));

/** 쓰는 칩만(기록이 있는 종류) + 전체. 기록이 없으면 전체만. */
export function chipsFor(runs: readonly Pick<DeviceRun, "kind" | "sec" | "nonstopMin">[]): { key: KindChip; label: string; count: number }[] {
  const counts = new Map<KindChip, number>();
  for (const run of runs) counts.set(chipOf(run), (counts.get(chipOf(run)) ?? 0) + 1);
  return KIND_CHIPS.filter((chip) => chip.key === "all" || counts.has(chip.key)).map((chip) => ({ ...chip, count: chip.key === "all" ? runs.length : counts.get(chip.key) ?? 0 }));
}

/** 큰 글씨 시간(⑱-9 "20분"): 1시간 아래는 "20분", 넘으면 "1시간 5분". */
export function bigTime(sec: number): string {
  const min = Math.max(0, Math.round(sec / 60));
  if (min < 60) return `${min}분`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}

/** 1km 페이스 "6:11"(거리 없으면 null). */
export function paceText(run: Pick<DeviceRun, "km" | "sec">): string | null {
  if (!(run.km > 0) || !(run.sec > 0)) return null;
  const pace = Math.round(run.sec / run.km);
  return `${Math.floor(pace / 60)}:${String(pace % 60).padStart(2, "0")}`;
}

export const kmText = (km: number) => (km >= 10 ? km.toFixed(1) : km.toFixed(2));

// ── [+ 기록] 폼 → 기록 ──
export type DayPick = "today" | "yesterday" | "pick";
export type FormState = {
  kind: RecordKind;
  day: DayPick;
  /** day = pick 일 때 고른 날 */
  date: string;
  time: string;
  /** 거리 칸 또는 [몇 바퀴] */
  dist: "km" | "laps";
  km: string;
  laps: string;
  feel: Feel | null;
  moves: string;
  sets: string;
  blockId?: string;
};

export const blankForm = (kind: RecordKind = "run"): FormState => ({ kind, day: "today", date: "", time: "", dist: "km", km: "", laps: "", feel: null, moves: "", sets: "" });

export function formDate(state: Pick<FormState, "day" | "date">, today: string) {
  return state.day === "today" ? today : state.day === "yesterday" ? addDaysIso(today, -1) : state.date;
}

/** 화면 칸 → 검사 칸. 거리와 바퀴 가운데 고른 쪽만 넘겨요. */
export function formToManual(state: FormState, today: string): ManualForm {
  const base: ManualForm = { kind: state.kind, date: formDate(state, today), time: state.time, feel: state.feel, ...(state.blockId ? { blockId: state.blockId } : {}) };
  if (state.kind === "strength") return { ...base, moves: state.moves, sets: state.sets };
  return state.dist === "laps" ? { ...base, laps: state.laps } : { ...base, km: state.km };
}

/** 폼 → 기기에 넣을 한 줄. 틀리면 오류 한 줄. */
export function submitForm(state: FormState, today: string): Result<{ record: Omit<DeviceRun, "id" | "at"> }> {
  const checked = manualEntry(formToManual(state, today), today);
  if (!checked.ok) return checked;
  return ok({ record: recordFromEntry(checked) });
}

/** [했어요]로 채운 검사 칸 → 화면 칸(고칠 수 있게). */
export function stateFromManual(form: ManualForm, today: string): FormState {
  const day: DayPick = form.date === today ? "today" : form.date === addDaysIso(today, -1) ? "yesterday" : "pick";
  return { ...blankForm(form.kind), day, date: day === "pick" ? form.date : "", time: form.time, km: form.km ?? "", laps: form.laps ?? "", dist: form.laps ? "laps" : "km", feel: form.feel ?? null, moves: form.moves ?? "", sets: form.sets ?? "", ...(form.blockId ? { blockId: form.blockId } : {}) };
}

// ── 불러오기(파일) ──
/** 길 선을 n 점 이하로 고르게 솎아요(처음 · 끝은 남김). */
export function thinLine(line: readonly (readonly [number, number])[], max = 80): [number, number][] {
  const points = line.filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1])).map((point) => [point[0], point[1]] as [number, number]);
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)]);
}

/** 파일 요약 → 기기 한 줄(시작 시각까지 적어 타이머와 합칠 수 있게). */
export function importedRecord(run: ImportedRun, hash: string): Omit<DeviceRun, "id" | "at"> {
  const startAt = Date.parse(run.startIso);
  return {
    date: run.date, km: run.km, sec: run.sec, from: run.source, origin: "file", kind: "run",
    hrAvg: run.hrAvg, hrMax: run.hrMax, cadence: run.cadence, elevGainM: run.elevGainM, splits: run.splits, hash,
    ...(Number.isFinite(startAt) ? { startAt } : {}), elapsedSec: run.elapsedSec,
    ...(run.line.length >= 2 ? { line: thinLine(run.line) } : {}),
  };
}

export const hasHash = (runs: readonly Pick<DeviceRun, "hash">[], hash: string) => runs.some((run) => run.hash === hash);

// ── 합치기 단추 ──
export type MergeButtons = {
  /** hidden = 거리 차이 3% 안(단추 없음) · offer = [워치 거리로] · on = 워치 거리를 쓰는 중([타이머 거리로]) */
  watch: "hidden" | "offer" | "on";
  /** [따로 두기] 보이기 */
  apart: boolean;
  timerKm: number | null;
  watchKm: number | null;
  /** 거리 차이(%, 소수 첫째) */
  gapPct: number | null;
};

export function mergeButtons(card: Pick<LogCard, "merged" | "distanceChoice">): MergeButtons {
  if (!card.merged) return { watch: "hidden", apart: false, timerKm: null, watchKm: null, gapPct: null };
  const choice = card.distanceChoice;
  if (!choice) return { watch: "hidden", apart: true, timerKm: null, watchKm: null, gapPct: null };
  return { watch: choice.using === "watch" ? "on" : "offer", apart: true, timerKm: choice.timerKm, watchKm: choice.watchKm, gapPct: Math.round(choice.gap * 1000) / 10 };
}

/** 카드에 붙는 출처 표시: 손 · 로봄 타이머 · 워치 · 파일(묶이면 ⌚). */
export function sourceOf(card: Pick<LogCard, "run" | "merged">): "manual" | "timer" | "watch" | "file" | "merged" {
  return card.merged ? "merged" : originOf(card.run);
}

// ── 도장 판(기록 5개 전에는 분석 자리에) ──
export const ANALYSIS_MIN = 5;
export const showStampBoard = (count: number) => count < ANALYSIS_MIN;

export type Stamp = { key: string; label: string; got: boolean };
/** 시간 도장 사다리(⑱-9): 첫 걷기 → 첫 걷뛰 → 5 · 10 · 20 · 30분 이어 달리기 → 첫 3km → 첫 5K. */
export function stampLadder(runs: readonly Pick<DeviceRun, "kind" | "sec" | "km" | "nonstopMin">[]): Stamp[] {
  const chips = runs.map((run) => ({ run, chip: chipOf(run) }));
  const nonstop = chips.filter((item) => item.chip === "run" || item.chip === "walkrun").reduce((max, item) => Math.max(max, item.run.nonstopMin ?? Math.floor(item.run.sec / 60)), 0);
  const moved = chips.filter((item) => item.chip === "run" || item.chip === "walkrun").reduce((max, item) => Math.max(max, item.run.km), 0);
  return [
    { key: "walk", label: "첫 걷기", got: chips.some((item) => item.chip === "walk" && item.run.sec > 0) },
    { key: "walkrun", label: "첫 걷뛰", got: chips.some((item) => item.chip === "walkrun") || nonstop > 0 },
    ...[5, 10, 20, 30].map((min) => ({ key: `run${min}`, label: `${min}분 달리기`, got: nonstop >= min })),
    { key: "3k", label: "첫 3km", got: moved >= 3 },
    { key: "5k", label: "첫 5K", got: moved >= 5 },
  ];
}

// ── 달력 색칠(걷기만 한 날도) ──
export type CalCell = { date: string; day: number; chip: Exclude<KindChip, "all"> | null } | null;
const CHIP_RANK: Record<Exclude<KindChip, "all">, number> = { run: 4, walkrun: 3, walk: 2, strength: 1 };

/** 그달(yyyy-mm) 칸: 일요일부터, 앞은 빈칸(null). 한 날에 여럿이면 달리기 > 걷뛰 > 걷기 > 근력 색. */
export function monthCells(runs: readonly Pick<DeviceRun, "date" | "kind" | "sec" | "km" | "nonstopMin">[], monthKey: string): CalCell[] {
  const first = `${monthKey}-01`;
  const lead = (Date.parse(`${first}T00:00:00Z`) / 86_400_000 + 4) % 7; // 1970-01-01 = 목(4)
  const [y, m] = monthKey.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const best = new Map<string, Exclude<KindChip, "all">>();
  for (const run of runs) {
    if (!run.date.startsWith(`${monthKey}-`) || !(run.sec > 0 || run.km > 0)) continue;
    const chip = chipOf(run);
    const was = best.get(run.date);
    if (!was || CHIP_RANK[chip] > CHIP_RANK[was]) best.set(run.date, chip);
  }
  const cells: CalCell[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day++) {
    const date = `${monthKey}-${String(day).padStart(2, "0")}`;
    cells.push({ date, day, chip: best.get(date) ?? null });
  }
  return cells;
}

/** 그달 숫자: 움직인 날 · 시간 · 거리. */
export function monthSummary(runs: readonly Pick<DeviceRun, "date" | "sec" | "km">[], monthKey: string) {
  const list = runs.filter((run) => run.date.startsWith(`${monthKey}-`) && (run.sec > 0 || run.km > 0));
  return { days: new Set(list.map((run) => run.date)).size, sec: list.reduce((sum, run) => sum + run.sec, 0), km: Math.round(list.reduce((sum, run) => sum + run.km, 0) * 10) / 10 };
}

/** 이어 가기는 주 단위(⑱-2): 이번 주까지 움직인 주가 몇 주 이어졌나(걷기 · 근력 포함). */
export function activeWeeks(runs: readonly Pick<DeviceRun, "date" | "sec" | "km">[], today: string) {
  const weeks = new Set(runs.filter((run) => run.date <= today && (run.sec > 0 || run.km > 0)).map((run) => weekSunday(run.date)));
  let cursor = weekSunday(today);
  if (!weeks.has(cursor)) cursor = addDaysIso(cursor, -7);
  let count = 0;
  while (weeks.has(cursor)) {
    count += 1;
    cursor = addDaysIso(cursor, -7);
  }
  return count;
}

// ── 오늘 플랜 블록(플랜 기기 저장 robom:plan:v2 의 그날 훈련 → 블록 한 개) ──
export const PLAN_BLOCK_PREFIX = "plan:";
export const planBlockId = (date: string) => `${PLAN_BLOCK_PREFIX}${date}`;
export const planDateOf = (blockId: string) => (blockId.startsWith(PLAN_BLOCK_PREFIX) && /^\d{4}-\d{2}-\d{2}$/.test(blockId.slice(PLAN_BLOCK_PREFIX.length)) ? blockId.slice(PLAN_BLOCK_PREFIX.length) : null);

/** 그날 플랜 훈련 → 달리기 블록. 훈련이 없거나 이미 했어요면 null. */
export function planBlockOn(stored: StoredPlan | null, date: string): Block | null {
  if (!stored || stored.marks[date]?.state === "done") return null;
  const session = stored.plan.weeks.flatMap((week) => week.sessions).find((item) => item.date === date);
  if (!session || session.min <= 0) return null;
  return { id: planBlockId(date), kind: "run", title: session.title, min: session.min, workout: { mode: "run", kind: session.workout, min: session.min, steps: session.steps, source: "program" } };
}

/** 최근 며칠(오늘 포함)의 플랜 블록 줄(묻기 후보). */
export function planLines(stored: StoredPlan | null, today: string, days = 7): BlockLine[] {
  const lines: BlockLine[] = [];
  for (let back = 0; back < days; back++) {
    const date = addDaysIso(today, -back);
    const block = planBlockOn(stored, date);
    if (block) lines.push({ id: `plan-line:${date}`, date, slot: null, blocks: [block], updatedAt: 0 });
  }
  return lines;
}

/** "이 훈련 했어요?" 한 번: 최근 기록 가운데 처음 맞는 하나. */
export function matchQuestion(runs: readonly DeviceRun[], lines: readonly BlockLine[]): { run: DeviceRun; candidate: MatchCandidate } | null {
  const done = doneBlocks(runs);
  for (const run of runs) {
    const candidate = matchCandidate(run, lines, done);
    if (candidate) return { run, candidate };
  }
  return null;
}

/** 오늘 블록을 이미 기록으로 적었나(같은 blockId). */
export const blockLogged = (runs: readonly Pick<DeviceRun, "blockId">[], blockId: string) => runs.some((run) => run.blockId === blockId);

// ── 내 수준 카드 ──
// 고른 수준은 내 값(lib/me-values MeValues.fitLevel)에 둬요(훈련 화면과 같은 칸).

/** 지금 수준: 고른 수준이 있으면 그것, 없으면 플랜 수준(입문 3 ~), 둘 다 없으면 null. */
export function currentLevel(saved: FitLevel | null, stored: StoredPlan | null): FitLevel | null {
  if (saved !== null) return saved;
  if (stored) {
    const level = stored.plan.level + 3;
    return isFitLevel(level) ? level : null;
  }
  return null;
}

const ro = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return "로";
  const tail = code % 28;
  return tail === 0 || tail === 8 ? "로" : "으로";
};

export type LevelCard = { result: Relevel; current: FitLevel | null; offer: RelevelOffer | null };

/** 최근 6주 → 카드 값 + 다를 때만 한 번 묻기. 지금 수준을 모르면 "○○로 정할까요?". */
export function levelCard(runs: readonly DeviceRun[], today: string, current: FitLevel | null, memory: RelevelMemory | null): LevelCard {
  const result = relevel(runs, today);
  if (current !== null) return { result, current, offer: relevelOffer(result, current, memory, today) };
  if (result.level === null || (memory && memory.answer !== "yes" && memory.askedAt > addDaysIso(today, -42))) return { result, current, offer: null };
  const name = FIT_LEVEL_NAME[result.level];
  return { result, current, offer: { to: result.level, up: true, text: `${name}${ro(name)} 정할까요?` } };
}

/** 내 값에 고른 수준을 더한 새 값(다른 칸은 그대로). */
export const withFitLevel = <T extends { fitLevel?: FitLevel }>(me: T, level: FitLevel): T => ({ ...me, fitLevel: level });

/** 카드 하나를 지우면 빠지는 기기 기록 id(묶인 카드는 타이머 · 워치 둘 다). */
export function cardRecordIds(card: Pick<LogCard, "run" | "merged" | "timer" | "watch">): string[] {
  if (card.merged && card.timer && card.watch) return [card.timer.id, card.watch.id];
  return [card.run.id];
}
