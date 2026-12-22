// 내가 만든 러닝(시안 2판 TrainE 「훈련 만들기」): 구간 줄 × 반복 → 훈련(RunItem).
// 구간 둘(질주 + 회복)을 되풀이하면 반복 한 줄(reps · rest)로, 하나면 그 구간을 되풀이, 셋 이상이면 줄을 차례로 펼쳐요.
import type { Step } from "../plan-engine/steps";
import { runItem } from "./item";
import { MY_PART_NAME, type MyPart, type MyRun } from "./settings";
import type { Ability } from "./settings";
import type { RunItem, TagKey } from "./types";

const KIND: Record<MyPart["kind"], Pick<Step, "kind" | "effort">> = {
  fast: { kind: "interval", effort: 3 },
  rest: { kind: "jog", effort: 1 },
  easy: { kind: "easy", effort: 1 },
  tempo: { kind: "tempo", effort: 2 },
};
const stepOf = (part: MyPart): Step => ({ ...KIND[part.kind], ...(part.m ? { m: part.m } : { min: (part.sec ?? 60) / 60 }) });

export function myRunSteps(run: Pick<MyRun, "parts" | "reps">): Step[] {
  const { parts, reps } = run;
  if (!parts.length) return [];
  if (parts.length === 2 && reps > 1) return [{ ...stepOf(parts[0]), reps, rest: stepOf(parts[1]) }];
  if (parts.length === 1) return [{ ...stepOf(parts[0]), ...(reps > 1 ? { reps } : {}) }];
  return Array.from({ length: reps }, () => parts.map(stepOf)).flat();
}

/** "400m" · "2:00" */
export const partAmount = (part: MyPart) => (part.m ? (part.m >= 1000 && part.m % 100 === 0 ? `${part.m / 1000}km` : `${part.m}m`) : `${Math.floor((part.sec ?? 0) / 60)}:${String((part.sec ?? 0) % 60).padStart(2, "0")}`);

/** 처음 이름: 질주가 있으면 「400m 6회」, 아니면 「템포런 20:00」. */
export function myRunName(run: Pick<MyRun, "parts" | "reps">): string {
  const lead = run.parts.find((part) => part.kind === "fast") ?? run.parts[0];
  if (!lead) return "내 훈련";
  return lead.kind === "fast" ? `${partAmount(lead)} ${run.reps}회` : `${MY_PART_NAME[lead.kind]} ${partAmount(lead)}${run.reps > 1 ? ` × ${run.reps}` : ""}`;
}

const tagOf = (run: Pick<MyRun, "parts">): TagKey => (run.parts.some((part) => part.kind === "fast") ? "iv" : run.parts.some((part) => part.kind === "tempo") ? "tp" : "jog");

export function myRunItem(run: Pick<MyRun, "parts" | "reps" | "name">, ability: Ability): RunItem | null {
  const steps = myRunSteps(run);
  if (!steps.length) return null;
  return runItem({ ability, tag: tagOf(run), name: run.name || myRunName(run), steps, source: "custom" });
}
