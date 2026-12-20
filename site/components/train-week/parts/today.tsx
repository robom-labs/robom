"use client";
// 오늘(폰 · 오늘 띠 · 오늘 화면)에 함께 쓰는 작은 부품(러닝 부품 방).
import { useRef } from "react";
import { Glyph, IconClose, IconPlay } from "@/components/icons";
import { A } from "@/components/ui/A";
import type { GymItem, Payload, RunItem, Side, TodayGym, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState, useGrab } from "../drag";
import { IconPlus, Track, runFrom, type Layout } from "./run";

type Base = { api: TrainWeekApi; layout: Layout };
const SIDES: readonly { key: Side; name: string }[] = [{ key: "mine", name: "내 훈련표" }, { key: "program", name: "프로그램" }];
const CARE = [0, 3, 5, 10];
const nextCare = (min: number) => CARE.find((each) => each > min) ?? CARE[0];
const TRACK_W: Record<Layout, number> = { pc: 272, tablet: 360, mobile: 346 };

/** "이지런" → "이지런과", "지속주" → "지속주와" */
function withJosa(name: string): string {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0);
  const closed = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 > 0 : "013678lmnrLMNR".includes(last);
  return `${name}${closed ? "과" : "와"}`;
}

/** 폰 위 두 칸: 내 훈련표 · 프로그램(api.todayView.canSwitch 일 때만). */
export function SideTabs({ api, layout }: Base) {
  if (!api.todayView.canSwitch) return null;
  return (
    <div className="tw-seg tw-side" data-layout={layout} role="group" aria-label="오늘 할 러닝">
      {SIDES.map((side) => <button key={side.key} type="button" aria-pressed={api.todayView.side === side.key} onClick={() => { if (api.todayView.side !== side.key) api.setSide(side.key); }}>{side.name}</button>)}
    </div>
  );
}

/** 준비 운동 5분 · 마무리 5분 · 켬 — 설정 한 줄(누르면 0 · 3 · 5 · 10분). api.todayView.care.show 일 때만. */
export function CareLine({ api, layout }: Base) {
  const { care } = api.todayView;
  if (!care.show) return null;
  const chip = (name: string, min: number, set: (next: number) => void) => (
    <span className="tw-care-one"><span>{name}</span><button type="button" aria-label={`${name} ${min}분, 누르면 ${nextCare(min)}분`} onClick={() => set(nextCare(min))}><span>{min}분</span></button></span>
  );
  return (
    <div className="tw-care" data-layout={layout} data-off={!care.on || undefined} role="group" aria-label="준비 운동 · 마무리">
      {chip("준비 운동", care.warm, (warm) => api.setCare({ warm, on: true }))}
      {chip("마무리", care.cool, (cool) => api.setCare({ cool, on: true }))}
      <button type="button" className="tw-care-on" role="switch" aria-checked={care.on} aria-label="준비 운동 · 마무리" onClick={() => api.setCare({ on: !care.on })}><span>{care.on ? "켬" : "끔"}</span></button>
    </div>
  );
}

// ── 오늘 할 일 ──
const gymPayload = (gym: TodayGym, date: string): Payload => {
  const item: GymItem = gym.item ?? { id: gym.id ?? gym.blockId, name: gym.name, group: "fix", min: gym.min, sets: 0, use: "", legs: false, moves: [], refs: [] };
  return { kind: "gym", item, from: { date, blockId: gym.blockId } };
};

function Out({ name, onOut }: { name: string; onOut: () => void }) {
  return <button type="button" className="tw-out" data-nodrag="" aria-label={`${name} 빼기`} onClick={onOut}><IconClose size={18} strokeWidth={2} /></button>;
}

function RunCell({ api, layout, item, onOut }: Base & { item: RunItem; onOut: (payload: Payload) => void }) {
  const payload: Payload = { kind: "run", item, from: runFrom(api, item, api.today) };
  const grab = useGrab(payload.from ? payload : null);
  return (
    <li className="tw-today-run" data-layout={layout} {...grab}>
      <div className="tw-today-track" key={item.key}><Track item={item} w={TRACK_W[layout]} /></div>
      <div className="tw-today-line">
        <i className="tw-dot" style={{ background: `var(--t-${item.tone})` }} />
        <span className="tw-today-t"><b>{item.name}</b><span>{[item.effort, item.pace].filter(Boolean).join(" · ")}</span></span>
        <span className="tw-min"><b className="tw-num">{item.min}</b>분</span>
        <Out name={item.name} onOut={() => onOut(payload)} />
      </div>
    </li>
  );
}

