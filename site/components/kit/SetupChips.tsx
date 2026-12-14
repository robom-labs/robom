"use client";
// 자리 · 도구 칩 2개(§64-1 나 · Kit ⑧): 한 번 누르면 바로 반대쪽(오늘만) · 아래 목록이 그 자리에서 다시 짜여요.
// 칩 낱말은 어디서나 서서만 · 바닥 OK · 맨몸 · 밴드. 오늘만이면 작은 "오늘" · 4초 [계속 이렇게] · 3일 이어지면 [되돌리기].
import { useRef, useState } from "react";
import type { KitSetup } from "@/lib/kit";
import { KitIcon } from "./KitIcon";
import { placeWord, toolWord } from "./model";
import { keepKit, toggleKit, undoKit, type KitSetupView } from "./store";

type Line = { kind: "keep" } | { kind: "undo"; previous: KitSetup } | null;
const LINE_MS = 4000;

export function SetupChips({ view, date }: { view: KitSetupView; date: string | null }) {
  const [line, setLine] = useState<Line>(null);
  const timer = useRef<number | null>(null);
  const show = (next: Line) => {
    setLine(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = next ? window.setTimeout(() => setLine(null), LINE_MS) : null;
  };
  const flip = (which: "floor" | "band") => {
    if (!date) return;
    const { state, promoted } = toggleKit(which, date);
    show(promoted ? { kind: "undo", previous: promoted } : state.today ? { kind: "keep" } : null);
  };
  const { setup, today, state } = view;
  return (
    <div className="kt-setup" data-new={!state.answered || undefined}>
      <div className="kt-setup-chips" role="group" aria-label="자리 · 도구">
        <button type="button" className="ui-chip kt-chip" data-k="place" aria-label={`자리 ${placeWord(setup)}`} onClick={() => flip("floor")} disabled={!date}>
          <KitIcon kind={setup.floor ? "floor" : "stand"} />{placeWord(setup)}<span className="kt-swap" aria-hidden="true">⇄</span>
        </button>
        <button type="button" className="ui-chip kt-chip" data-k="tool" aria-label={`도구 ${toolWord(setup)}`} onClick={() => flip("band")} disabled={!date}>
          <KitIcon kind={setup.band ? "band" : "none"} />{toolWord(setup)}<span className="kt-swap" aria-hidden="true">⇄</span>
        </button>
        {today && <span className="kt-today">오늘</span>}
      </div>
      {line && date && (
        <div className="kt-line" role="status">
          {line.kind === "keep"
            ? <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={() => { keepKit(date); show(null); }}>계속 이렇게</button>
            : <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={() => { undoKit(line.previous, date); show(null); }}>되돌리기</button>}
        </div>
      )}
    </div>
  );
}
