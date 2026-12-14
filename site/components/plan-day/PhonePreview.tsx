"use client";
// 내 폰 미리보기(⑱-4): 폰 그림 안에 앱 첫 화면 모양("오늘 ① 템포런 30분 → ② 근력 15분" + 큰 [시작]). 주간 판과 같은 자료예요.
// 안에서도 끌어 순서를 바꾸고 × 로 빼요. 서랍 카드를 폰 그림에 놓으면 고른 날 끝에 들어가요.
// 위 표시는 사실만: 이 기기에 저장됐을 때 "이 기기에 저장됨"(서버 맞추기는 아직 — 가짜 "폰과 맞춰짐"을 쓰지 않아요).
import { forwardRef, useCallback } from "react";
import { DragHandle, DragList, DragRemove, useDropZone } from "@/components/drag";
import type { Days } from "@/lib/blocks/store";
import { dayLines } from "@/lib/blocks/store";
import type { Block } from "@/lib/blocks/types";
import { dayLists, dayMinutes, firstKey } from "@/lib/plan-day";
import { BlockArt, dayLabel, fullName, kindColor, shortName } from "./parts";
import { SLOT_NAME } from "./WeekBoard";

export type SaveState = "idle" | "saved" | "failed";
const NUM = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩"];

type Props = { days: Days; date: string; today: string; save: SaveState };

export const PhonePreview = forwardRef<HTMLDivElement, Props>(function PhonePreview({ days, date, today, save }, ref) {
  const zone = useDropZone<Block>({ id: "phone", onDrop: () => ({ list: firstKey(days, date), index: Infinity }) });
  const setZone = zone.ref;
  const frameRef = useCallback((el: HTMLDivElement | null) => {
    setZone(el);
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  }, [setZone, ref]);
  const kept = save === "saved" || (save === "idle" && days.lines.length > 0);
  const lines = dayLines(days, date);
  const lists = dayLists(days, date).filter((item) => !item.extra);
  const blocks = lines.flatMap((line) => line.blocks.filter((block) => !block.suggested));
  const total = dayMinutes(lines);
  const head = date === today ? "오늘" : dayLabel(date);
  return (
    <section className="pd-phone" aria-labelledby="pd-phone-h">
      <header className="pd-phone-top">
        <h2 id="pd-phone-h">내 폰 미리보기</h2>
        <span className="pd-sync" data-state={save === "failed" ? "failed" : kept ? "saved" : "idle"} role="status">
          {save === "failed" ? "저장 못 했어요" : kept ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 5 5 9-10" /></svg>이 기기에 저장됨</> : null}
        </span>
      </header>
      <div ref={frameRef} className="pd-phone-frame" {...zone.dropProps}>
        <div className="pd-phone-screen">
          <p className="pd-phone-day"><b>{head}</b>{date === today ? <span>{dayLabel(date)}</span> : null}<span className="num pd-phone-sum">{total}분</span></p>
          {blocks.length ? (
            <p className="pd-phone-flow">
              {blocks.slice(0, 4).map((block, at) => (
                <span key={block.id}>{at > 0 ? <i aria-hidden="true"> → </i> : null}{NUM[at] ?? `${at + 1}.`} {shortName(block)} <span className="num">{block.min}</span>분</span>
              ))}
              {blocks.length > 4 ? <span className="num"> +{blocks.length - 4}</span> : null}
            </p>
          ) : null}
          {lists.map((item) => (
            <div key={item.key} className="pd-phone-part">
              {lists.length > 1 && item.slot ? <span className="pd-slot">{SLOT_NAME[item.slot]}</span> : null}
              <DragList<Block>
                id={item.key}
                label={`폰 미리보기 ${dayLabel(date)}${item.slot ? ` ${SLOT_NAME[item.slot]}` : ""}`}
                className="pd-prows"
                rowClassName="pd-prow-li"
                itemLabel={(block) => fullName(block)}
                empty={<span className="pd-prows-empty">쉬는 날</span>}
                renderItem={(block, row) => (
                  <div className="pd-prow" data-blk={kindColor(block.kind)} data-suggested={block.suggested ? "" : undefined}>
                    <DragHandle row={row} />
                    <BlockArt block={block} w={40} />
                    <span className="pd-prow-t"><b>{shortName(block)}</b></span>
                    <span className="pd-prow-m num">{block.min}분</span>
                    <DragRemove row={row} />
                  </div>
                )}
              />
            </div>
          ))}
          {/* 그림 속 [시작] — 앱 첫 화면 모양을 보여 주는 그림이라 누르는 단추가 아니에요. */}
          <span className="pd-phone-start" aria-hidden="true">시작</span>
        </div>
      </div>
    </section>
  );
});
