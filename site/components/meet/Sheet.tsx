"use client";
// 좁은 화면에서 고른 것의 자세한 내용을 띄우는 시트. 태블릿은 오른쪽에서 밀려 나오고(폭 60%), 휴대폰은 아래에서 올라온다.
// 브라우저 <dialog> 를 써서 초점 가두기·Esc 닫기가 기본으로 된다.
import { useEffect, useRef, type ReactNode } from "react";
import { IcClose } from "./parts";

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className="mt-sheet" aria-label={title} onClose={onClose} onClick={(event) => { if (event.target === ref.current) onClose(); }}>
      {open && (
        <>
          <div className="mt-sheet-head">
            <h2>{title}</h2>
            <button type="button" className="ui-modal-close" onClick={onClose} aria-label="닫기" title="닫기"><IcClose size={20} /></button>
          </div>
          <div className="mt-sheet-body">{children}</div>
          {footer && <div className="mt-sheet-foot">{footer}</div>}
        </>
      )}
    </dialog>
  );
}
