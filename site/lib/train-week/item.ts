// 구간(steps) → 화면이 쓰는 러닝 훈련(RunItem) · 블록. 분 · 거리 · 페이스는 plan-engine 한 곳에서 계산해요.
import type { Block, BlockWorkout, RunKind } from "../blocks/types";
import { paceParts } from "../format";
import { flatten, type Step, type StepKind } from "../plan-engine/steps";
import { formatPace, paceOf, type PaceSet } from "../plan-engine/paces";
import type { Ability, Show } from "./settings";
import type { RunItem, StepRow, TagKey, Tone } from "./types";

export const TAGS: Record<TagKey, { name: string; tone: Tone; effort: string; effortN: 1 | 2 | 3; kind: RunKind; main: StepKind | null }> = {
  jog: { name: "이지런", tone: "easy", effort: "편하게", effortN: 1, kind: "easy", main: "easy" },
  tp: { name: "템포런", tone: "tempo", effort: "조금 힘들게", effortN: 2, kind: "tempo", main: "tempo" },
  iv: { name: "인터벌", tone: "interval", effort: "힘들게", effortN: 3, kind: "interval", main: "interval" },
  ls: { name: "롱런", tone: "lsd", effort: "편하게 길게", effortN: 1, kind: "lsd", main: "long" },
  rc: { name: "회복주", tone: "rest", effort: "아주 편하게", effortN: 1, kind: "recovery", main: "recovery" },
  rp: { name: "대회 페이스", tone: "race", effort: "대회처럼", effortN: 3, kind: "race", main: "race" },
  wr: { name: "걷기·달리기", tone: "easy", effort: "숨차면 걷기", effortN: 1, kind: "walkrun", main: null },
  wk: { name: "걷기", tone: "easy", effort: "편하게", effortN: 1, kind: "easy", main: null },
  bu: { name: "빌드업", tone: "tempo", effort: "점점 빠르게", effortN: 2, kind: "tempo", main: "tempo" },
  hl: { name: "언덕 훈련", tone: "interval", effort: "힘들게", effortN: 3, kind: "interval", main: "hill" },
};
const STEP: Record<StepKind, { name: string; tone: Tone; effort: string }> = {
  // 시안 2판 용어: 준비 운동 · 마무리 운동, 인터벌 안은 질주 · 회복
  warmup: { name: "준비 운동", tone: "easy", effort: "가볍게" },
  cooldown: { name: "마무리 운동", tone: "rest", effort: "가볍게" },
  easy: { name: "이지런", tone: "easy", effort: "편하게" },
  long: { name: "천천히 길게", tone: "lsd", effort: "편하게" },
  recovery: { name: "회복주", tone: "rest", effort: "아주 편하게" },
  jog: { name: "회복", tone: "rest", effort: "아주 천천히" },
  walk: { name: "걷기", tone: "rest", effort: "" },
  marathon: { name: "풀코스 페이스", tone: "race", effort: "대회처럼" },
  tempo: { name: "템포런", tone: "tempo", effort: "조금 힘들게" },
  interval: { name: "질주", tone: "interval", effort: "힘들게" },
  repeat: { name: "질주", tone: "interval", effort: "아주 빠르게" },
  stride: { name: "질주", tone: "interval", effort: "빠르게" },
  hill: { name: "오르막", tone: "interval", effort: "힘들게" },
  race: { name: "대회 페이스", tone: "race", effort: "대회처럼" },
};

