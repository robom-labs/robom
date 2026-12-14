"use client";
// 모달. 브라우저의 <dialog> 를 써서 초점 가두기·Esc 닫기가 기본으로 된다. 닫기(✕)는 늘 보인다.
// v2 규칙 4: 열려 있는 동안 뒤로 = 이 창 닫기(lib/back-close). 주소로 여닫는 창만 backClose={false}.
import { useEffect, useRef, type ReactNode } from "react";
import { useBackClose } from "@/lib/back-close";
import { IconClose } from "../icons";

export function Modal({ open, onClose, title, children, wide, labelledBy = "modal-title", className, backClose = true, headExtra }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; labelledBy?: string; className?: string; backClose?: boolean; /** 제목 옆(✕ 앞) 작은 것 하나 — 예: ⓘ */ headExtra?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useBackClose(open, onClose, backClose);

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
      // close 일은 닫은 뒤 한 박자 늦게 온다. 그 사이 같은 창이 다시 열렸으면(고르고 곧바로 다시 열기) 그 늦은 일로 새로 연 창을 닫지 않는다.
      onClose={() => { if (!ref.current?.open) onClose(); }}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}
    >
      {open && (
        <>
          <div className="ui-modal-head">
            <h2 id={labelledBy}>{title}</h2>
            {headExtra}
            <button type="button" className="ui-modal-close" onClick={onClose} aria-label="닫기" title="닫기"><IconClose size={20} /></button>
          </div>
          <div className="ui-modal-body">{children}</div>
        </>
      )}
    </dialog>
  );
}
