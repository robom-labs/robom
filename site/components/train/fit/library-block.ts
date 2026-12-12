// 이름 있는 훈련법 40(data/train-library, 찾기 ⌘K 의 /train/#id)을 블록 줄 훈련으로: 구조(compose) → steps[] → 트랙 그림 · [+ 넣기].
import type { BlockWorkout, RunKind } from "@/lib/blocks/types";
import type { Effort, Step, StepKind } from "@/lib/plan-engine/steps";
import { compose, type Segment } from "@/data/train-compose";
import type { Purpose, Workout } from "@/data/train-library";

function stepOf(seg: Segment): { kind: StepKind; effort: Effort } {
  if (seg.kind === "w") return { kind: "warmup", effort: 1 };
  if (seg.kind === "c") return { kind: "cooldown", effort: 1 };
  if (seg.kind === "r") return { kind: seg.pace >= 700 ? "walk" : "jog", effort: 1 };
  if (seg.kind === "e") return { kind: seg.level <= 1 ? "recovery" : "easy", effort: 1 };
  if (seg.hill) return { kind: "hill", effort: 3 };
  if (seg.level <= 2) return { kind: "easy", effort: 1 };
  if (seg.level === 3) return { kind: "tempo", effort: 2 };
  return { kind: seg.level === 4 ? "interval" : "repeat", effort: 3 };
}

/** 구조의 구간들 → steps[](같은 종류가 이어지면 하나로). */
export function libraryStepsOf(workout: Workout, minutes = workout.minutes): Step[] {
  const out: Step[] = [];
  for (const seg of compose(workout, minutes).segments) {
    if (seg.sec <= 0) continue;
    const { kind, effort } = stepOf(seg);
    const last = out[out.length - 1];
    if (last && last.kind === kind && last.effort === effort) last.min = Math.round(((last.min ?? 0) + seg.sec / 60) * 100) / 100;
    else out.push({ kind, min: Math.round((seg.sec / 60) * 100) / 100, effort });
  }
  return out;
}

const KIND: Record<Purpose, RunKind> = { speed: "interval", endu: "tempo", rec: "recovery", hill: "interval", base: "easy" };

/** 블록 안 훈련(source: named, ref = 훈련법 id). */
export function libraryWorkout(workout: Workout, minutes = workout.minutes): BlockWorkout {
  const kind: RunKind = workout.purpose === "endu" && minutes >= 60 ? "lsd" : KIND[workout.purpose];
  return { mode: "run", kind, min: minutes, steps: libraryStepsOf(workout, minutes), source: "named", ref: workout.id };
}
