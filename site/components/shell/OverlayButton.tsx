"use client";
// 찾기·동네 고르기·휴대폰에서 이어 하기 같은 겹침 화면을 여는 버튼.
import { useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from "react";
import { PLAY_URL } from "@/lib/site";
import { toast } from "../ui/Toast";
import { openOverlay, type OverlayName } from "./overlay-bus";

export function OverlayButton({ overlay, children, ...rest }: { overlay: OverlayName } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type">) {
  return <button type="button" data-overlay={overlay} onClick={() => openOverlay(overlay)} {...rest}>{children}</button>;
}

/** "앱 받기" 링크. 휴대폰에서는 Google Play 로 바로 가고, 넓은 화면에서는 QR(휴대폰에서 이어 하기)을 띄운다. */
export function AppLink({ children, className, ...rest }: { children: ReactNode; className?: string; "aria-label"?: string }) {
  return (
    <a
      className={className}
      data-overlay="phone"
      href={PLAY_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || !window.matchMedia("(min-width: 768px)").matches) return;
        event.preventDefault();
        openOverlay("phone");
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

/** 웹에서 아직 못 하는 일을 솔직하게 알리는 버튼(막다른 길 대신 짧은 안내). */
export function NoticeButton({ message, children, ...rest }: { message: string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type">) {
  return <button type="button" onClick={() => toast(message)} {...rest}>{children}</button>;
}

const noop = () => () => {};

/** 찾기 단축키 표시. 맥은 ⌘K, 그 밖은 Ctrl K. */
export function ShortcutHint() {
  const mac = useSyncExternalStore(noop, () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), () => true);
  return <kbd>{mac ? "⌘K" : "Ctrl K"}</kbd>;
}