function GymCell({ api, layout, gym, big, onOut }: Base & { gym: TodayGym; big: boolean; onOut: (payload: Payload) => void }) {
  const payload = gymPayload(gym, api.today);
  const grab = useGrab(payload);
  const line = gym.item ? `${gym.item.moves.length}동작 · ${gym.item.sets}세트` : "";
  return (
    <li className="tw-today-gym" data-layout={layout} data-big={big || undefined} {...grab}>
      {big && <span className="tw-today-gic"><Glyph name="strength" size={40} /></span>}
      <div className="tw-today-line">
        <i className="tw-dot" style={{ background: "var(--t-strength)" }} />
        <span className="tw-today-t"><b>{gym.name}</b>{big && line && <span>{line}</span>}</span>
        <span className="tw-min"><b className="tw-num">{gym.min}</b>분</span>
        <Out name={gym.name} onOut={() => onOut(payload)} />
      </div>
    </li>
  );
}

/** 오늘 할 일 줄들(러닝 큰 칸 + 근력 줄 + 빼기). 끌어서 꺼낼 수 있어요. 비었으면 권하는 훈련 하나, 끌어 오는 중이면 놓을 자리. */
export function TodayList({ api, layout }: Base) {
  const { run, gyms, empty, suggest } = api.todayView;
  const { active, over } = useDragState();
  const box = useRef<HTMLUListElement>(null);
  const mine = active?.from === "program-today" || (typeof active?.from === "object" && active.from.date === api.today);
  const coming = active && !mine ? active : null;
  const out = (payload: Payload) => { api.takeOut(payload); box.current?.focus({ preventScroll: true }); };
  const swap = coming?.kind === "run" && run && run.key !== coming.item.key ? `${withJosa(run.name)} 바꿈` : "";
  const drop = coming && (
    <li className="tw-today-drop" data-kind={coming.kind} data-over={over === "phone" || over === api.today || undefined}>
      {coming.kind === "run" && <Track item={coming.item} w={TRACK_W[layout]} quiet />}
      <b>놓기</b>{swap && <span>{swap}</span>}
    </li>
  );
  return (
    <ul className="tw-today" data-layout={layout} ref={box} tabIndex={-1} aria-label="오늘 할 훈련">
      {coming?.kind === "run" ? drop : run && <RunCell api={api} layout={layout} item={run} onOut={out} />}
      {gyms.map((gym, index) => <GymCell key={gym.blockId} api={api} layout={layout} gym={gym} big={!run && !coming && index === 0} onOut={out} />)}
      {coming?.kind === "gym" && drop}
      {empty && !coming && (
        <li className="tw-today-empty">
          <b>훈련 담기</b>
          {suggest && <><Track item={suggest} w={TRACK_W[layout]} quiet /><button type="button" className="tw-today-add" onClick={() => api.put({ kind: "run", item: suggest }, api.today)}><IconPlus size={18} />{suggest.name} 담기</button></>}
        </li>
      )}
    </ul>
  );
}

/** [시작 · 50분] 큰 단추(api.todayView.startHref). 비었으면 안 보여요. */
export function StartButton({ api, layout }: Base) {
  const { startHref, totalMin, done, empty } = api.todayView;
  if (empty || !startHref) return null;
  return <A className="tw-start" data-layout={layout} data-done={done || undefined} href={startHref}><IconPlay size={18} strokeWidth={2.2} className="tw-start-ic" /><span>{done ? "다시 시작" : "시작"}</span><span className="tw-start-min">{totalMin}분</span></A>;
}

/** 되돌리기 한 줄(api.canUndo). */
export function UndoBar({ api }: { api: TrainWeekApi }) {
  return api.canUndo ? <button type="button" className="tw-undo" onClick={api.undo}>되돌리기</button> : null;
}
