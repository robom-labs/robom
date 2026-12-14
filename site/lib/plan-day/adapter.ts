// 플랜 엔진 세션(PlanSession) → 블록 줄 어댑터(⑱-18 "프로그램에서 온 블록"). 기기 플랜(lib/plan-store, robom:plan:v2)은 읽기만 해요 —
// 옛 저장 모양은 그대로 두고, 보는 주가 처음 열릴 때 그 주 세션을 블록 줄 저장에 한 번 넣어요(seedWeek).
// 넣은 뒤에는 보통 블록처럼 옮기고(같은 주 안) · 빼고 · 고쳐요. 뺀 블록은 다시 생기지 않아요(넣은 주를 기억).
import { weekSunday } from "../dates";
import type { Days } from "../blocks/store";
import { dayLines } from "../blocks/store";
import type { Block, BlockLine, RunKind } from "../blocks/types";
import type { PlanSession, PlanWeek } from "../plan-engine";
import type { StoredPlan } from "../plan-store/store";
import { aroundBlock, type AutoMode } from "./edit";
import type { MoveOf } from "./drawer";

const lineId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `l-${Math.random().toString(36).slice(2, 12)}`);

/** 플랜 블록 id: 플랜 · 날짜마다 하나(같은 날 두 번 넣지 않게). */
export const programBlockId = (planId: string, date: string) => `pg-${planId}-${date}`;

/** 세션 하나 → 달리기 블록(프로그램 딱지 · 구간 그대로). */
export function sessionBlock(session: PlanSession, planId: string, week: number, index: number): Block {
  const kind = session.workout as RunKind;
  return {
    id: programBlockId(planId, session.date),
    kind: "run",
    title: session.title,
    min: Math.max(1, Math.round(session.min)),
    workout: { mode: "run", kind, min: Math.max(1, Math.round(session.min)), steps: session.steps.map((step) => ({ ...step, ...(step.rest ? { rest: { ...step.rest } } : {}) })), source: "program", ref: planId },
    program: { id: planId, week, index },
  };
}

/** 플랜 주 → 그 주 날짜별 블록. */
export function weekBlocks(week: PlanWeek, planId: string): { date: string; block: Block }[] {
  return week.sessions.map((session, index) => ({ date: session.date, block: sessionBlock(session, planId, week.n, index) }));
}

/** 플랜 전체를 블록 줄로 보기(저장하지 않음 — 시험 · 미리 보기). */
export function planLines(stored: StoredPlan): BlockLine[] {
  return stored.plan.weeks.flatMap((week) => weekBlocks(week, stored.id).map(({ date, block }) => ({ id: `pl-${block.id}`, date, slot: null, blocks: [block], updatedAt: stored.createdAt })));
}

export type Seeded = { plan: string; weeks: string[] };

/**
 * 보는 주(sunday)에 플랜 세션 넣기. 이미 넣은 주 · 플랜에 없는 주면 null.
 * 그날 줄이 있으면 맨 앞 줄의 맨 앞에, 없으면 새 줄. 이미 있는 블록 id 는 건너뛰어요. 되돌리기는 남기지 않아요(내가 한 일이 아님).
 */
export function seedWeek(days: Days, stored: StoredPlan, sunday: string, seeded: Seeded | null, now: number, auto: AutoMode = "never", moveOf?: MoveOf): { days: Days; seeded: Seeded } | null {
  const sun = weekSunday(sunday);
  const mark: Seeded = seeded && seeded.plan === stored.id ? seeded : { plan: stored.id, weeks: [] };
  if (mark.weeks.includes(sun)) return null;
  const week = stored.plan.weeks.find((item) => item.sunday === sun);
  const nextMark: Seeded = { plan: stored.id, weeks: [...mark.weeks, sun].slice(-60) };
  if (!week || week.sessions.length === 0) return { days, seeded: nextMark };
  const have = new Set(days.lines.flatMap((line) => line.blocks.map((block) => block.id)));
  let lines = [...days.lines];
  for (const { date, block } of weekBlocks(week, stored.id)) {
    if (have.has(block.id)) continue;
    const first = dayLines({ lines }, date)[0];
    let line: BlockLine = first ? { ...first, blocks: [block, ...first.blocks], updatedAt: now } : { id: lineId(), date, slot: null, blocks: [block], updatedAt: now };
    line = aroundBlock(line, block.id, auto, moveOf);
    lines = first ? lines.map((item) => (item.id === first.id ? line : item)) : [...lines, line];
  }
  return { days: { ...days, lines }, seeded: nextMark };
}
