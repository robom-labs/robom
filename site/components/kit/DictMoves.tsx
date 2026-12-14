"use client";
// 러닝 사전 › 동작(21-W1 · REVISION §64-7 · 시안 Kit ⑨): 거르기 = 자리 · 도구 · 부위 · 묶음 · 뜀 없음.
// 내 조합(서서만/바닥 OK × 맨몸/밴드, 기기 안 값)이 미리 골라진 채 열리고 [전체] 한 번으로 풀어요.
// 카드 = 그림 + 이름 + 아이콘(자리 · 도구 · 짚어도 됨 · 꼭 필요한 것). 맨 아래 "아프면 멈춤" 한 줄.
// 카드 전체를 누르면 동작 쪽(/dict/moves/<id>/ · 하는 법 3줄 · 흔한 실수 · 더 쉽게/어렵게)으로 가요(이름 링크를 카드 크기로 늘림).
import { useMemo, useState } from "react";
import { MoveFigure } from "@/components/moves/MoveFigure";
import { KIT_MOVES } from "@/lib/blocks/kit-data";
import { movePath } from "@/lib/moves/path";
import type { KitMove } from "@/lib/kit";
import { KitIcon } from "./KitIcon";
import { ALL_FILTER, DICT_GEARS, DICT_GROUPS, DICT_PARTS, DICT_STANCES, cardIcons, isAllFilter, matchDict, mySetupFilter, toggleIn, type DictFilter } from "./model";
import { useKitSetup, useKitToday } from "./store";

type Row<T extends string> = { key: "stance" | "gear" | "part" | "group"; name: string; options: readonly { value: T; label: string }[] };
const ROWS = [
  { key: "stance", name: "자리", options: DICT_STANCES },
  { key: "gear", name: "도구", options: DICT_GEARS },
  { key: "part", name: "부위", options: DICT_PARTS },
  { key: "group", name: "묶음", options: DICT_GROUPS },
] as const satisfies readonly Row<string>[];

const ROW_ICON: Partial<Record<string, "stand" | "floor" | "none" | "band" | "dumbbell" | "foam">> = { stand: "stand", floor: "floor", none: "none", band: "band", dumbbell: "dumbbell", foam: "foam" };

function MoveCard({ move }: { move: KitMove }) {
  return (
    <li className="kt-card" data-move={move.id}>
      <span className="kt-card-fig" aria-hidden="true"><MoveFigure id={move.id} decorative lite /></span>
      <b className="kt-card-name"><a className="kt-card-link" href={movePath(move.id)}>{move.name}</a></b>
      <span className="kt-card-ics">
        {cardIcons(move).map((icon) => <KitIcon key={icon.kind} kind={icon.kind} label={icon.label} className="kt-card-ic" />)}
      </span>
    </li>
  );
}

export function DictMoves() {
  const date = useKitToday();
  const { setup } = useKitSetup(date);
  // null = 내 조합(기기 안 값을 따라감). 칩을 하나라도 누르면 그 뒤로는 고른 값.
  const [picked, setPicked] = useState<DictFilter | null>(null);
  const [open, setOpen] = useState(false);
  const filter = picked ?? mySetupFilter(setup);
  const shown = useMemo(() => KIT_MOVES.filter((move) => matchDict(move, filter)), [filter]);
  const flip = (key: Row<string>["key"], value: string) => setPicked({ ...filter, [key]: toggleIn(filter[key] as readonly string[], value) } as DictFilter);
  const all = isAllFilter(filter);

  return (
    <section className="kt-dict" aria-labelledby="kt-dict-title">
      <h2 id="kt-dict-title" className="sr-only">동작</h2>
      <div className="ui-card kt-filter" data-open={open || undefined}>
        <div className="kt-frow kt-fquick">
          <button type="button" className="ui-chip kt-pick kt-ftoggle" aria-expanded={open} aria-controls="kt-fbody" onClick={() => setOpen(!open)}>필터</button>
          <button type="button" className="ui-chip kt-pick" aria-pressed={filter.noJump} onClick={() => setPicked({ ...filter, noJump: !filter.noJump })}><KitIcon kind="nojump" />뜀 없음</button>
          <button type="button" className="ui-chip kt-pick" aria-pressed={all} onClick={() => setPicked(ALL_FILTER)}>전체</button>
          <span className="kt-count" aria-live="polite"><b className="num">{shown.length}</b></span>
        </div>
        <div className="kt-fbody" id="kt-fbody">
          {ROWS.map((row) => (
            <div key={row.key} className="kt-frow" role="group" aria-label={row.name}>
              <span className="kt-fk" aria-hidden="true">{row.name}</span>
              {row.options.map((option) => {
                const icon = ROW_ICON[option.value];
                return (
                  <button key={option.value} type="button" className="ui-chip kt-pick" data-f={`${row.key}:${option.value}`} aria-pressed={(filter[row.key] as readonly string[]).includes(option.value)} onClick={() => flip(row.key, option.value)}>
                    {icon && <KitIcon kind={icon} />}{option.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <ul className="kt-cards" aria-label="동작 카드">
        {shown.map((move) => <MoveCard key={move.id} move={move} />)}
      </ul>
      <p className="kt-stop"><KitIcon kind="stop" />아프면 멈춤</p>
    </section>
  );
}
