"use client";
// 태블릿 훈련 화면(768~1179 · 아이패드 · 갤럭시탭). 기록 한 줄 · 네 탭 · 아래 넓은 오늘 띠.
//   내 플랜 = 한 주 줄(시안 2판 TabA) + 고른 날 상세 · 러닝 / 근력 = 목록과 상세 나란히 · 프로그램 = 공통 판.
import { useCallback, useRef, useState, type MouseEvent } from "react";
import type { DayCell, Selected, TrainWeekApi } from "@/lib/train-week/types";
import { GymDetail, GymPanel, ProgramPanel, RecordLine, RunDetail, RunPanel, TrainTabs } from "../parts";
import { TodayDock, TodaySheet } from "./TodayDock";
import { PcSideV3 } from "../pc/PcPlanV3";
import { PickSheet } from "../mobile/PickSheet";
import { PickTiles, PlanV3 } from "../mobile/PlanV3";
import { findGym } from "./bits";

export function TabletTrainWeek({ api }: { api: TrainWeekApi }) {
  const { tab, strip } = api;
  const [sheet, setSheet] = useState(false);
  const box = useRef<HTMLButtonElement | null>(null);

  const closeSheet = useCallback(() => { setSheet(false); box.current?.focus({ preventScroll: true }); }, []);
  /** 띠의 요일을 누르면 내 플랜의 이번 주로 가서 그날을 펼쳐요. 빈 날이면 고르기 판을 열어요. */
  const goDay = (cell: DayCell) => {
    setSheet(false);
    api.setTab("plan");
    for (let off = api.weekOffset; off !== 0; off -= Math.sign(off)) api.shiftWeek(off > 0 ? -1 : 1);
    if (cell.empty && cell.canEdit) { setPickKind("tiles"); setSwap(false); setPickDate(cell.date); }
  };
  const [pickDate, setPickDate] = useState<string | null>(null);
  const [pickKind, setPickKind] = useState<"tiles" | "list">("tiles");
  const [swap, setSwap] = useState(false);
  // 길게 눌러 끌 때 안드로이드의 눌러서 여는 메뉴가 끼어들지 않게.
  const noMenu = (event: MouseEvent) => { if ((event.target as HTMLElement).closest("[data-tw-grab]") && window.matchMedia("(pointer: coarse)").matches) event.preventDefault(); };

  // 아직 고른 것이 없으면 오늘 담은 것, 그것도 없으면 첫 줄. 상세 자리가 비지 않아요.
  const now = strip.find((cell) => cell.isToday);
  const run = api.selected?.kind === "run" ? api.selected.item : now?.run?.item ?? api.menu[0] ?? null;
  const gym = api.selected?.kind === "gym" ? findGym(api, api.selected.item.id) ?? api.selected.item : findGym(api, now?.gyms[0]?.id ?? null) ?? api.gymGroups.find((group) => group.items.length)?.items[0] ?? null;
  // 상세에 보이는 줄이 목록에서도 켜져요.
  const withPick = (selected: Selected): TrainWeekApi => ({ ...api, selected });

  return (
    <div className="twt" data-tw-device="tablet" data-ready={api.ready || undefined} onContextMenu={noMenu}>
      <div className="twt-body" inert={sheet}>
        {tab === "run" && <RecordLine api={api} layout="tablet" />}
        <TrainTabs api={api} layout="tablet" />
        <div className="twt-panel" role="tabpanel" aria-labelledby={`tw-tab-${tab}`} data-tab={tab}>
          {/* 시안 2판 TabA: 내 플랜 = 왼쪽 한 주 줄(PlanV3) · 오른쪽 고른 날 상세(PcSideV3). */}
          {tab === "plan" && (
            <div className="twt-split">
              <PlanV3 api={api} start={false} onPick={(date, swap = false) => { setPickKind("tiles"); setSwap(swap); setPickDate(date); }} />
              <div className="twt-side"><PcSideV3 api={api} day={null} onChange={(date) => { setPickKind("tiles"); setSwap(true); setPickDate(date); }} /></div>
            </div>
          )}
          {tab === "run" && (
            <div className="twt-split">
              <RunPanel api={withPick(run && { kind: "run", item: run, date: null })} layout="tablet" />
              {run && <div className="twt-side"><RunDetail key={run.key} api={api} layout="tablet" item={run} /></div>}
            </div>
          )}
          {tab === "gym" && (
            <div className="twt-split">
              <GymPanel api={withPick(gym && { kind: "gym", item: gym })} layout="tablet" />
              {gym && <div className="twt-side"><GymDetail key={gym.id} api={api} layout="tablet" item={gym} /></div>}
            </div>
          )}
          {tab === "program" && <ProgramPanel api={api} layout="tablet" />}
        </div>
      </div>
      {sheet && <TodaySheet api={api} onClose={closeSheet} />}
      {pickDate && (pickKind === "tiles"
        ? <PickTiles api={api} date={pickDate} replace={swap} onClose={() => setPickDate(null)} onGym={() => setPickKind("list")} onPut={() => {}} />
        : <PickSheet api={api} date={pickDate} start="gym" onClose={() => setPickDate(null)} />)}
      {tab !== "plan" && <TodayDock api={api} open={sheet} setOpen={(next) => (next ? setSheet(true) : closeSheet())} boxRef={box} onDay={goDay} />}
    </div>
  );
}
