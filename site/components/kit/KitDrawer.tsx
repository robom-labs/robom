"use client";
// 블록 줄 편집기 서랍(§64-7): 근력 = 내 조합 안 먼저 · [전체]로 나머지 · 준비 · 마무리 = 서서 · 맨몸만 · 마무리에 풀어 주기 탭.
// 내 루틴이면 조합 밖 동작에 작은 점 + [맞추기](lib/kit fitToSetup · 누를 때만). 고르는 규칙은 lib/blocks/kit.ts drawerModel.
// 이 부품은 편집기(⑱-16 서랍)가 그대로 끼워 써요 — 목록 · 칩 · 탭만 그리고, 넣기 · 저장은 부르는 쪽이 해요.
import { useMemo, useState } from "react";
import { drawerModel, fitMine, mineOutside, type DrawerKind, type DrawerTab, type KitData } from "@/lib/blocks/kit";
import type { MoveRef } from "@/lib/blocks/types";
import type { KitLevel, KitSetup } from "@/lib/kit";
import { KitChips } from "./KitChips";
import { baseDoseText, PART_WORD } from "./words";
import "./kit.css";

type Props = {
  kind: DrawerKind;
  data: Pick<KitData, "moves">;
  setup: KitSetup & { today: boolean };
  onToggle: (which: "floor" | "band") => void;
  onPick: (moveId: string) => void;
  /** 내 루틴 줄(있으면 [맞추기]) */
  mine?: { moves: readonly MoveRef[]; level: KitLevel; onFit: (moves: MoveRef[]) => void };
};

const TAB_NAME: Record<DrawerTab, string> = { moves: "동작", release: "풀어 주기" };

export function KitDrawer({ kind, data, setup, onToggle, onPick, mine }: Props) {
  const [tab, setTab] = useState<DrawerTab>("moves");
  const [all, setAll] = useState(false);
  const model = useMemo(() => drawerModel(kind, tab, setup, data.moves), [kind, tab, setup, data.moves]);
  const outside = useMemo(() => (mine ? mineOutside(mine.moves, setup, data) : []), [mine, setup, data]);
  const list = all ? [...model.inside, ...model.outside] : model.inside;
  return (
    <section className="kit-dr" aria-label="동작 서랍">
      {kind === "strength" && <KitChips setup={setup} onToggle={onToggle} />}
      {model.tabs.length > 1 && (
        <div className="kit-tabs" role="tablist">
          {model.tabs.map((item) => (
            <button key={item} type="button" role="tab" className="kit-tab" aria-selected={tab === item} onClick={() => setTab(item)}>{TAB_NAME[item]}</button>
          ))}
        </div>
      )}
      {mine && outside.length > 0 && (
        <button type="button" className="kit-btn" data-kit-fit onClick={() => mine.onFit(fitMine(mine.moves, setup, mine.level, data).moves)}>맞추기</button>
      )}
      <ul className="kit-dr-list">
        {list.map((move, index) => (
          <li key={move.id} data-outside={index >= model.inside.length || undefined}>
            <button type="button" className="kit-dr-item" data-move={move.id} onClick={() => onPick(move.id)}>
              <span className="kit-pv-name">{move.name ?? move.id}{mine?.moves.some((ref) => ref.moveId === move.id && outside.includes(move.id)) && <span className="kit-dot" aria-hidden="true" />}</span>
              <span className="kit-pv-dose">{PART_WORD[move.part]} · {baseDoseText(move.dose)}</span>
            </button>
          </li>
        ))}
      </ul>
      {model.outside.length > 0 && (
        <button type="button" className="kit-btn" aria-pressed={all} onClick={() => setAll(!all)}>전체</button>
      )}
    </section>
  );
}
