"use client";
// 줄 안 부품: 손잡이(≡) · ⋯ 메뉴(위로 · 아래로 · 맨 위 · 맨 끝 · 다른 날로 · 복사 · 빼기) · ×(PC 빼기).
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useBackClose } from "@/lib/back-close";
import { MENU_LABEL, type MenuAction, type MenuEntry } from "@/lib/drag";
import { useDragBoard } from "./DragBoard";
import type { DragRowApi } from "./DragList";

const svg = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, "aria-hidden": true, focusable: false };

/** 잡는 곳(≡). PC 는 잡고 끌기, 키보드는 초점 → 스페이스. */
export function DragHandle({ row, className }: { row: DragRowApi; className?: string }) {
  const { registerHandle, handleKey, handleBlur, helpId } = useDragBoard();
  const { inst, id } = row;
  const ref = useCallback((el: HTMLButtonElement | null) => {
    registerHandle(inst, id, el);
    return () => registerHandle(inst, id, null);
  }, [registerHandle, inst, id]);
  return (
    <button
      ref={ref}
      type="button"
      className={className ? `drag-handle ${className}` : "drag-handle"}
      data-drag-handle=""
      aria-label={`${row.label} 옮기기`}
      aria-describedby={helpId}
      aria-pressed={row.lifted}
      onKeyDown={(e) => handleKey(e, inst, id, row.axis)}
      onBlur={() => handleBlur(id)}
    >
      <svg {...svg}><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth={3.2} /></svg>
    </button>
  );
}

/** PC 빼기(×). 터치 기기에서는 숨기고 옆으로 밀기 · ⋯ 빼기를 써요. 되돌리기 있음. */
export function DragRemove({ row, className }: { row: DragRowApi; className?: string }) {
  return (
    <button type="button" className={className ? `drag-remove ${className}` : "drag-remove"} aria-label={`${row.label} ${MENU_LABEL.remove}`} onClick={row.remove}>
      <svg {...svg}><path d="M6 6l12 12M18 6 6 18" /></svg>
    </button>
  );
}

type Spot = { top?: number; bottom?: number; right: number };

/** ⋯ 메뉴: 끌기가 어려운 사람을 위한 같은 일. toListLabel 로 "다른 날로" 말을 바꿔요(목록이 하나면 안 보임). */
export function DragMenu({ row, className, toListLabel = MENU_LABEL.toList }: { row: DragRowApi; className?: string; toListLabel?: string }) {
  const { entries, menu } = useDragBoard();
  const [open, setOpen] = useState<{ spot: Spot; main: MenuEntry[]; toList: MenuEntry[]; sub: boolean } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const close = useCallback((refocus: boolean) => {
    setOpen(null);
    if (refocus) btn.current?.focus();
  }, []);
  useBackClose(!!open, () => close(false));

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !btn.current?.contains(t)) close(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, close]);

  const toggle = () => {
    if (open) { close(true); return; }
    const r = btn.current!.getBoundingClientRect();
    const spot: Spot = window.innerHeight - r.bottom > 340 ? { top: r.bottom + 4, right: window.innerWidth - r.right } : { bottom: window.innerHeight - r.top + 4, right: window.innerWidth - r.right };
    const { main, toList } = entries({ list: row.list, index: row.index });
    setOpen({ spot, main, toList, sub: false });
  };

  const run = (action: MenuAction) => {
    setOpen(null);
    menu({ list: row.list, index: row.index }, action);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key === "Tab") { close(false); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const items = Array.from(box.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? []);
    if (!items.length) return;
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next].focus();
  };

  const item = (entry: MenuEntry) => (
    <button key={entry.action.type === "toList" ? `to-${entry.action.list}` : entry.action.type} type="button" role="menuitem" className="drag-menu-item" data-kind={entry.action.type} disabled={entry.disabled} onClick={() => run(entry.action)}>
      {entry.label}
    </button>
  );

  const canMove = open ? open.toList.some((entry) => !entry.disabled) : false;
  const style = open ? ({ "--menu-top": open.spot.top != null ? `${open.spot.top}px` : "auto", "--menu-bottom": open.spot.bottom != null ? `${open.spot.bottom}px` : "auto", "--menu-right": `${open.spot.right}px` } as CSSProperties) : undefined;

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={className ? `drag-more ${className}` : "drag-more"}
        aria-label={`${row.label} 메뉴`}
        aria-haspopup="menu"
        aria-expanded={!!open}
        onClick={toggle}
      >
        <svg {...svg}><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3.2} /></svg>
      </button>
      {open && typeof document !== "undefined" ? createPortal(
        <div ref={box} className="drag-menu" role="menu" aria-label={`${row.label} 메뉴`} style={style} onKeyDown={onKey}>
          {open.sub ? (
            <>
              <button type="button" role="menuitem" className="drag-menu-item" data-kind="back" onClick={() => setOpen({ ...open, sub: false })}>
                <svg {...svg} width={16} height={16}><path d="m15 18-6-6 6-6" /></svg>
                {toListLabel}
              </button>
              {open.toList.map(item)}
            </>
          ) : (
            <>
              {open.main.slice(0, 4).map(item)}
              {open.toList.length ? (
                <button type="button" role="menuitem" className="drag-menu-item" data-kind="toList" aria-haspopup="menu" disabled={!canMove} onClick={() => setOpen({ ...open, sub: true })}>
                  {toListLabel}
                  <svg {...svg} width={16} height={16}><path d="m9 18 6-6-6-6" /></svg>
                </button>
              ) : null}
              {open.main.slice(4).map(item)}
            </>
          )}
        </div>,
        document.body,
      ) : null}
    </>
  );
}
