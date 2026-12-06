"use client";
// "뒤로" 버튼. 이 사이트 안에서 왔으면 그 쪽으로, 주소를 바로 열었으면 첫 화면으로 간다.
import type { ReactNode } from "react";
import { IconChevronLeft } from "@/components/icons";

export function BackButton({ className, children = "뒤로" }: { className?: string; children?: ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        let sameSite = false;
        try { sameSite = Boolean(document.referrer) && new URL(document.referrer).origin === window.location.origin; } catch { /* 모르면 첫 화면으로 */ }
        if (sameSite && window.history.length > 1) window.history.back();
        else window.location.assign("/");
      }}
    >
      <IconChevronLeft size={18} />{children}
    </button>
  );
}
