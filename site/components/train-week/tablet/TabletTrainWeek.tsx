"use client";
// 태블릿 훈련 화면(768~1179 · 아이패드 · 갤럭시탭). 기록 한 줄 · 네 탭 · 아래 넓은 오늘 띠.
//   내 플랜 = 두 주 달력(7칸) + 누른 날 상세 · 러닝 / 근력 = 목록과 상세 나란히 · 프로그램 = 공통 판.
import { useCallback, useRef, useState, type MouseEvent } from "react";
import type { DayCell, Selected, TrainWeekApi } from "@/lib/train-week/types";
import { GymDetail, GymPanel, ProgramPanel, RecordLine, RunDetail, RunPanel, RunRow, Stepper, TrainTabs, UndoBar } from "../parts";
import { TodayDock, TodaySheet } from "./TodayDock";
import { WeekBlock, type OpenDay, type Panel, type PickKind } from "./WeekBlock";
import { findGym } from "./bits";

/** 두 주 아래 상세: 누른 날 → 오늘 → 다음에 할 날. 아무것도 없으면 오늘 시간에 맞는 훈련을 바로 담게 보여요. */
function PlanDetail({ api, open, cell }: { api: TrainWeekApi; open: OpenDay; cell: DayCell | null }) {
  const gym = cell && (open?.gym && open.date === cell.date ? findGym(api, open.gym) : !cell.run ? findGym(api, cell.gyms[0]?.id ?? null) : null);
  if (gym) return <GymDetail api={api} layout="tablet" item={gym} />;
  if (cell?.run) return <RunDetail key={`${cell.date}${cell.run.blockId}`} api={api} layout="tablet" item={cell.run.item} date={cell.date} />;
  return (
    <section className="twt-first" aria-label="오늘 담을 훈련">
      <div className="twt-week-head"><h2>오늘</h2><Stepper label="오늘 달릴 시간" value={`${api.runMin}분`} onDown={() => api.stepRunMin(-1)} onUp={() => api.stepRunMin(1)} canDown={api.canRunDown} canUp={api.canRunUp} /></div>
      <div className="twt-first-rows">{api.menu.map((item) => <RunRow key={item.key} api={api} layout="tablet" item={item} />)}</div>
    </section>
  );
}

export function TabletTrainWeek({ api }: { api: TrainWeekApi }) {
  const { tab, strip, weeks, today } = api;
  const [open, setOpen] = useState<OpenDay>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [kind, setKind] = useState<PickKind>("run");
  const [sheet, setSheet] = useState(false);
  const box = useRef<HTMLButtonElement | null>(null);
  const cells = [...strip, ...weeks.flatMap((week) => week.cells)];
  const full = (date: string | undefined) => cells.find((cell) => cell.date === date && (cell.run || cell.gyms.length)) ?? null;
  const shown = full(open?.date) ?? full(today) ?? cells.find((cell) => cell.date > today && cell.run) ?? null;

  const closeSheet = useCallback(() => { setSheet(false); box.current?.focus({ preventScroll: true }); }, []);
  /** 띠의 요일을 누르면 내 플랜의 이번 주로 가서 그날을 펼쳐요. 빈 날이면 고르기 판을 열어요. */
  const goDay = (cell: DayCell) => {
    setSheet(false);
    api.setTab("plan");
    for (let off = api.weekOffset; off !== 0; off -= Math.sign(off)) api.shiftWeek(off > 0 ? -1 : 1);
    setPanel(cell.empty && cell.canEdit ? { date: cell.date, mode: "pick" } : null);
    if (!cell.empty) setOpen({ date: cell.date, gym: cell.run ? null : cell.gyms[0]?.id ?? null });
  };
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
        <RecordLine api={api} layout="tablet" />
        <TrainTabs api={api} layout="tablet" />
        <div className="twt-panel" role="tabpanel" aria-labelledby={`tw-tab-${tab}`} data-tab={tab}>
          {tab === "plan" && (
            <>
              {weeks.map((week, index) => <WeekBlock key={week.sunday} api={api} week={week} first={index === 0} openDay={shown?.date ?? null} onOpen={setOpen} panel={panel} setPanel={setPanel} kind={kind} setKind={setKind} />)}
              <PlanDetail api={api} open={open} cell={shown} />
            </>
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
      {!sheet && api.canUndo && <div className="twt-undo" role="status"><UndoBar api={api} /></div>}
      {sheet && <TodaySheet api={api} onClose={closeSheet} />}
      <TodayDock api={api} open={sheet} setOpen={(next) => (next ? setSheet(true) : closeSheet())} boxRef={box} onDay={goDay} />
    </div>
  );
}
