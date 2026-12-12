"use client";
// 끌어 놓기 목록 하나(블록 줄 · 날짜 칸 · 폰 미리보기 · 루틴 동작 줄 · 톡 창 순서). <DragBoard> 안에 여러 개 둘 수 있어요.
// 줄(li)은 이 부품이 그리고, 줄 안은 renderItem 이 그려요. 손잡이 · ⋯ · × 는 DragHandle · DragMenu · DragRemove.
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { shiftOf, slotSpan, type DragItem, type ListRule, type Pos } from "@/lib/drag";
import { useDragBoard } from "./DragBoard";

export type DragRowApi = {
  id: string;
  list: string;
  index: number;
  total: number;
  /** 포인터로 끄는 중인 그 아이템. */
  dragging: boolean;
  /** 키보드로 든 아이템. */
  lifted: boolean;
  /** DragHandle · DragMenu · DragRemove 가 씀. */
  inst: string;
  axis: "x" | "y";
  label: string;
  remove: () => void;
};

export type DragListProps<T extends DragItem> = {
  /** 자료 목록 id(DragBoard lists 의 키). */
  id: string;
  renderItem: (item: T, row: DragRowApi) => ReactNode;
  /** 화면 읽기용 목록 이름(예: "12월 15일 월"). */
  label?: string;
  accepts?: (item: T, from: string) => boolean;
  max?: number;
  /** 가로 목록(톡 창 순서)은 "x". */
  axis?: "x" | "y";
  /** 폰 옆으로 밀어 빼기(세로 목록만, 기본 켬). */
  swipeRemove?: boolean;
  /** 줄 이름(손잡이 aria-label). 기본은 DragBoard itemLabel. */
  itemLabel?: (item: T) => string;
  className?: string;
  rowClassName?: string;
  /** 빈 목록일 때 안에 보일 것(놓을 자리 겸). */
  empty?: ReactNode;
};

export function DragList<T extends DragItem>(props: DragListProps<T>) {
  const { id, renderItem, label, axis = "y", swipeRemove = true, className, rowClassName, empty } = props;
  const board = useDragBoard();
  const { registerList } = board;
  const inst = useId();
  const elRef = useRef<HTMLUListElement>(null);
  const ruleRef = useRef<ListRule<DragItem> | undefined>(undefined);

  useLayoutEffect(() => {
    const { accepts, max } = props;
    ruleRef.current = accepts || max != null ? { accepts: accepts as ListRule<DragItem>["accepts"], max } : undefined;
  });

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    return registerList(inst, { list: id, el, axis, swipe: swipeRemove && axis === "y", rule: () => ruleRef.current });
  }, [registerList, inst, id, axis, swipeRemove]);

  const items = (board.view[id] ?? []) as readonly T[];
  const s = board.session;
  const key = board.key;

  // 끄는 동안: 이 목록이 받을 수 있나(테두리) · 지금 놓일 곳인가 · 비켜 주기 · 코랄 선 자리
  const geo = s?.geo[inst];
  const over = s?.target?.kind === "list" && s.target.zone === inst ? s.target : null;
  const okOver = over && !over.refusal ? over.pos : null;
  const step = geo && s ? (geo.axis === "y" ? s.h : s.w) + geo.gap : 0;
  const ownList = s && "pos" in s.from ? s.from.pos.list : null;
  const endRoom = !!okOver && (ownList !== id || s!.copy);
  const slot = okOver && geo && s ? slotSpan(geo.spans, id, s.from, okOver, s.copy, geo.axis === "y" ? s.h : s.w, geo.gap, geo.pad) : null;

  const drop = !s ? undefined : over ? (over.refusal ? "no" : "over") : s.ok.has(id) ? "ok" : undefined;
  const listStyle = endRoom ? ({ "--drag-size": `${step - (geo?.gap ?? 0)}px` } as CSSProperties) : undefined;

  const nameOf = (item: T) => props.itemLabel?.(item) ?? item.id;

  return (
    <ul
      ref={elRef}
      className={className ? `drag-list ${className}` : "drag-list"}
      data-axis={axis}
      data-drop={drop}
      data-drop-end={endRoom ? "" : undefined}
      aria-label={label}
      style={listStyle}
    >
      {items.map((item, index) => {
        const dragging = !!s && s.id === item.id && "pos" in s.from;
        const lifted = key.mode === "lifted" && key.id === item.id;
        const shift = over && s ? shiftOf(id, index, s.from, okOver ?? ("pos" in s.from && s.from.pos.list === id ? s.from.pos : null), s.copy) : 0;
        const style: CSSProperties | undefined = shift ? { transform: axis === "y" ? `translate3d(0, ${shift * step}px, 0)` : `translate3d(${shift * step}px, 0, 0)` } : undefined;
        const row: DragRowApi = {
          id: item.id, list: id, index, total: items.length, dragging, lifted, inst, axis, label: nameOf(item),
          remove: () => board.remove({ list: id, index }),
        };
        return (
          <li
            key={item.id}
            className={rowClassName ? `drag-row ${rowClassName}` : "drag-row"}
            data-drag-row=""
            data-state={dragging ? (s!.copy ? "source" : "origin") : lifted ? "lifted" : undefined}
            style={style}
            onPointerDown={(e) => {
              const t = e.target as HTMLElement;
              const handle = t.closest("[data-drag-handle]");
              const control = t.closest("button, a, input, select, textarea, label, [contenteditable], [data-drag-ignore]");
              if (control && control !== handle) return; // 줄 안 버튼(− · + · ⋯ · ×)은 그대로 누름
              const pos: Pos = { list: id, index };
              board.press(e, { kind: "row", inst, pos, id: item.id }, e.currentTarget, { onHandle: !!handle, canSwipe: swipeRemove && axis === "y" });
            }}
          >
            {renderItem(item, row)}
          </li>
        );
      })}
      {items.length === 0 && empty ? <li className="drag-empty">{empty}</li> : null}
      {slot && geo ? (
        <li
          className="drag-slot"
          aria-hidden="true"
          style={axis === "y" ? { top: slot.start - geo.inset, height: slot.size } : { left: slot.start - geo.inset, width: slot.size }}
        />
      ) : null}
    </ul>
  );
}
