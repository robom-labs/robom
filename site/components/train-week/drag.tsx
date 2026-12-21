"use client";
// 끌어서 담고 · 옮기고 · 빼기(PC · 태블릿 · 모바일 공통).
//   끄는 곳: {...useGrab(payload)} 를 줄 · 칸에 붙여요. 마우스는 6px 움직이면, 손가락은 0.35초 눌러야 끌려요(그 전엔 화면이 굴러가요).
//   놓는 곳: data-tw-drop="phone"(오늘) 또는 data-tw-drop="2026-12-21"(그날). 달력 · 폰에서 꺼낸 것을 밖에 놓으면 빠져요.
//   끌기 안에 있는 작은 단추(× · ＋)는 data-nodrag 를 붙여요. 키보드 · 짧게 누르기는 ＋ 와 달력 단추로 같은 일을 해요.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Payload, TrainWeekApi } from "@/lib/train-week/types";

const MOUSE_GO = 6;
const TOUCH_WAIT = 350;
const TOUCH_SLIP = 10;
const EDGE = 72;

type Start = { payload: Payload; x: number; y: number; touch: boolean; live: boolean; timer: number | null };
type DragState = { active: Payload | null; /** 지금 위에 있는 놓는 곳("phone" · 날짜) */ over: string | null };
type Ctx = DragState & { down: (event: ReactPointerEvent<HTMLElement>, payload: Payload) => void };
const DragContext = createContext<Ctx>({ active: null, over: null, down: () => {} });

const dropAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-tw-drop]")?.dataset.twDrop ?? null;
/** "이지런" → "이지런과", "템포런" → "템포런와" */
export function withJosa(name: string): string {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0);
  const closed = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 > 0 : "013678lmnrLMNR".includes(last);
  return `${name}${closed ? "과" : "와"}`;
}
const toneOf = (payload: Payload) => (payload.kind === "gym" ? "strength" : payload.item.tone);

/** 놓으면 자리를 바꿀 러닝("이지런과 바꿈"). 손에 든 이름표에 적어서 이름표가 놓는 곳의 글을 가려도 보여요. */
function swapOf(api: Pick<TrainWeekApi, "today" | "todayView" | "weeks" | "strip">, active: Payload | null, over: string | null): string {
  if (active?.kind !== "run" || !over) return "";
  const date = over === "phone" ? api.today : over;
  if (active.from === "program-today" ? date === api.today : active.from?.date === date) return "";
  const run = date === api.today ? api.todayView.run : [...api.weeks.flatMap((week) => week.cells), ...api.strip].find((cell) => cell.date === date)?.run?.item;
  return run && run.key !== active.item.key ? `${withJosa(run.name)} 바꿈` : "";
}

