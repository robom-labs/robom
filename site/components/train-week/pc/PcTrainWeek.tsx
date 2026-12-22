"use client";
// PC 훈련 화면(1180~): 기록 한 줄 → 탭 → 가운데 내용 + 오른쪽에 늘 서 있는 폰(시안 PlanPC · RunPC · GymPC · ProgPC).
import { useEffect, useRef, useState } from "react";
import type { Selected, TrainWeekApi } from "@/lib/train-week/types";
import { GymDetail, GymPanel, ProgramPanel, RecordLine, RunDetail, RunPanel, TrainTabs } from "../parts";
import { PcPhone } from "./PcPhone";
import { PcPlanV3, PcSideV3 } from "./PcPlanV3";
import { findGym } from "./payload";

export function PcTrainWeek({ api }: { api: TrainWeekApi }) {
  /** 내 플랜에서 고른 날(없으면 오늘부터 훈련이 든 첫 날) */
  const [day, setDay] = useState<{ date: string } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // 날을 누를 때마다(같은 날을 다시 눌러도) 그날 상세가 보이는 데까지만 굴려요.
  useEffect(() => { if (day) box.current?.querySelector(`.twp-day[data-date="${day.date}"]`)?.scrollIntoView({ block: "nearest" }); }, [day]);
  const pickDay = (date: string) => {
    setDay({ date });
    // 지난주를 보고 있었으면 이번 주 · 다음 주로 돌아와요.
    for (let back = api.weekOffset; back < 0; back += 1) api.shiftWeek(1);
    if (api.tab !== "plan") api.setTab("plan");
  };
  const { tab, selected } = api;
  // 고른 것이 없으면 오늘 담은 것, 그것도 없으면 첫 줄(태블릿과 같음).
  const now = api.strip.find((cell) => cell.isToday);
  const run = selected?.kind === "run" ? selected.item : now?.run?.item ?? api.menu[0] ?? null;
  const gym = selected?.kind === "gym" ? selected.item : findGym(api, now?.gyms[0]?.id ?? null) ?? api.gymGroups.find((group) => group.key === "post")?.items[0] ?? api.gymGroups[0]?.items[0] ?? null;
  /** 목록에 주는 값: 옆 상세에 보이는 줄이 켜지고, ＋ 로 오늘 담으면 옆 상세도 그 훈련으로. */
  const listApi = (shown: Selected): TrainWeekApi => ({
    ...api, selected: shown,
    put: (payload, date) => {
      const saved = api.put(payload, date);
      if (saved && date === api.today) api.select(payload.kind === "run" ? { kind: "run", item: payload.item, date: null } : { kind: "gym", item: payload.item });
      return saved;
    },
  });
  return (
    <div ref={box} className="twp" data-tw-device="pc" data-ready={api.ready || undefined} data-tab={tab}>
      <div className="twp-main">
        {tab === "run" && <RecordLine api={api} layout="pc" />}
        <TrainTabs api={api} layout="pc" />
        {tab === "plan" && <PcPlanV3 api={api} day={day?.date ?? null} onDay={(date) => { api.select(null); setDay({ date }); }} pick={pick} setPick={setPick} />}
        {tab === "run" && (
          <div className="twp-two">
            <div className="twp-list"><RunPanel api={listApi(run && { kind: "run", item: run, date: null })} layout="pc" /></div>
            {run && <div className="twp-side"><RunDetail key={run.key} api={api} layout="pc" item={run} /></div>}
          </div>
        )}
        {tab === "gym" && (
          <div className="twp-two">
            <div className="twp-list"><GymPanel api={listApi(gym && { kind: "gym", item: gym })} layout="pc" /></div>
            {gym && <div className="twp-side"><GymDetail key={gym.id} api={api} layout="pc" item={gym} /></div>}
          </div>
        )}
        {tab === "program" && <ProgramPanel api={api} layout="pc" />}
      </div>
      {tab === "plan" ? <PcSideV3 api={api} day={day?.date ?? null} onChange={(date) => setPick(date)} onDay={(date) => { api.select(null); setDay({ date }); }} /> : <PcPhone api={api} onDay={pickDay} />}
    </div>
  );
}