/** 분(소수 가능) → "2분 30초" · "20초". */
export function spanText(min: number) {
  const sec = Math.round(min * 60);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m ? `${m}분` : ""}${m && s ? " " : ""}${s ? `${s}초` : ""}` || "0분";
}
const MILE_M = 1609.344;
export const metersText = (m: number, show?: Show) =>
  (m < 1000 ? `${Math.round(m)}m` : show?.unit === "mile" ? `${Math.round((m / MILE_M) * 10) / 10}mi` : `${Math.round(m / 100) / 10}km`);
const amountOf = (step: { min?: number; m?: number }, show?: Show) => (step.m != null ? metersText(step.m, show) : spanText(step.min ?? 0));
/** "6:04~7:15/km" → 큰 숫자와 작은 단위. */
export const paceSplit = (pace: string) => { const at = pace.search(/(\/km|\/mi|km\/h|mph)$/); return at < 0 ? { value: pace, unit: "" } : { value: pace.slice(0, at), unit: pace.slice(at) }; };

const paceOut = (secs: readonly number[], show?: Show) => {
  if (!show || (show.unit === "km" && show.pace === "per")) return `${secs.map((sec) => formatPace(sec)).join("~")}/km`;
  const parts = secs.map((sec) => paceParts(sec, show));
  const values = parts.map((part) => part.value);
  return `${(show.pace === "speed" ? values.sort((a, b) => Number(a) - Number(b)) : values).join("~")}${parts[0].unit}`;
};

/** 구간 종류의 페이스 글("5:50~6:40/km" · 마일 설정이면 "/mi"). 기록으로 맞출 때만, 걷기 · 언덕은 없음. */
export function paceText(kind: StepKind, ability: Pick<Ability, "rec" | "paces" | "show">) {
  if (!ability.rec || kind === "walk" || kind === "hill") return "";
  const { paces } = ability;
  if (kind === "easy" || kind === "long" || kind === "warmup" || kind === "cooldown") return paceOut(paces.easy, ability.show);
  return paceOut([paceOf(paces)(kind)], ability.show);
}

/** 훈련 순서 줄(트랙 그림의 동그란 번호와 같은 순서). */
export function stepRows(steps: readonly Step[], ability: Pick<Ability, "rec" | "paces" | "show">): StepRow[] {
  return steps.map((step, index) => {
    const look = STEP[step.kind];
    const reps = step.reps ?? 1;
    const name = !ability.rec && (step.kind === "easy" || step.kind === "long") ? "달리기" : look.name;
    const pace = paceText(step.kind, ability);
    return {
      n: index + 1,
      tone: look.tone,
      label: `${name} ${amountOf(step, ability.show)}${reps > 1 ? ` × ${reps}` : ""}`,
      sub: step.rest && reps > 1 ? `사이 ${STEP[step.rest.kind].name} ${amountOf(step.rest, ability.show)}` : "",
      pace,
      effort: pace ? "" : look.effort,
    };
  });
}

const distOut = (m: number, show?: Show) => (show?.unit === "mile" ? { value: Math.round((m / MILE_M) * 10) / 10, unit: "mi" } : { value: Math.round(m / 100) / 10, unit: "km" });

/** 같은 훈련인지 가리는 값. */
export const keyOf = (name: string, min: number) => `${name}|${min}`;
const copySteps = (steps: readonly Step[]): Step[] => steps.map((step) => ({ ...step, ...(step.rest ? { rest: { ...step.rest } } : {}) }));
const isLongWalkrun = (tag: TagKey, steps: readonly Step[]) => tag === "ls" && steps.some((step) => step.rest?.kind === "walk");

export type RunItemInput = {
  tag: TagKey;
  name: string;
  steps: readonly Step[];
  ability: Pick<Ability, "rec" | "paces" | "level" | "show">;
  /** 화면에 적을 분(없으면 구간을 더한 값) */
  min?: number;
  lock?: number;
  source?: BlockWorkout["source"];
  ref?: string;
};

export function runItem({ tag, name, steps, ability, min, lock = 0, source = "custom", ref }: RunItemInput): RunItem {
  const look = TAGS[tag];
  const flat = flatten(steps, paceOf(ability.paces as PaceSet));
  const sec = flat.reduce((sum, item) => sum + item.sec, 0);
  const m = flat.reduce((sum, item) => sum + item.m, 0);
  const minutes = min ?? Math.max(1, Math.round(sec / 60));
  const main = look.main ? (steps.some((step) => step.kind === look.main) ? look.main : steps.find((step) => !["warmup", "cooldown", "walk"].includes(step.kind))?.kind ?? null) : null;
  const walk = tag === "wk";
  return {
    key: keyOf(name, minutes),
    tag, tagName: look.name, tone: look.tone, name, min: minutes,
    km: ability.rec && !walk ? Math.round(m / 100) / 10 : null,
    dist: ability.rec && !walk ? distOut(m, ability.show) : null,
    pace: main ? paceText(main, ability) : "",
    effort: look.effort, effortN: look.effortN,
    steps: copySteps(steps), rows: stepRows(steps, ability), lock,
    workout: {
      mode: walk ? "walk" : "run",
      kind: walk ? "easy" : isLongWalkrun(tag, steps) ? "walkrunLong" : look.kind,
      min: minutes, steps: copySteps(steps), source,
      ...(walk ? { speed: "easy" as const } : { level: ability.level }),
      ...(ref ? { ref } : {}),
    },
  };
}

/** 훈련 → 달력 · 폰에 담을 블록(id 는 저장할 때 새로). */
export const runBlock = (item: RunItem): Omit<Block, "id"> => ({
  kind: item.workout.mode === "walk" ? "walk" : "run",
  title: item.name,
  min: item.min,
  workout: { ...item.workout, steps: copySteps(item.workout.steps) },
});

const KIND_TAG: Record<string, TagKey> = { easy: "jog", tempo: "tp", interval: "iv", lsd: "ls", recovery: "rc", race: "rp", walkrun: "wr", walkrunLong: "ls" };
/** 블록의 훈련 묶음. */
export function tagOfWorkout(workout: Pick<BlockWorkout, "mode" | "kind" | "steps">, title = ""): TagKey {
  if (workout.mode === "walk") return "wk";
  if (workout.steps.some((step) => step.kind === "hill")) return "hl";
  if (/빌드업/.test(title) || workout.steps.some((step) => step.build)) return "bu";
  return KIND_TAG[workout.kind] ?? "jog";
}
