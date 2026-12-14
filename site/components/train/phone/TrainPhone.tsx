"use client";
// 훈련 화면 옆 내 폰 미리보기(⑱-4). 부품은 플랜 화면의 PhonePreview 하나, 자료도 같은 한 곳(lib/blocks/store)이에요.
//   넓은 PC 1680~  : 오른쪽 곁칸(304)에 늘 보여요(⑱-15 3단 · 위는 고른 훈련 자세히, 아래가 폰).
//   1024~1679      : 접어 둔 단추 하나 → 누르면 오른쪽에서 열려요(뒤로 = 닫기). 1440~1679 는 2단 + 자세히 서랍이라 칸이 없어요.
//   태블릿 세로 · 폰: 그리지 않아요(DOM 0).
// 저장은 이 기기에만(서버로 보내는 값 0). 위 표시는 사실만 — "이 기기에 저장됨".
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode, type Ref } from "react";
import { DragBoard, type ChangeInfo } from "@/components/drag";
import { IconClose } from "@/components/icons";
import { PhonePreview, type SaveState } from "@/components/plan-day/PhonePreview";
import { dayLabel, fullName } from "@/components/plan-day/parts";
import { reducedMotion } from "@/components/plan-day/stores";
import { toast } from "@/components/ui";
import { useBackClose } from "@/lib/back-close";
import { readDays, undoDays, writeDays, type Days } from "@/lib/blocks/store";
import type { Block } from "@/lib/blocks/types";
import { boardLists, parseKey } from "@/lib/plan-day";
// 폰 미리보기 모양(plan-day.css)은 쪽(app/train/page.tsx)이 불러요 — 부품이 부르면 CSS 만 든 조각이 생겨요(tests/css-chunk).
import { phoneChange } from "./phone-list";

/** 훈련 화면의 [+ 넣기]들이 폰 그림에 알리는 길. 폰 그림이 없는 곳(폰 · 태블릿 세로)에서는 아무 일도 안 해요. */
export type TrainPhoneApi = {
  /** 폰 그림 머리의 날 = [+ 넣기]가 지금 넣는 날(처음엔 오늘). */
  date: string;
  pick: (date: string) => void;
  /** 넣었어요: 카드가 폰 그림으로 날아가요(움직임 줄이기면 바로). */
  landed: (from: Element | null, date: string) => void;
  failed: () => void;
  /** 1680~ 곁칸의 자세히 자리(훈련 고르기가 자세히를 createPortal 로 그려 넣어요). 곁칸이 없으면 null. */
  slot: HTMLElement | null;
};
const NONE: TrainPhoneApi = { date: "", pick: () => {}, landed: () => {}, failed: () => {}, slot: null };
export const TrainPhoneContext = createContext<TrainPhoneApi>(NONE);
export const useTrainPhone = () => useContext(TrainPhoneContext);

/** 눌린 단추 → 날려 보낼 카드(가까운 훈련 카드의 트랙 그림, 없으면 단추). */
export function cardOf(el: Element | null): Element | null {
  const card = el?.closest(".fp-detail, .fp-one, .tr-routine");
  return card?.querySelector("[data-size]") ?? el;
}

/** 카드가 폰 그림 속으로 0.4초. 움직임 줄이기면 아무것도 안 해요(바로 나타남). */
export function flyInto(from: Element | null, to: Element | null) {
  if (!(from instanceof HTMLElement) || !(to instanceof HTMLElement) || reducedMotion() || typeof from.animate !== "function") return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  ghost.classList.add("pd-fly");
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 3 - (a.top + a.height / 2);
  const anim = ghost.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0.15 }], { duration: 400, easing: "cubic-bezier(.2,.8,.2,1)" });
  const done = () => ghost.remove();
  anim.onfinish = done;
  window.setTimeout(done, 700);
}

type PhoneProps = { days: Days; date: string; today: string; save: SaveState; onSave: (ok: boolean) => void; frameRef: Ref<HTMLDivElement> };

/** 폰 그림 + 그 안 끌기 · × (플랜 화면과 같은 부품 · 같은 저장). */
export function TrainPhone({ days, date, today, save, onSave, frameRef }: PhoneProps) {
  const { lists } = useMemo(() => boardLists(days, [date]), [days, date]);
  const onChange = useCallback((_next: unknown, info: ChangeInfo<Block>) => {
    const current = readDays();
    if (info.undo) {
      const back = undoDays(current);
      if (back) onSave(writeDays(back));
      return;
    }
    const result = phoneChange(current, info.change, Date.now());
    if (!result.ok) {
      if (result.reason !== "same") toast(result.reason === "day-full" ? "하루 2줄까지" : "할 수 없어요");
      return;
    }
    const ok = writeDays(result.days);
    onSave(ok);
    if (!ok) toast("이 기기에 저장하지 못했어요");
  }, [onSave]);
  const listLabel = useCallback((key: string) => {
    const parsed = parseKey(key);
    return parsed ? dayLabel(parsed.date) : key;
  }, []);
  return (
    <DragBoard<Block>
      lists={lists}
      onChange={onChange}
      itemLabel={(block) => fullName(block)}
      listLabel={listLabel}
      className="pd tr-phone-board"
      clone={(block, id) => { const copy = { ...structuredClone(block), id }; delete copy.program; delete copy.suggested; return copy; }}
    >
      <PhonePreview ref={frameRef} days={days} date={date} today={today} save={save} />
    </DragBoard>
  );
}

/** 1024~1679: 오른쪽에서 열리는 칸. 모달이 아니라 훈련 표를 계속 누를 수 있어요. 뒤로 · Esc · × = 닫기.
 *  자세히 서랍(1440~1679)보다 위에 떠요: Esc 는 먼저 듣고(capture) 이 칸만 닫아요(서랍은 그대로). */
export function PhonePanel({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useBackClose(true, onClose);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("dialog")) return; // 위에 뜬 창(시트)의 Esc
      event.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <aside className="tr-phone-panel" aria-labelledby="pd-phone-h">
      <div className="tr-phone-x">
        <button type="button" className="tr-phone-close" aria-label="닫기" onClick={onClose}><IconClose size={20} /></button>
      </div>
      {children}
    </aside>
  );
}

/** 접어 둔 단추(1024~1679). */
export function PhoneFold({ open, onOpen, buttonRef }: { open: boolean; onOpen: () => void; buttonRef: Ref<HTMLButtonElement> }) {
  return (
    <button ref={buttonRef} type="button" className="tr-phone-fold" aria-expanded={open} onClick={onOpen}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM10.5 18.5h3" /></svg>
      내 폰 미리보기
    </button>
  );
}
