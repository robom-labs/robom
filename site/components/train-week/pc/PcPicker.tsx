"use client";
// 칸의 ＋ 를 누르면 그 주 바로 아래로 펼쳐지는 고르기 판. 꼬리가 누른 칸을 가리켜요(시안 PlanPickPC).
import { useEffect, useRef, useState } from "react";
import type { DayCell, Payload, TrainWeekApi } from "@/lib/train-week/types";
import { Stepper } from "../parts";
import { Ic } from "./icons";
import { dayLabel } from "./payload";

const KINDS = [["run", "러닝"], ["gym", "근력"]] as const;

export function PcPicker({ api, cell, column, onClose }: { api: TrainWeekApi; cell: DayCell; column: number; onClose: () => void }) {
  // 러닝이 이미 든 날의 ＋ 는 근력부터 보여요.
  const [kind, setKind] = useState<"run" | "gym">(cell.run ? "gym" : "run");
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: "nearest" }); }, []);
  const put = (payload: Payload) => { api.put(payload, cell.date); onClose(); };
  const label = dayLabel(cell);
  return (
    <div
      ref={box} className="twp-pick" role="dialog" aria-label={`${label} 훈련 담기`} tabIndex={-1}
      style={{ "--col": column } as React.CSSProperties}
      onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}
    >
      <i className="twp-pick-tail" aria-hidden="true" />
      <div className="twp-pick-head">
        <h3>{label}</h3>
        <div className="twp-seg" role="group" aria-label="무엇을 담을지">
          {KINDS.map(([key, name]) => <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}>{name}</button>)}
        </div>
        {kind === "run"
          ? <Stepper label="달릴 시간" value={`${api.runMin}분`} onDown={() => api.stepRunMin(-1)} onUp={() => api.stepRunMin(1)} canDown={api.canRunDown} canUp={api.canRunUp} />
          : <Stepper label="근력 시간" value={`${api.gymMin}분`} onDown={() => api.stepGymMin(-1)} onUp={() => api.stepGymMin(1)} canDown={api.gymMin > 10} canUp={api.gymMin < 20} />}
        <button type="button" className="twp-close" aria-label="닫기" onClick={onClose}><Ic name="x" /></button>
      </div>
      <div className="twp-pick-rows">
        {kind === "run"
          ? api.menu.map((item) => <PickRow key={item.key} tone={item.tone} name={item.name} sub={[item.tagName, item.effort, item.pace].filter(Boolean).join(" · ")} min={item.min} on={api.isIn({ kind: "run", item }, cell.date)} onPut={() => put({ kind: "run", item })} />)
          : api.gymGroups.flatMap((group) => group.items).map((item) => <PickRow key={item.id} tone="strength" name={item.name} sub={item.use} min={item.min} on={api.isIn({ kind: "gym", item }, cell.date)} onPut={() => put({ kind: "gym", item })} />)}
      </div>
    </div>
  );
}

function PickRow({ tone, name, sub, min, on, onPut }: { tone: string; name: string; sub: string; min: number; on: boolean; onPut: () => void }) {
  return (
    <button type="button" className="twp-pick-row" data-tone={tone} disabled={on} onClick={onPut}>
      <i aria-hidden="true" />
      <span className="twp-pick-name"><b>{name}</b>{sub && <small>{sub}</small>}</span>
      {on ? <span className="twp-pick-in">담김</span> : <span className="twp-num"><b>{min}</b>분</span>}
    </button>
  );
}
