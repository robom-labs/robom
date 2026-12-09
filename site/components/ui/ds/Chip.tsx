// 칩: 짧은 상태·분류(보기만) 또는 켜고 끄는 거름(누르기, 높이 44).
// 상태 칩은 색만으로 말하지 않게 icon 이나 글자를 같이 쓴다.
import type { ReactNode } from "react";

export type DsChipTone = "neutral" | "accent" | "ok" | "warn" | "bad" | "info";

export function Chip({ children, tone = "neutral", icon, className }: { children: ReactNode; tone?: DsChipTone; icon?: ReactNode; className?: string }) {
  return (
    <span className={["ds-chip", `ds-chip--${tone}`, className].filter(Boolean).join(" ")}>
      {icon && <span className="ds-chip-ic" aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}

/** 켜고 끄는 거름 칩. 눌린 상태는 aria-pressed. 누르는 칸 44. */
export function ToggleChip({ children, pressed, onChange, icon, className }: { children: ReactNode; pressed: boolean; onChange: (next: boolean) => void; icon?: ReactNode; className?: string }) {
  return (
    <button type="button" className={["ds-tchip", className].filter(Boolean).join(" ")} aria-pressed={pressed} onClick={() => onChange(!pressed)}>
      {icon && <span className="ds-chip-ic" aria-hidden="true">{icon}</span>}
      {children}
    </button>
  );
}
