"use client";
// 칸의 ＋ 를 누르면 그 주 바로 아래로 펼쳐지는 고르기 판. 꼬리가 누른 칸을 가리켜요(시안 PlanPickPC).
import { useEffect, useRef, useState } from "react";
import type { DayCell, TrainWeekApi } from "@/lib/train-week/types";
import { GymRow, RunRow, Stepper } from "../parts";
import { Ic } from "./icons";
import { dayLabel } from "./payload";

const KINDS = [["run", "러닝"], ["gym", "근력"]] as const;

export function PcPicker({ api, cell, column, onClose }: { api: TrainWeekApi; cell: DayCell; column: number; onClose: () => void }) {
  // 러닝이 이미 든 날의 ＋ 는 근력부터 보여요.
  const [kind, setKind] = useState<"run" | "gym">(cell.run ? "gym" : "run");
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: "nearest" }); }, []);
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
        <div className="tw-seg twp-seg" role="group" aria-label="무엇을 담을지">
          {KINDS.map(([key, name]) => <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}>{name}</button>)}
        </div>
        {kind === "run"
          ? <Stepper label="달릴 시간" value={`${api.runMin}분`} onDown={() => api.stepRunMin(-1)} onUp={() => api.stepRunMin(1)} canDown={api.canRunDown} canUp={api.canRunUp} />
          : <Stepper label="근력 시간" value={`${api.gymMin}분`} onDown={() => api.stepGymMin(-1)} onUp={() => api.stepGymMin(1)} canDown={api.gymMin > 10} canUp={api.gymMin < 20} />}
        <button type="button" className="twp-close" aria-label="닫기" onClick={onClose}><Ic name="x" /></button>
      </div>
      <div className="twp-pick-rows" data-kind={kind}>
        {kind === "run"
          ? api.menu.map((item) => <RunRow key={item.key} api={api} layout="pc" item={item} target={cell.date} onPut={onClose} />)
          : api.gymGroups.flatMap((group) => group.items).map((item) => <GymRow key={item.id} api={api} layout="pc" item={item} target={cell.date} onPut={onClose} />)}
      </div>
    </div>
  );
}
