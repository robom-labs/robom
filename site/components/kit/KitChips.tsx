"use client";
// 자리 · 도구 칩 2개(§64-1 나 · 64-7): 한 번 누르면 반대쪽(오늘만) · 작은 "오늘" 표시. 글은 낱말 넷(서서만 · 바닥 OK · 맨몸 · 밴드)뿐.
// 값은 기기 안 한 칸(lib/blocks/kit-store) — 서버로 안 가요.
import type { KitSetup } from "@/lib/kit";
import { gearWord, placeWord } from "./words";
import "./kit.css";

type Props = {
  setup: KitSetup & { today: boolean };
  onToggle: (which: "floor" | "band") => void;
  /** 어두운 바탕(따라 하기 화면) */
  dark?: boolean;
};

export function KitChips({ setup, onToggle, dark }: Props) {
  return (
    <div className="kit-chips" data-dark={dark || undefined} role="group" aria-label={`${placeWord(setup)} · ${gearWord(setup)}`}>
      <button type="button" className="kit-chip" data-kit-chip="floor" data-on={setup.floor || undefined} onClick={() => onToggle("floor")}>
        <PlaceIcon floor={setup.floor} />
        <span>{placeWord(setup)}</span>
        <SwapIcon />
      </button>
      <button type="button" className="kit-chip" data-kit-chip="band" data-on={setup.band || undefined} onClick={() => onToggle("band")}>
        <GearIcon band={setup.band} />
        <span>{gearWord(setup)}</span>
        <SwapIcon />
      </button>
      {setup.today && <span className="kit-today">오늘</span>}
    </div>
  );
}

function PlaceIcon({ floor }: { floor: boolean }) {
  return floor ? (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M6 15c2-3 4-3 6-2l6 2" /><circle cx="6" cy="11" r="2" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2" /><path d="M12 7v7M8 10h8M12 14l-3 6M12 14l3 6" /></svg>
  );
}
function GearIcon({ band }: { band: boolean }) {
  return band ? (
    <svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="8" ry="5" /><ellipse cx="12" cy="12" rx="5" ry="2.5" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7a6 6 0 01-6 6 5 5 0 01-4.5-3L5 12.5a1.5 1.5 0 012.6-1.5L8 12" /></svg>
  );
}
export function SwapIcon() {
  return <svg className="kit-swap-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h13l-3-3M19 15H6l3 3" /></svg>;
}
