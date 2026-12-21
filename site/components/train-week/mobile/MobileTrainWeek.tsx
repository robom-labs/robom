"use client";
// 훈련 화면 모바일(~767px): 기록 한 줄 · 탭 네 칸 · 내 플랜 / 러닝 / 근력 / 프로그램 · 아래에 늘 붙은 오늘 띠.
// 상세 · 오늘 화면 · 고르기 판은 뒤로 가기로 닫혀요(lib/back-close).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type RefObject } from "react";
import { IconChevronLeft } from "@/components/icons";
import { useBackClose } from "@/lib/back-close";
import type { Selected, Tab, TrainWeekApi } from "@/lib/train-week/types";
import { GymDetail, RecordLine, RunDetail, TrainTabs } from "../parts";
import { PickSheet } from "./PickSheet";
import { PickTiles, PlanV3 } from "./PlanV3";
import { GymDetailV3 } from "./GymV3";
import { GYM_ART, GymListV3, ProgramListV3, RunDetailV3, RunListV3 } from "./TabsV3";
import { TodayDock } from "./TodayDock";
import { TodayScreen } from "./TodayScreen";

type View = "home" | "today" | "detail";
const DEPTH: Record<View, number> = { home: 0, today: 1, detail: 2 };
const BACK: Record<Tab, string> = { plan: "내 플랜", run: "목록", gym: "목록", program: "프로그램" };

export function MobileTrainWeek({ api }: { api: TrainWeekApi }) {
  const [today, setToday] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  // 시안 2판: 내 플랜의 빈 날 ＋ → 여덟 칸(tiles), 근력을 고르면 근력 목록(list). 넣으면 아래 「○○를 넣었어요 되돌리기」.
  const [pickMode, setPickMode] = useState<"tiles" | "list">("tiles");
  const [put, setPut] = useState<string | null>(null);
  useEffect(() => { if (!put) return; const timer = window.setTimeout(() => setPut(null), 6000); return () => window.clearTimeout(timer); }, [put]);
  // replace: 훈련 줄 판의 [바꾸기] = 그날 것을 빼고 새로 고른 것을 넣음.
  const [replace, setReplace] = useState(false);
  const openPick = useCallback((date: string | null, swap = false) => { setPickMode("tiles"); setReplace(swap); setPick(date); }, []);
  // 되돌리기는 바꾼 뒤 6초(useTrainWeek). 탭을 바꾸면 바로 접고, 그 뒤 새로 바꾸면(달력 값이 달라지면) 다시 보여요.
  const [left, setLeft] = useState<TrainWeekApi["strip"] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  // 고른 것이 있으면 상세. 주소(#훈련)로 바로 들어와도 상세부터 열려요.
  const view: View = api.selected ? "detail" : today ? "today" : "home";

  useBackClose(today, () => setToday(false));
  const closeDetail = () => api.select(null);
  useBackClose(view === "detail", closeDetail);
  const { remember, forget } = useScrollSpots(view, root);
  const holdTabs = useHoldTabs(api.recordOpen, root);

  // 부품이 훈련을 고르면(select) 상세를 열고, 탭을 바꾸면 목록부터 보여요.
  const inner = useMemo<TrainWeekApi>(() => ({
    ...api,
    select: (next: Selected) => { if (next && view !== "detail") remember(); api.select(next); },
    setTab: (tab) => { forget(); setToday(false); setLeft(api.strip); api.setTab(tab); },
  }), [api, view, remember, forget]);

  const { tab, selected } = api;
  // 시안 2판 TrainC · StrA: 러닝 탭의 러닝, 근력 탭의 근력은 그 탭의 새 상세(머리 「<」 · 아래 큰 단추)로 열려요.
  const own = (selected?.kind === "run" && tab === "run") || (selected?.kind === "gym" && tab === "gym");
  // 처음 열었을 때 오늘 줄이 아래 띠에 가리면(주 후반) 보일 만큼만 올려요. 기록 판이 펼쳐진 첫 방문은 맨 위 기록부터.
  useEffect(() => {
    if (root.current?.querySelector(".tw-rec[data-open]")) return;
    const row = root.current?.querySelector("[data-twm-day][data-today]")?.getBoundingClientRect();
    const dock = root.current?.querySelector(".twm-dock")?.getBoundingClientRect();
    if (row && dock && row.height && window.scrollY === 0 && row.bottom > dock.top) window.scrollTo({ top: row.bottom - dock.top + 4, behavior: "instant" });
  }, []);
  return (
    <div ref={root} className="twm" data-tw-device="mobile" data-ready={api.ready || undefined} data-view={view} onClickCapture={holdTabs}>
      <div className="twm-home" hidden={view === "today"} inert={!!pick}>
        <TrainTabs api={inner} layout="mobile" />
        <div className="twm-body" hidden={view !== "home"}>
          {tab === "plan" && <PlanV3 api={inner} onPick={openPick} />}
          {tab === "plan" && <div className="t3p-rec"><RecordLine api={inner} layout="mobile" /></div>}
          {/* 시안 2판 TrainC: 러닝 · 근력 · 프로그램은 큰 그림 줄. 내 기록 판은 러닝 목록 아래. */}
          {tab === "run" && <RunListV3 api={inner} />}
          {tab === "run" && <div className="t3p-rec"><RecordLine api={inner} layout="mobile" /></div>}
          {tab === "gym" && <GymListV3 api={inner} />}
          {tab === "program" && <ProgramListV3 api={inner} />}
        </div>
        {view === "detail" && selected && (
          <div className="twm-detail">
            {!(own && !today) && <button type="button" className="twm-back" data-twm-first="" onClick={closeDetail}><IconChevronLeft size={18} />{today ? "오늘" : BACK[tab]}</button>}
            {selected.kind === "run" ? (tab === "run" ? <RunDetailV3 api={inner} item={selected.item} onBack={today ? undefined : closeDetail} /> : <RunDetail api={inner} layout="mobile" item={selected.item} date={selected.date} />) : own && !today ? <GymDetailV3 api={inner} item={selected.item} title={GYM_ART[selected.item.id]?.name ?? selected.item.name} onBack={closeDetail} /> : <GymDetail api={inner} layout="mobile" item={selected.item} date={selected.date} />}
          </div>
        )}
      </div>
      {view === "today" && <div inert={!!pick}><TodayScreen api={inner} onClose={() => setToday(false)} onPick={setPick} /></div>}
      {put && api.canUndo && !pick && (
        <div className="t3p-toast" role="status"><span>{put}{batchim(put) ? "을" : "를"} 넣었어요</span><button type="button" onClick={() => { api.undo(); setPut(null); }}>되돌리기</button></div>
      )}
      {view === "detail" && !pick && !(own && !today) && (
        <div className="twm-foot">
          <TodayDock api={api} undo={api.canUndo && left !== api.strip} onOpen={() => { remember(); setToday(true); api.select(null); }} onPick={setPick} />
        </div>
      )}
      {pick && (tab === "plan" && pickMode === "tiles"
        ? <PickTiles api={api} date={pick} replace={replace} onClose={() => setPick(null)} onGym={() => setPickMode("list")} onPut={setPut} />
        : <PickSheet api={api} date={pick} start={tab === "plan" ? "gym" : "run"} onClose={() => setPick(null)} />)}
    </div>
  );
}

