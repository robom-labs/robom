"use client";
// "유명 훈련" 접힌 줄(⑱-1 · ⑱-9): 이름 있는 훈련 90(data/train-v2/run-workouts)을 내 수준 가까운 것부터. 종류 칩으로 거르고, 누르면 자세히.
import { useMemo, useState } from "react";
import { RUN_WORKOUTS } from "@/data/train-v2/run-workouts";
import { RUN_KIND_NAME, type BlockWorkout, type FitLevel } from "@/lib/blocks/types";
import { engineLevel } from "@/lib/fit";
import type { PaceSet } from "@/lib/plan-engine/paces";
import type { WorkoutKind } from "@/lib/plan-engine/steps";
import { workoutCards, type MyPaces } from "@/lib/train-connect";
import { TrackArt } from "../TrackArt";

const KINDS: readonly WorkoutKind[] = ["easy", "tempo", "interval", "lsd", "recovery", "race"];

export function FamousRow({ level, paces, picked, onPick }: { level: FitLevel; paces: PaceSet; picked: string | null; onPick: (workout: BlockWorkout, title: string, from: HTMLElement) => void }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<WorkoutKind | null>(null);
  const mine: MyPaces = useMemo(() => ({ paces, level: engineLevel(level), from: "level" }), [paces, level]);
  const cards = useMemo(() => (open ? workoutCards({ kind }, mine) : []), [open, kind, mine]);
  return (
    <details className="fp-famous" onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}>
      <summary><span>유명 훈련</span><b className="num">{RUN_WORKOUTS.length}</b></summary>
      {open && (
        <>
          <div className="fp-chiprow" role="group" aria-label="유명 훈련 종류">
            <button type="button" className="ui-chip" aria-pressed={kind === null} onClick={() => setKind(null)}>전체</button>
            {KINDS.map((item) => <button key={item} type="button" className="ui-chip" aria-pressed={kind === item} onClick={() => setKind(item)}>{RUN_KIND_NAME[item]}</button>)}
          </div>
          <ul className="fp-famlist">
            {cards.map((card) => (
              <li key={card.workout.id}>
                <button
                  type="button"
                  className="fp-fam"
                  aria-pressed={picked === card.workout.id}
                  onClick={(event) => onPick({ mode: "run", kind: card.workout.kind, min: card.min, level, steps: card.workout.steps, source: "named", ref: card.workout.id }, card.workout.name, event.currentTarget)}
                >
                  <TrackArt size="card" steps={card.workout.steps} paces={paces} still label={card.workout.name} />
                  <b>{card.workout.name}</b>
                  <small className="num">{card.min}분</small>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}
