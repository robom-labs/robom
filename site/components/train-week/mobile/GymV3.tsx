"use client";
// 시안 2판 StrA(휴대폰 근력): 루틴 안 = 「< 하체 15분」 · 동작 줄(그림 칸 · 이름 · 큰 횟수 · >) · 아래 [시작].
// 동작 줄을 누르면 아래 판: 이름 · 횟수 · 움직이는 그림 · 쓰는 근육 알약.
import { useEffect, useState } from "react";
import { IconChevronLeft, IconPlay } from "@/components/icons";
import { MoveFigure } from "@/components/moves/MoveFigure";
import MoveFigureLoop from "@/components/moves/MoveFigureLoop";
import { moveById } from "@/data/moves";
import { muscleName } from "@/lib/moves";
import type { GymItem, GymMoveRow, TrainWeekApi } from "@/lib/train-week/types";
import { BottomSheet } from "./BottomSheet";

/** "12회" → 12 · 회, "좌우 10회" → 좌우 · 10 · 회, "40초" → 40 · 초 */
function Amount({ text }: { text: string }) {
  const hit = text.match(/^(\D*?)\s*(\d+)\s*(\D*)$/);
  if (!hit) return <span className="t3s-amt">{text}</span>;
  return <span className="t3s-amt">{hit[1] && <small>{hit[1]}</small>}<b className="num">{hit[2]}</b><small>{hit[3]}</small></span>;
}

export function GymDetailV3({ api, item, title, onBack }: { api: TrainWeekApi; item: GymItem; title: string; onBack: () => void }) {
  const [open, setOpen] = useState<GymMoveRow | null>(null);
  const [go, setGo] = useState(false);
  const href = api.todayView.startHref;
  useEffect(() => { if (go && href) window.location.assign(href); }, [go, href]);
  const payload = { kind: "gym", item } as const;
  const start = () => { if (api.isIn(payload, api.today) || api.put(payload, api.today)) setGo(true); };
  const muscles = open ? (moveById(open.moveId)?.muscles ?? []).slice(0, 3) : [];
  return (
    <div className="t3d t3s">
      <div className="t3d-head">
        <button type="button" className="twm-back twm-back--icon" data-twm-first="" onClick={onBack} aria-label="근력 목록으로"><IconChevronLeft size={22} /></button>
        <h1 className="t3d-title">{title} <span className="num">{item.min}</span>분</h1>
      </div>
      <ul className="t3s-moves" aria-label={`${title} 동작`}>
        {item.moves.map((move) => (
          <li key={move.n}>
            <button type="button" className="t3s-move" onClick={() => setOpen(move)} aria-label={`${move.name} ${move.amount}${move.sets > 1 ? ` ${move.sets}세트` : ""}, 동작 보기`}>
              <span className="t3s-art"><MoveFigure id={move.moveId} decorative lite /></span>
              <span className="t3s-name"><b>{move.name}</b><Amount text={move.amount} /></span>
              <svg className="t3s-go" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </li>
        ))}
      </ul>
      <div className="t3d-dock"><button type="button" className="t3d-go t3s-start" onClick={start}><IconPlay size={18} />시작</button></div>
      {open && (
        <BottomSheet title={open.name} sub={open.amount} onClose={() => setOpen(null)}>
          <div className="t3s-sheet">
            <MoveFigureLoop id={open.moveId} decorative className="t3s-loop" />
            {muscles.length > 0 && <ul className="t3s-chips" aria-label="쓰는 근육">{muscles.map((key) => <li key={key}><i aria-hidden="true" />{muscleName(key)}</li>)}</ul>}
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