const tabsTop = (box: HTMLElement | null) => box?.querySelector(".tw-tabs")?.getBoundingClientRect().top ?? null;
/** 처음 담아 위의 내 기록 판이 접힐 때, 누른 줄이 손가락 밑에 그대로 있게 접힌 만큼 굴림도 줄여요(사파리는 저절로 안 맞춰 줘요). */
function useHoldTabs(recordOpen: boolean, root: RefObject<HTMLDivElement | null>) {
  const at = useRef<number | null>(null);
  useLayoutEffect(() => {
    const was = at.current;
    const now = tabsTop(root.current);
    at.current = null;
    if (!recordOpen && was !== null && now !== null && now < was - 1) window.scrollBy({ top: now - was, behavior: "instant" });
  }, [recordOpen, root]);
  // 누르기 직전의 자리. 판 안의 단추(닫기)로 접는 것은 그냥 둬요.
  return (event: MouseEvent<HTMLDivElement>) => { at.current = event.target instanceof Element && event.target.closest(".tw-rec") ? null : tabsTop(event.currentTarget); };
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
        window.scrollTo({ top: 0, behavior: "instant" });
        root.current?.querySelector<HTMLElement>("[data-twm-first]")?.focus({ preventScroll: true });
      }
      return;
    }
    spots.current = spots.current.slice(0, spots.current.lastIndexOf(spot));
    const back = () => window.scrollTo({ top: spot.y, behavior: "instant" });
    back();
    if (spot.el?.isConnected) spot.el.focus({ preventScroll: true });
    // 뒤로 가기는 브라우저도 자리를 되돌리려 해요 — 한 번 더 맞춰요.
    const frame = window.requestAnimationFrame(back);
    return () => window.cancelAnimationFrame(frame);
  }, [view, root]);
  return { remember, forget };
}

/** 받침이 있으면 을, 없으면 를 */
const batchim = (word: string) => { const code = word.charCodeAt(word.length - 1) - 0xac00; return code >= 0 && code <= 11171 && code % 28 !== 0; };
