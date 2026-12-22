"use client";
// 아래에서 올라오는 판. 아래 탭 바로 위에 서요(탭은 가리지 않음).
// 닫기 = ✕ · 바깥 누름 · Esc · 뒤로(lib/back-close) · 손잡이를 아래로 내리기.
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { IconClose } from "@/components/icons";
import { useBackClose } from "@/lib/back-close";

const CLOSE_AT = 80;

export function BottomSheet({ title, lead, sub, tools, onClose, anchor, children }: {
  title: string;
  /** 제목 앞 그림(시안 TrainB: 트랙 고리) · 제목 뒤 작은 글(날짜) */
  lead?: ReactNode;
  sub?: string;
  /** 제목 옆 전환 칸 */
  tools?: ReactNode;
  onClose: () => void;
  /** 판이 열려도 위에 보여야 하는 줄(그 줄이 판 바로 위에 오게 화면을 굴려요) */
  anchor?: string;
  children: ReactNode;
}) {
  const panel = useRef<HTMLElement>(null);
  const pull = useRef<{ y: number; by: number } | null>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useBackClose(true, onClose);

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const spot = window.scrollY;
    const box = panel.current;
    box?.focus({ preventScroll: true });
    const row = anchor ? document.querySelector<HTMLElement>(`[data-twm-day="${anchor}"]`) : null;
    if (row && box) {
      const low = row.getBoundingClientRect().bottom - (window.innerHeight - box.offsetHeight - bottomOf(box)) + 8;
      if (low > 0) window.scrollBy({ top: low, behavior: "instant" });
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close.current(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.scrollTo({ top: spot, behavior: "instant" });
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [anchor]);

  const move = (by: number) => { if (panel.current) panel.current.style.transform = by ? `translateY(${by}px)` : ""; };
  const grip = {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if ((event.target as HTMLElement).closest("button, a")) return;
      pull.current = { y: event.clientY, by: 0 };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      if (!pull.current) return;
      pull.current.by = Math.max(0, event.clientY - pull.current.y);
      move(pull.current.by);
    },
    onPointerUp: () => { const by = pull.current?.by ?? 0; pull.current = null; if (by > CLOSE_AT) onClose(); else move(0); },
    onPointerCancel: () => { pull.current = null; move(0); },
  };

  return (
    <>
      <div className="twm-scrim" onClick={onClose} aria-hidden="true" />
      <section ref={panel} className="twm-sheet" role="dialog" aria-label={title} tabIndex={-1}>
        <div className="twm-sheet-top" {...grip}>
          <i className="twm-sheet-grip" aria-hidden="true" />
          <div className="twm-sheet-head">
            {lead}
            <h2>{title}{sub && <small className="twm-sheet-sub">{sub}</small>}</h2>
            {tools}
            <button type="button" className="twm-sheet-x" onClick={onClose} aria-label="닫기"><IconClose size={20} /></button>
          </div>
        </div>
        <div className="twm-sheet-body">{children}</div>
      </section>
    </>
  );
}

const bottomOf = (box: HTMLElement) => parseFloat(getComputedStyle(box).bottom) || 0;
