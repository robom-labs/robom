"use client";
// 시트: 폰은 아래에서 올라오는 창, 태블릿·PC 는 가운데 창 — 한 부품. 브라우저 <dialog> 라 초점 가두기·Esc 닫기가 기본.
// 닫기(✕)는 늘 보인다. 할 일 버튼은 footer 에(폰에서 엄지가 닿는 아래쪽에 붙는다).
import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconClose } from "../../icons";
import { IconButton } from "./IconButton";

export function Sheet({ open, onClose, title, description, children, footer, size = "md", className }: {
  open: boolean;
  onClose: () => void;
  /** 창 제목(꼭 필요) */
  title: string;
  /** 제목 아래 한 줄 설명 */
  description?: string;
  children: ReactNode;
  /** 아래에 붙는 버튼 자리 */
  footer?: ReactNode;
  /** PC 가운데 창 폭: md 520 · lg 720 */
  size?: "md" | "lg";
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={["ds-sheet", `ds-sheet--${size}`, className].filter(Boolean).join(" ")}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}
    >
      {open && (
        {/* 열리면 창 몸통에 먼저 초점(닫기 버튼에 초점 고리가 먼저 뜨지 않게). Tab 으로 닫기·버튼에 간다. */}
        <div className="ds-sheet-in" tabIndex={-1} autoFocus>
          <span className="ds-sheet-grip" aria-hidden="true" />
          <header className="ds-sheet-head">
            <div>
              <h2 id={titleId}>{title}</h2>
              {description && <p id={descId}>{description}</p>}
            </div>
            <IconButton label="닫기" onClick={onClose}><IconClose size={22} /></IconButton>
          </header>
          <div className="ds-sheet-body">{children}</div>
          {footer && <footer className="ds-sheet-foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
