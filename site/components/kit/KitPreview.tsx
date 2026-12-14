"use client";
// 시작 전 미리보기(§64-3 다 "PC 미리보기는 PC 칩대로"): 칩 2 + 틀 블록마다 그 기기에서 만든 동작 줄.
// 보이는 분 = 잰 분(lib/kit 결과 .minutes). 칩을 누르면 부르는 쪽이 목록을 다시 만들어 넘겨요.
import { moveLook } from "@/components/sequence/moves";
import type { KitBuilt } from "@/lib/blocks/kit";
import type { KitSetup } from "@/lib/kit";
import { KitChips } from "./KitChips";
import { doseText } from "./words";
import "./kit.css";

type Props = {
  built: readonly (KitBuilt & { title: string })[];
  setup: KitSetup & { today: boolean };
  /** 근력 블록이 있을 때만 칩을 보여요(준비 · 마무리는 늘 서서 · 맨몸이라 칩이 바꾸는 것이 없음). */
  chips: boolean;
  onToggle: (which: "floor" | "band") => void;
  dark?: boolean;
};

export function KitPreview({ built, setup, chips, onToggle, dark }: Props) {
  if (!built.length) return null;
  return (
    <section className="kit-pv" data-dark={dark || undefined} aria-label="동작 미리보기">
      {chips && <KitChips setup={setup} onToggle={onToggle} dark={dark} />}
      {built.map((block) => (
        <div key={block.blockId} className="kit-pv-block" data-kit-block={block.kind}>
          <p className="kit-pv-head">
            <strong>{block.title}</strong>
            <span className="kit-pv-min">{block.minutes}분</span>
          </p>
          <ol className="kit-pv-list">
            {block.items.map((item, index) => (
              <li key={`${item.move}-${index}`} data-move={item.move}>
                <span className="kit-pv-name">{moveLook(item.move)?.name ?? item.move}</span>
                <span className="kit-pv-dose">{doseText(item)}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
