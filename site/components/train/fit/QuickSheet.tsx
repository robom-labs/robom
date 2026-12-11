"use client";
// [오늘 N분](⑱-1 빠른 만들기): 분을 고르면 추천 1 + 다른 것 2(quickPick) · 시간이 남으면 "근력 10분 더하기" → [+ 오늘에 넣기](블록 줄 저장).
import { useState } from "react";
import { Modal, buttonClass } from "@/components/ui";
import type { Feel, FitLevel, WalkSpeed } from "@/lib/blocks/types";
import { customMin, fitLabel, fitTitle, quickPick, type FitKind, type FitMode, type QuickOption } from "@/lib/fit";
import type { PaceSet } from "@/lib/plan-engine/paces";
import { TrackArt } from "../TrackArt";

export type QuickAdd = { option: QuickOption; strength: boolean };

export function QuickSheet({ open, onClose, start, level, mode, speed, planKind, feel, paces, onAdd }: {
  open: boolean;
  onClose: () => void;
  start: number;
  level: FitLevel;
  mode: FitMode;
  speed: WalkSpeed;
  planKind: FitKind | null;
  feel?: Feel | null;
  paces: PaceSet;
  onAdd: (add: QuickAdd) => void;
}) {
  const [min, setMin] = useState(start);
  const [chosen, setChosen] = useState(0);
  const [strength, setStrength] = useState(false);
  const result = quickPick({ min, level, mode, speed, planKind, feel, paces });
  const options = [result.pick, ...result.others];
  const option = options[Math.min(chosen, options.length - 1)];
  const step = (delta: number) => { setMin((now) => customMin(now + delta)); setChosen(0); };
  return (
    <Modal open={open} onClose={onClose} title="오늘 쓸 시간" labelledBy="fp-quick-title" className="fp-sheet" wide>
      <div className="fp-stepper fp-stepper--big" role="group" aria-label="오늘 쓸 분">
        <button type="button" onClick={() => step(-5)} aria-label="5분 줄이기" disabled={min <= 15}>−</button>
        <b className="num" aria-live="polite">{min}<small>분</small></b>
        <button type="button" onClick={() => step(5)} aria-label="5분 늘리기" disabled={min >= 240}>+</button>
      </div>
      <ul className="fp-quick">
        {options.map((item, index) => (
          <li key={`${item.mode}-${item.kind}`}>
            <button type="button" className="fp-qopt" aria-pressed={index === chosen} onClick={() => setChosen(index)}>
              <TrackArt size="card" steps={item.workout.steps} paces={paces} still label={fitTitle(item.workout)} />
              <span className="fp-qt">
                {index === 0 && <span className="fp-tag">추천</span>}
                <b>{item.star && <span className="fp-star" aria-label="오늘 플랜">★</span>}{fitTitle(item.workout)}</b>
                <small>{fitLabel(item.workout)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {result.addStrength && (
        <button type="button" className="ui-chip fp-plus" aria-pressed={strength} onClick={() => setStrength((now) => !now)}>근력 10분 더하기</button>
      )}
      <button type="button" className={buttonClass({ variant: "primary", size: "lg", block: true, className: "fp-add" })} onClick={() => onAdd({ option, strength: strength && !!result.addStrength })}>+ 오늘에 넣기</button>
    </Modal>
  );
}