export function TwDragProvider({ api, children }: { api: Pick<TrainWeekApi, "put" | "takeOut" | "today" | "todayView" | "weeks" | "strip">; children: ReactNode }) {
  const [state, setState] = useState<DragState>({ active: null, over: null });
  const start = useRef<Start | null>(null);
  const ghost = useRef<HTMLDivElement | null>(null);
  const at = useRef({ x: 0, y: 0 });
  const latest = useRef(api);
  useEffect(() => { latest.current = api; });

  useEffect(() => {
    let frame = 0;
    const place = () => { if (ghost.current) ghost.current.style.transform = `translate(${at.current.x + 12}px, ${at.current.y + 10}px)`; };
    const roll = () => {
      frame = 0;
      if (!start.current?.live) return;
      const { y } = at.current;
      const by = y < EDGE ? -(EDGE - y) / 5 : y > window.innerHeight - EDGE ? (y - (window.innerHeight - EDGE)) / 5 : 0;
      if (by) window.scrollBy(0, by);
      frame = window.requestAnimationFrame(roll);
    };
    const go = () => {
      const s = start.current;
      if (!s || s.live) return;
      s.live = true;
      document.documentElement.dataset.twDragging = "";
      window.getSelection()?.removeAllRanges();
      setState({ active: s.payload, over: dropAt(at.current.x, at.current.y) });
      window.requestAnimationFrame(place);
      frame = window.requestAnimationFrame(roll);
    };
    const clear = () => {
      const s = start.current;
      if (s?.timer) window.clearTimeout(s.timer);
      start.current = null;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      delete document.documentElement.dataset.twDragging;
      setState({ active: null, over: null });
    };
    const move = (event: PointerEvent) => {
      const s = start.current;
      if (!s) return;
      at.current = { x: event.clientX, y: event.clientY };
      if (!s.live) {
        const far = Math.hypot(event.clientX - s.x, event.clientY - s.y);
        if (s.touch) { if (far > TOUCH_SLIP) clear(); return; }
        if (far < MOUSE_GO) return;
        go();
      }
      place();
      const over = dropAt(event.clientX, event.clientY);
      setState((prev) => (prev.over === over ? prev : { ...prev, over }));
    };
    const up = (event: PointerEvent) => {
      const s = start.current;
      if (!s) return;
      const { live, payload } = s;
      clear();
      if (!live) return;
      // 끌고 난 뒤의 누르기 한 번은 없던 일로(줄이 열리지 않게).
      const eat = (click: MouseEvent) => { click.preventDefault(); click.stopPropagation(); };
      window.addEventListener("click", eat, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener("click", eat, { capture: true }), 0);
      const over = dropAt(event.clientX, event.clientY);
      const { put, takeOut, today } = latest.current;
      if (over) put(payload, over === "phone" ? today : over);
      else if (payload.from) takeOut(payload);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && start.current) clear(); };
    const hold = (event: TouchEvent) => { if (start.current?.live) event.preventDefault(); };
    const onHold = () => go();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", clear);
    window.addEventListener("keydown", onKey);
    window.addEventListener("tw-hold", onHold);
    document.addEventListener("touchmove", hold, { passive: false });
    return () => {
      clear();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", clear);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("tw-hold", onHold);
      document.removeEventListener("touchmove", hold);
    };
  }, []);

  const down = useCallback((event: ReactPointerEvent<HTMLElement>, payload: Payload) => {
    if (event.button || !event.isPrimary) return;
    if ((event.target as HTMLElement).closest("[data-nodrag]")) return;
    const touch = event.pointerType !== "mouse";
    at.current = { x: event.clientX, y: event.clientY };
    start.current = { payload, x: event.clientX, y: event.clientY, touch, live: false, timer: touch ? window.setTimeout(() => window.dispatchEvent(new Event("tw-hold")), TOUCH_WAIT) : null };
  }, []);

  const value = useMemo(() => ({ ...state, down }), [state, down]);
  const { active, over } = state;
  const swap = swapOf(api, active, over);
  return (
    <DragContext.Provider value={value}>
      {children}
      {active && createPortal(
        <div ref={ghost} className="tw-ghost" aria-hidden="true" data-out={!over && !!active.from ? "" : undefined}>
          <i style={{ background: `var(--t-${toneOf(active)})` }} /><b>{active.item.name}</b><span>{!over && active.from ? "빼기" : swap || `${active.item.min}분`}</span>
        </div>, document.body)}
    </DragContext.Provider>
  );
}

/** 지금 끄는 것 · 위에 있는 놓는 곳. 놓을 수 있는 칸을 밝힐 때 써요. */
export const useDragState = (): DragState => {
  const { active, over } = useContext(DragContext);
  return { active, over };
};

/** 끄는 곳에 붙이는 값. payload 가 null 이면 안 끌려요. */
export function useGrab(payload: Payload | null) {
  const { down } = useContext(DragContext);
  return payload ? { "data-tw-grab": "", onPointerDown: (event: ReactPointerEvent<HTMLElement>) => down(event, payload) } : {};
}
