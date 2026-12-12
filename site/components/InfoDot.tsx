"use client";
// 출처·풀이를 ⓘ 단추 하나로 접어 두는 부품(v2 규칙 1·8: 그림·지도 아래 풀이 글 0, 출처는 눌렀을 때만).
// 글은 늘 문서 안에 있다(hidden) — 자바스크립트 없이도 읽히고, 법적 출처 표기가 사라지지 않는다.
// 누르면 펼치고, 바깥을 누르거나 Esc 면 닫는다. place="map" 은 지도 오른쪽 아래 모서리에 겹쳐 놓는다.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { IconInfo } from "@/components/icons";
import "./info-dot.css";

export function InfoDot({ label = "출처", children, place = "inline", className, contentClassName }: {
  /** 단추의 읽는 이름(화면에는 ⓘ 그림만). */
  label?: string;
  children: ReactNode;
  place?: "inline" | "map";
  className?: string;
  /** 펼친 글 상자에 붙일 class(시험이 찾는 이름 등). */
  contentClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey, true); };
  }, [open]);
  return (
    <span ref={box} className={`idot idot--${place}${className ? ` ${className}` : ""}`} data-open={open || undefined}>
      <button type="button" className="idot-btn" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen((now) => !now)}>
        <IconInfo size={18} />
      </button>
      <span id={id} role="note" className={`idot-body${contentClassName ? ` ${contentClassName}` : ""}`} hidden={!open}>{children}</span>
    </span>
  );
}
