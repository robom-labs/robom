"use client";
// 훈련 화면 모바일(~767px): 기록 한 줄 · 탭 네 칸 · 내 플랜 / 러닝 / 근력 / 프로그램 · 아래에 늘 붙은 오늘 띠.
// 상세 · 오늘 화면 · 고르기 판은 뒤로 가기로 닫혀요(lib/back-close).
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { IconChevronLeft } from "@/components/icons";
import { useBackClose } from "@/lib/back-close";
import type { Selected, Tab, TrainWeekApi } from "@/lib/train-week/types";
import { GymDetail, GymPanel, ProgramPanel, RecordLine, RunDetail, RunPanel, TrainTabs, UndoBar } from "../parts";
import { PickSheet } from "./PickSheet";
import { TodayDock } from "./TodayDock";
import { TodayScreen } from "./TodayScreen";
import { WeekList } from "./WeekList";

type View = "home" | "today" | "detail";
const DEPTH: Record<View, number> = { home: 0, today: 1, detail: 2 };
const BACK: Record<Tab, string> = { plan: "내 플랜", run: "목록", gym: "목록", program: "프로그램" };

export function MobileTrainWeek({ api }: { api: TrainWeekApi }) {
  const [today, setToday] = useState(false);
  const [detail, setDetail] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const view: View = detail && api.selected ? "detail" : today ? "today" : "home";

  useBackClose(today, () => setToday(false));
  useBackClose(view === "detail", () => setDetail(false));
  const { remember, forget } = useScrollSpots(view, root);

  // 부품이 훈련을 고르면(select) 상세를 열고, 탭을 바꾸면 목록부터 보여요.
  const inner = useMemo<TrainWeekApi>(() => ({
    ...api,
    select: (next: Selected) => { if (next && view !== "detail") remember(); api.select(next); setDetail(!!next); },
    setTab: (tab) => { forget(); setDetail(false); setToday(false); api.setTab(tab); },
  }), [api, view, remember, forget]);

  const { tab, selected } = api;
  return (
    <div ref={root} className="twm" data-tw-device="mobile" data-ready={api.ready || undefined} data-view={view}>
      <div className="twm-home" hidden={view === "today"} inert={!!pick}>
        <RecordLine api={inner} layout="mobile" />
        <TrainTabs api={inner} layout="mobile" />
        <div className="twm-body" hidden={view !== "home"}>
          {tab === "plan" && <WeekList api={inner} picking={pick} onPick={setPick} />}
          {tab === "run" && <RunPanel api={inner} layout="mobile" />}
          {tab === "gym" && <GymPanel api={inner} layout="mobile" />}
          {tab === "program" && <ProgramPanel api={inner} layout="mobile" />}
        </div>
        {view === "detail" && selected && (
          <div className="twm-detail">
            <button type="button" className="twm-back" data-twm-first="" onClick={() => setDetail(false)}><IconChevronLeft size={18} />{today ? "오늘" : BACK[tab]}</button>
            {selected.kind === "run" ? <RunDetail api={inner} layout="mobile" item={selected.item} date={selected.date} /> : <GymDetail api={inner} layout="mobile" item={selected.item} />}
          </div>
        )}
      </div>
      {view === "today" && <div inert={!!pick}><TodayScreen api={inner} onClose={() => setToday(false)} onPick={setPick} /></div>}
      {view !== "today" && !pick && (
        <div className="twm-foot">
          {api.canUndo && <div className="twm-undo"><UndoBar api={api} /></div>}
          <TodayDock api={api} onOpen={() => { remember(); setToday(true); setDetail(false); }} onPick={setPick} />
        </div>
      )}
      {pick && <PickSheet api={api} date={pick} onClose={() => setPick(null)} />}
    </div>
  );
}

/** 상세 · 오늘을 열면 맨 위부터, 닫으면 보던 자리로. 초점은 연 화면의 첫 단추로, 닫으면 눌렀던 줄로. */
function useScrollSpots(view: View, root: RefObject<HTMLDivElement | null>) {
  const spots = useRef<{ view: View; y: number; el: HTMLElement | null }[]>([]);
  const now = useRef<View>(view);
  const forget = useCallback(() => { spots.current = []; }, []);
  const remember = useCallback(() => { spots.current.push({ view: now.current, y: window.scrollY, el: document.activeElement instanceof HTMLElement ? document.activeElement : null }); }, []);
  useLayoutEffect(() => {
    const from = now.current;
    now.current = view;
    if (from === view) return;
    const spot = spots.current.findLast((each) => each.view === view);
    if (DEPTH[view] > DEPTH[from] || !spot) {
      if (view !== "home") {
        window.scrollTo(0, 0);
        root.current?.querySelector<HTMLElement>("[data-twm-first]")?.focus({ preventScroll: true });
      }
      return;
    }
    spots.current = spots.current.slice(0, spots.current.lastIndexOf(spot));
    const back = () => window.scrollTo(0, spot.y);
    back();
    if (spot.el?.isConnected) spot.el.focus({ preventScroll: true });
    // 뒤로 가기는 브라우저도 자리를 되돌리려 해요 — 한 번 더 맞춰요.
    const frame = window.requestAnimationFrame(back);
    return () => window.cancelAnimationFrame(frame);
  }, [view, root]);
  return { remember, forget };
}
