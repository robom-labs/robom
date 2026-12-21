"use client";
// 빈 날 ＋ → 아래에서 올라오는 고르기 판(러닝 · 근력). 줄을 누르면 그날에 들어가고 판이 닫혀요.
import { useState } from "react";
import type { TrainWeekApi } from "@/lib/train-week/types";
import { GymRow, RunRow, Stepper } from "../parts";
import { BottomSheet } from "./BottomSheet";
import { dayTitle } from "./model";

const KINDS = [["run", "러닝"], ["gym", "근력"]] as const;

export function PickSheet({ api, date, onClose, start = "run" }: { api: TrainWeekApi; date: string; onClose: () => void; start?: "run" | "gym" }) {
  const [kind, setKind] = useState<"run" | "gym">(start);
  const tools = (
    <div className="twm-seg" role="group" aria-label="종류">
      {KINDS.map(([key, name]) => <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}>{name}</button>)}
    </div>
  );
  return (
    <BottomSheet title={dayTitle(date)} tools={tools} onClose={onClose} anchor={date}>
      <div className="twm-sheet-time">
        <span>시간</span>
        {kind === "run"
          ? <Stepper label="달릴 시간" value={`${api.runMin}분`} onDown={() => api.stepRunMin(-1)} onUp={() => api.stepRunMin(1)} canDown={api.canRunDown} canUp={api.canRunUp} />
          : <Stepper label="근력 시간" value={`${api.gymMin}분`} onDown={() => api.stepGymMin(-1)} onUp={() => api.stepGymMin(1)} canDown={api.gymMin > 10} canUp={api.gymMin < 20} />}
      </div>
      {kind === "run"
        ? <div className="twm-sheet-rows">{api.menu.map((item) => <RunRow key={item.key} api={api} layout="mobile" item={item} target={date} onPut={onClose} />)}</div>
        : api.gymGroups.map((group) => group.items.length > 0 && (
          <div key={group.key} className="twm-sheet-rows" role="group" aria-label={group.name}>
            <h3>{group.name}</h3>
            {group.items.map((item) => <GymRow key={item.id} api={api} layout="mobile" item={item} target={date} onPut={onClose} />)}
          </div>
        ))}
    </BottomSheet>
  );
}
