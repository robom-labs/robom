"use client";
// PC 훈련 화면(1180~): 기록 한 줄 → 탭 → 가운데 내용 + 오른쪽에 늘 서 있는 폰(시안 PlanPC · RunPC · GymPC · ProgPC).
import { useState } from "react";
import type { TrainWeekApi } from "@/lib/train-week/types";
import { GymDetail, GymPanel, ProgramPanel, RecordLine, RunDetail, RunPanel, TrainTabs } from "../parts";
import { PcPhone } from "./PcPhone";
import { PcPlan } from "./PcPlan";

export function PcTrainWeek({ api }: { api: TrainWeekApi }) {
  /** 내 플랜에서 고른 날(없으면 오늘부터 훈련이 든 첫 날) */
  const [day, setDay] = useState<string | null>(null);
  const pickDay = (date: string) => {
    setDay(date);
    // 지난주를 보고 있었으면 이번 주 · 다음 주로 돌아와요.
    for (let back = api.weekOffset; back < 0; back += 1) api.shiftWeek(1);
    if (api.tab !== "plan") api.setTab("plan");
  };
  const { tab, selected } = api;
  const run = selected?.kind === "run" ? selected.item : api.todayView.run ?? api.menu[0] ?? null;
  const gym = selected?.kind === "gym" ? selected.item : api.gymGroups.find((group) => group.key === "post")?.items[0] ?? api.gymGroups[0]?.items[0] ?? null;
  return (
    <div className="twp" data-tw-device="pc" data-ready={api.ready || undefined}>
      <div className="twp-main">
        <RecordLine api={api} layout="pc" />
        <TrainTabs api={api} layout="pc" />
        {tab === "plan" && <PcPlan api={api} day={day} onDay={setDay} />}
        {tab === "run" && (
          <div className="twp-two">
            <div className="twp-list"><RunPanel api={api} layout="pc" /></div>
            {run && <div className="twp-side"><RunDetail key={run.key} api={api} layout="pc" item={run} /></div>}
          </div>
        )}
        {tab === "gym" && (
          <div className="twp-two">
            <div className="twp-list"><GymPanel api={api} layout="pc" /></div>
            {gym && <div className="twp-side"><GymDetail key={gym.id} api={api} layout="pc" item={gym} /></div>}
          </div>
        )}
        {tab === "program" && <ProgramPanel api={api} layout="pc" />}
      </div>
      <PcPhone api={api} onDay={pickDay} />
    </div>
  );
}
