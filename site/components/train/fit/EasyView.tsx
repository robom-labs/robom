"use client";
// 쉬운 화면(⑱-2 · ⑱-15 ㄹ): 첫걸음 ~ 입문 기본. 표 대신 "오늘 이거 하나" 큰 카드 + 내 프로그램 + [전체 보기].
// 첫걸음은 페이스 숫자 대신 숨(숫자는 눌러야).
import { useState } from "react";
import { buttonClass } from "@/components/ui";
import { PROGRAMS } from "@/data/train-v2/programs";
import { isFirstStep, type Block, type BlockWorkout, type FitLevel, type WalkSpeed } from "@/lib/blocks/types";
import { fitLabel, fitTitle, mainPace, paceText, programBlock, programsFor, quickPick, type FitKind, type FitMode } from "@/lib/fit";
import type { PaceSet } from "@/lib/plan-engine/paces";
import { TrackArt } from "../TrackArt";

export function EasyView({ level, min, mode, speed, planKind, paces, speedUnit, mile, onAdd, onQuick, onProgram, onAll }: {
  level: FitLevel;
  min: number;
  mode: FitMode;
  speed: WalkSpeed;
  planKind: FitKind | null;
  paces: PaceSet;
  speedUnit: boolean;
  mile?: boolean;
  onAdd: (workout: BlockWorkout, from: Element) => void;
  onQuick: () => void;
  onProgram: (block: Block) => void;
  onAll: () => void;
}) {
  const [showPace, setShowPace] = useState(false);
  const { pick } = quickPick({ min, level, mode, speed, planKind, paces });
  const workout = pick.workout;
  const pace = paceText(mainPace(workout, paces), speedUnit, mile);
  const breath = isFirstStep(level);
  const programs = programsFor(level, PROGRAMS, mode);
  return (
    <div className="fp-easy">
      <section className="fp-one" aria-labelledby="fp-one-title">
        <h2 className="fp-one-k" id="fp-one-title">오늘 이거 하나</h2>
        <TrackArt size="large" steps={workout.steps} paces={paces} still />
        <p className="fp-one-t"><b>{pick.star && <span className="fp-star" aria-label="오늘 플랜">★</span>}{fitTitle(workout)}</b><small>{fitLabel(workout)}</small></p>
        <div className="fp-pace" role="group" aria-label="페이스">
          {breath && !showPace ? (
            <>
              <span className="fp-breath">숨 · 말하며 갈 만큼</span>
              <button type="button" className="ui-chip" onClick={() => setShowPace(true)}>숫자 보기</button>
            </>
          ) : (
            <span className="fp-pv"><b className="num">{pace.value}</b><small>{pace.unit}</small></span>
          )}
        </div>
        <div className="fp-one-acts">
          <button type="button" className={buttonClass({ variant: "primary", size: "lg", className: "fp-add" })} onClick={(event) => onAdd(workout, event.currentTarget)}>+ 오늘에 넣기</button>
          <button type="button" className={buttonClass({ variant: "secondary", size: "lg" })} onClick={onQuick}>다른 것</button>
        </div>
      </section>
      <section className="fp-progs" aria-labelledby="fp-progs-title">
        <h2 className="ui-h2" id="fp-progs-title">내 프로그램</h2>
        <ul>
          {programs.map((program) => {
            const block = programBlock(program, 2, 1, 0, "", paces);
            return (
              <li key={program.id}>
                <button type="button" className="fp-prog" onClick={() => onProgram(block)}>
                  <TrackArt size="card" steps={block.workout?.steps ?? []} paces={paces} still mid={`${block.min}분`} label={program.name} />
                  <span className="fp-prog-t"><b>{program.name}</b><small>{program.repeat ? "주 2번" : `${program.length}주 · 주 2번`}</small></span>
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className={buttonClass({ variant: "secondary", block: true })} onClick={onAll}>전체 보기</button>
      </section>
    </div>
  );
}
