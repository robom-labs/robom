"use client";
// 주간 판(⑱-3 · ⑱-18): 일 ~ 토 7칸. 칸 안 블록 칩을 위 → 아래로 3개(태블릿 세로 2개)까지, 넘치면 "+N", 칸 아래 하루 합계 분 · 작은 !.
// 하루 2줄(아침 · 저녁)이면 얇은 나눔 선 + 시간대 칩. 좁으면 판이 가로로 밀려요(data-drag-scroll — 끄는 중 놓는 자리 맞춤).

import { DragList } from "@/components/drag";
import type { Days } from "@/lib/blocks/store";
import type { Block } from "@/lib/blocks/types";
import { dayLists, dayMinutes, dayWarn, warnLabel, warnOn } from "@/lib/plan-day";
import { dayLines } from "@/lib/blocks/store";
import { SUNDAY_FIRST, sundayIndex } from "@/lib/dates";
import { ChipHandle, dayLabel, fullName } from "./parts";

type Props = { days: Days; dates: readonly string[]; today: string; picked: string; visible: number; onPick: (date: string, blockId?: string) => void };

export const SLOT_NAME = { am: "아침", pm: "저녁" } as const;

export function Warn({ label }: { label: string }) {
  return <span className="pd-warn" role="img" aria-label={label} title={label}>!</span>;
}

export function WeekBoard({ days, dates, today, picked, visible, onPick }: Props) {
  return (
    <div className="pd-week-scroll" data-drag-scroll="">
      <ol className="pd-week" aria-label="이번 주" data-show={visible}>
        {dates.map((date) => {
          const lists = dayLists(days, date).filter((item) => !item.extra);
          const lines = dayLines(days, date);
          const total = dayMinutes(lines);
          const hidden = lists.reduce((sum, item) => sum + Math.max(0, (item.line?.blocks.length ?? 0) - visible), 0);
          const warn = dayWarn(days, date);
          const sun = sundayIndex(date);
          return (
            <li key={date} className="pd-day" data-today={date === today ? "" : undefined} data-picked={date === picked ? "" : undefined}>
              <button type="button" className="pd-day-h" aria-pressed={date === picked} aria-label={`${dayLabel(date)}${date === today ? " 오늘" : ""} 고르기`} onClick={() => onPick(date)}>
                <span className="pd-day-w" data-tone={sun === 0 ? "sun" : sun === 6 ? "sat" : undefined}>{SUNDAY_FIRST[sun]}</span>
                <b className="num">{Number(date.slice(8, 10))}</b>
              </button>
              <div className="pd-day-body">
                {lists.map((item, at) => (
                  <div key={item.key} className="pd-day-line">
                    {lists.length > 1 && item.slot ? <span className={`pd-slot${at > 0 ? " pd-slot--split" : ""}`}>{SLOT_NAME[item.slot]}</span> : null}
                    <DragList<Block>
                      id={item.key}
                      label={`${dayLabel(date)}${item.slot ? ` ${SLOT_NAME[item.slot]}` : ""}`}
                      className="pd-cell"
                      rowClassName="pd-cell-row"
                      swipeRemove={false}
                      itemLabel={(block) => fullName(block)}
                      renderItem={(block, row) => <ChipHandle block={block} row={row} onOpen={() => onPick(date, block.id)} />}
                    />
                  </div>
                ))}
                {hidden > 0 ? <button type="button" className="pd-more num" aria-label={`${dayLabel(date)} 블록 ${hidden}개 더 보기`} onClick={() => onPick(date)}>+{hidden}</button> : null}
              </div>
              <p className="pd-day-f">
                {total > 0 ? <span><b className="num">{total}</b>분</span> : <span className="pd-day-none"><span aria-hidden="true">–</span><span className="sr-only">쉬는 날</span></span>}
                {warnOn(warn) ? <Warn label={warnLabel(warn)} /> : null}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
