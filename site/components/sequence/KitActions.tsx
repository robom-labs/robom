"use client";
// 따라 하기 근력 · 준비 · 마무리 블록의 [다른 동작으로] · [쉬운 걸로](§64-3 라 · 판 Kit ⑦).
// 후보는 lib/kit(같은 부위 · 오늘 조합 안 · 수준 안 · 이 블록에 없는 것 3개까지) — 없으면 버튼을 숨겨요(죽은 버튼 0).
// 바꾸면 지금 동작의 남은 세트만 바뀌어요(lib/sequence/swap). 타이머는 멈추지 않아요.
import { useEffect, useMemo, useRef, useState } from "react";
import { SwapIcon } from "@/components/kit/KitChips";
import { baseDoseText, gearWord, PART_WORD, placeWord } from "@/components/kit/words";
import { useBackClose } from "@/lib/back-close";
import { changeOf, moveChoices } from "@/lib/blocks/kit";
import { KIT_DATA } from "@/lib/blocks/kit-data";
import type { KitLevel, KitSetup } from "@/lib/kit";
import type { SeqState, StepResult } from "@/lib/sequence";
import { currentMove, replaceMove } from "@/lib/sequence/swap";
import { moveOf } from "./moves";
import "@/components/kit/kit.css";

export type KitRunCtx = { setup: KitSetup; level: KitLevel };

type Props = { state: SeqState; kit: KitRunCtx; onChange: (result: StepResult) => void };

export function KitActions({ state, kit, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const now = currentMove(state);
  const block = state.at >= 0 ? state.blocks[state.at] : null;
  // 동작 · 값이 바뀔 때만 다시 셈: 의존 값은 단순한 이름으로(이 블록 다른 동작 = 줄 하나로 합친 글).
  const moveId = now?.moveId;
  const value = now?.reps ?? now?.sec;
  const othersKey = now?.others.join("\n") ?? "";
  const kind = block?.kind;
  const choices = useMemo(
    () => (moveId && kind ? moveChoices(moveId, kind, { data: KIT_DATA, setup: kit.setup, level: kit.level }, othersKey ? othersKey.split("\n") : [], value) : null),
    [moveId, value, othersKey, kind, kit.setup, kit.level],
  );
  useBackClose(open, () => setOpen(false));
  // 시트가 열리면 뒤 화면은 그리지 않아요(kit.css) → 초점을 시트 안([닫기])으로 옮기고, 닫히면 연 단추로 돌려요(Esc 가 계속 먹게).
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) closer.current?.focus();
    else if (wasOpen.current) opener.current?.focus();
    wasOpen.current = open;
  }, [open]);
  if (!now || !choices || (!choices.swap.length && !choices.easier)) return null;
  const base = KIT_DATA.moves.find((move) => move.id === now.moveId);
  const easier = choices.easier;
  const apply = (pick: Parameters<typeof changeOf>[0]) => {
    onChange(replaceMove(state, changeOf(pick, now, KIT_DATA), Date.now(), moveOf));
    setOpen(false);
  };
  return (
    <>
      <div className="kit-acts">
        {choices.swap.length > 0 && (
          <button ref={opener} type="button" className="kit-act" data-kit-act="swap" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <SwapIcon />
            <span>다른 동작으로</span>
          </button>
        )}
        {easier && (
          <button type="button" className="kit-act" data-kit-act="easier" onClick={() => apply(easier.kind === "half" ? easier : { kind: "move", move: easier.move })}>
            <EasyIcon />
            <span>쉬운 걸로</span>
          </button>
        )}
      </div>
      {open && (
        <div className="sq-sheet-wrap" onClick={(event) => event.target === event.currentTarget && setOpen(false)}>
          <section className="sq-sheet kit-sheet" role="dialog" aria-modal="true" aria-labelledby="kit-swap-title" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } }}>
            <div className="sq-sheet-head">
              <h3 id="kit-swap-title"><SwapIcon /> 다른 동작으로</h3>
              <span className="kit-sheet-tags">
                {base && <span className="sq-chip">{PART_WORD[base.part]}</span>}
                {block?.kind === "strength" && <span className="sq-chip">{placeWord(kit.setup)} · {gearWord(kit.setup)}</span>}
              </span>
              <button ref={closer} type="button" className="sq-ibtn" aria-label="닫기" onClick={() => setOpen(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            </div>
            <ul className="kit-sheet-list">
              {choices.swap.map((id) => {
                const move = KIT_DATA.moves.find((item) => item.id === id);
                return (
                  <li key={id}>
                    <button type="button" className="kit-sheet-item" data-move={id} onClick={() => apply({ kind: "swap", move: id })}>
                      <span className="kit-sheet-name">{move?.name ?? id}</span>
                      {move && <span className="kit-sheet-dose">{baseDoseText(move.dose)}</span>}
                      <svg className="kit-sheet-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

function EasyIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7l-12 5 12 5" /></svg>;
}
