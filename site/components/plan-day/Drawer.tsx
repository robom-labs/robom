"use client";
// 서랍(⑱-18): 탭 7개 · 카드(트랙 · 동작 그림 + 시간 칩) · 끌어서 날짜 칸 · 폰 미리보기로, 또는 ＋ 로 고른 날에.
import { useState, type MouseEvent } from "react";
import { useDragSource } from "@/components/drag";
import { moveById } from "@/data/moves";
import type { SavedDay } from "@/lib/blocks/store";
import type { Block, FitLevel, RunKind, WalkKind } from "@/lib/blocks/types";
import { DRAWER_TABS, kindTimes, MINE_SOURCE, ROUTINES, routineBlock, workoutBlock, workoutKinds, type DrawerRoutine, type DrawerTab, type MoveOf } from "@/lib/plan-day";
import { BlockArt, fullName, KindIcon, shortName } from "./parts";

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `b-${Math.random().toString(36).slice(2, 12)}`);

export const moveOf: MoveOf = (id) => {
  const move = moveById(id);
  return move ? { name: move.name, dose: move.dose } : undefined;
};
export const moveSides = (id: string) => !!moveById(id)?.dose.perSide;

/** ＋ 로 넣기: 블록 + 누른 카드(날아가기 움직임의 출발점). 내 루틴은 savedId. */
export type AddRequest = { block?: Block; savedId?: string; from: HTMLElement | null };

type Props = { level: FitLevel; mine: readonly SavedDay[]; onAdd: (req: AddRequest) => void; pickedLabel: string; idBase: string; noDrag?: boolean };
type CardProps = { onAdd: (req: AddRequest) => void; noDrag?: boolean };

export function Drawer({ level, mine, onAdd, pickedLabel, idBase, noDrag }: Props) {
  const [tab, setTab] = useState<DrawerTab>("run");
  const panelId = `${idBase}-panel`;
  return (
    <div className="pd-drawer-in">
      <div className="pd-tabs" role="tablist" aria-label="넣을 훈련">
        {DRAWER_TABS.map((item) => (
          <button key={item.id} type="button" role="tab" id={`${idBase}-${item.id}`} className="pd-tab" aria-selected={tab === item.id} aria-controls={panelId} tabIndex={tab === item.id ? 0 : -1} onClick={() => setTab(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div id={panelId} role="tabpanel" aria-labelledby={`${idBase}-${tab}`}>
      <ul className="pd-cards" aria-label={`${pickedLabel}에 넣기`}>
        {tab === "run" || tab === "walk"
          ? workoutKinds(tab, level).map((kind) => <WorkoutCard key={`${tab}-${kind}`} mode={tab} kind={kind} level={level} onAdd={onAdd} noDrag={noDrag} />)
          : tab === "mine"
            ? mine.length
              ? mine.map((saved) => <MineCard key={saved.id} saved={saved} onAdd={onAdd} noDrag={noDrag} />)
              : <li className="pd-cards-empty" data-copy="empty">아직 저장한 하루가 없어요</li>
            : ROUTINES.filter((routine) => routine.group === tab).map((routine) => <RoutineCard key={routine.id} routine={routine} onAdd={onAdd} noDrag={noDrag} />)}
      </ul>
      </div>
    </div>
  );
}

function AddButton({ name, onClick }: { name: string; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button type="button" className="pd-add" aria-label={`${name} 넣기`} onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
    </button>
  );
}

const cardOf = (e: MouseEvent<HTMLElement>) => (e.currentTarget.closest(".pd-card") as HTMLElement | null);

function WorkoutCard({ mode, kind, level, onAdd, noDrag }: CardProps & { mode: "run" | "walk"; kind: RunKind | WalkKind; level: FitLevel }) {
  const times = kindTimes(mode, kind, level);
  const [min, setMin] = useState<number>((times as readonly number[]).includes(30) ? 30 : times[0]);
  const make = (): Block => ({ ...workoutBlock(mode, kind, min, level), id: newId() });
  const preview = { ...workoutBlock(mode, kind, min, level), id: "preview" } as Block;
  const source = useDragSource<Block>("drawer", make);
  const name = fullName(preview);
  return (
    <li className="pd-card" data-blk={mode === "run" ? "coral" : "green"} {...(noDrag ? {} : source)}>
      <div className="pd-card-top">
        <BlockArt block={preview} />
        <b className="pd-card-n" title={name}>{shortName(preview)}</b>
        <AddButton name={`${name} ${min}분`} onClick={(e) => onAdd({ block: make(), from: cardOf(e) })} />
      </div>
      <div className="pd-times" role="group" aria-label={`${name} 시간`}>
        {times.map((value) => (
          <button key={value} type="button" className="pd-time" aria-pressed={min === value} onClick={() => setMin(value)}>
            <span className="num">{value}</span>분
          </button>
        ))}
      </div>
    </li>
  );
}

function RoutineCard({ routine, onAdd, noDrag }: CardProps & { routine: DrawerRoutine }) {
  const make = (): Block => ({ ...routineBlock(routine, moveOf), id: newId() });
  const source = useDragSource<Block>("drawer", make);
  const kind = routine.group;
  return (
    <li className="pd-card" data-blk={kind === "warmup" ? "yellow" : kind === "drill" ? "orange" : kind === "strength" ? "purple" : "teal"} {...(noDrag ? {} : source)}>
      <div className="pd-card-top">
        <span className="pd-art pd-art--sm" aria-hidden="true"><KindIcon kind={kind} size={20} /></span>
        <b className="pd-card-n">{routine.name}</b>
        <AddButton name={`${routine.name}`} onClick={(e) => onAdd({ block: make(), from: cardOf(e) })} />
      </div>
      <span className="pd-card-s"><span className="pd-tag num">{routine.min}분</span><span className="pd-tag">동작 {routine.moves.length}</span></span>
    </li>
  );
}

function MineCard({ saved, onAdd, noDrag }: CardProps & { saved: SavedDay }) {
  const min = saved.blocks.reduce((sum, block) => sum + block.min, 0);
  const first = saved.blocks[0];
  const source = useDragSource<Block>(`${MINE_SOURCE}${saved.id}`, () => ({ ...(first ?? { kind: "rest", title: saved.name, min }), id: newId(), title: saved.name, min }));
  return (
    <li className="pd-card" data-blk="coral" {...(noDrag ? {} : source)}>
      <div className="pd-card-top">
        <span className="pd-art pd-art--sm" aria-hidden="true"><KindIcon kind={first?.kind ?? "run"} size={20} /></span>
        <b className="pd-card-n">{saved.name}</b>
        <AddButton name={saved.name} onClick={(e) => onAdd({ savedId: saved.id, from: cardOf(e) })} />
      </div>
      <span className="pd-card-s"><span className="pd-tag num">{min}분</span><span className="pd-tag">블록 {saved.blocks.length}</span></span>
    </li>
  );
}
