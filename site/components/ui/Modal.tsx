"use client";
// 모달. 브라우저의 <dialog> 를 써서 초점 가두기·Esc 닫기가 기본으로 된다. 닫기(✕)는 늘 보인다.
import { useEffect, useRef, type ReactNode } from "react";
import { IconClose } from "../icons";

export function Modal({ open, onClose, title, children, wide, labelledBy = "modal-title", className }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; labelledBy?: string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`ui-modal${wide ? " ui-modal--wide" : ""}${className ? ` ${className}` : ""}`}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}
    >
      {open && (
        <>
          <div className="ui-modal-head">
            <h2 id={labelledBy}>{title}</h2>
            <button type="button" className="ui-modal-close" onClick={onClose} aria-label="닫기" title="닫기"><IconClose size={20} /></button>
          </div>
          <div className="ui-modal-body">{children}</div>
        </>
      )}
    </dialog>
  );
}
