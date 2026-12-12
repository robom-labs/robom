// 칩: 상태·분류를 짧게 보여 준다. 거리 칩은 색 규칙(5K 초록·10K 파랑·하프 보라·풀 산호·트레일 갈색)을 늘 따른다.
import type { ReactNode } from "react";
import type { DistanceGroup } from "@/data/races";
import { PREMIUM_VISIBLE } from "@/lib/site";

export type ChipTone = "neutral" | "coral" | "green" | "blue" | "gold" | "navy" | "line";

export function Chip({ children, tone = "neutral", className }: { children: ReactNode; tone?: ChipTone; className?: string }) {
  return <span className={["ui-chip", tone !== "neutral" && `ui-chip--${tone}`, className].filter(Boolean).join(" ")}>{children}</span>;
}

/** 켜고 끄는 거름 칩(버튼). 눌린 상태는 aria-pressed 로 알린다. */
export function FilterChip({ children, pressed, onClick }: { children: ReactNode; pressed: boolean; onClick: () => void }) {
  return <button type="button" className="ui-chip" aria-pressed={pressed} onClick={onClick}>{children}</button>;
}

export function DistanceChip({ label, group }: { label: string; group: DistanceGroup }) {
  return <span className="ui-dist" data-g={group}>{label}</span>;
}

/** 상태를 색과 말로 함께 알린다(접수 중·접수 전·마감). */
export function StateLabel({ state, children }: { state: "open" | "soon" | "closed" | "unknown"; children: ReactNode }) {
  return <span className="ui-state" data-s={state}>{children}</span>;
}

/** ㉒ §65-3: open 단계에는 아무것도 그리지 않는다(PREMIUM_VISIBLE 이 참일 때만 칩). */
export function PremiumChip() {
  if (!PREMIUM_VISIBLE) return null;
  return <span className="ui-pchip">프리미엄</span>;
}

/** 무료 회원에게 가려 보이는 값: 흐린 값 + "프리미엄" 칩(12px). 화면 읽기에는 "프리미엄 전용 값"으로 읽힌다(겹치는 화면 읽기 전용 글 없이).
 *  chip={false}: 같은 줄에 이미 칩이 있을 때 흐린 값만. */
export function LockedValue({ children, label = "프리미엄 전용 값", chip = true }: { children: ReactNode; label?: string; chip?: boolean }) {
  // ㉒ §65-3: open 단계에는 가리지 않고 값을 그냥 보인다(흐림 · 칩 · 화면 읽기 글 없이).
  if (!PREMIUM_VISIBLE) return <>{children}</>;
  return (
    <span className="ui-locked" role="img" aria-label={label}>
      <span className="ui-locked-value" aria-hidden="true">{children}</span>
      {chip && <PremiumChip />}
    </span>
  );
}
