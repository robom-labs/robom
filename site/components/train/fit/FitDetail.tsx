"use client";
// 고른 훈련 자세히(⑱-1): 큰 트랙(320×200) → 구간 줄(① ② ③) → 페이스(첫걸음은 숨 · 숫자는 눌러야) → 날짜 칩 → [+ 넣기](블록 줄 진짜 저장).
// 태블릿 가로 · PC 는 오른쪽 칸, 폰 · 태블릿 세로는 아래 시트 안에 같은 것을 그려요.
import { useState } from "react";
import { IconCheck } from "@/components/icons";
import { buttonClass } from "@/components/ui";
import type { BlockWorkout } from "@/lib/blocks/types";
import { mainPace, paceText, stepRows } from "@/lib/fit";
import type { PaceSet } from "@/lib/plan-engine/paces";
import { useTrainPhone } from "../phone/TrainPhone";
import { TrackArt } from "../TrackArt";

const DAY_NAME = ["오늘", "내일", "모레"] as const;

export type FitDetailProps = {
  workout: BlockWorkout;
  title: string;
  star?: boolean;
  paces: PaceSet;
  /** 첫걸음: 페이스 숫자 대신 숨. */
  breath: boolean;
  speedUnit: boolean;
  /** 표시 설정이 마일이면 /mi · mph */
  mile?: boolean;
  days: readonly string[];
  /** 넣은 뒤 그날(넣음 표시). */
  addedOn: string | null;
  /** from = 누른 단추(폰 미리보기로 날아갈 카드를 찾는 데). */
  onAdd: (date: string, from: Element) => void;
  headingId: string;
  /** 시트 안(시트 머리가 제목). */
  hideTitle?: boolean;
};

export function FitDetail({ workout, title, star, paces, breath, speedUnit, mile, days, addedOn, onAdd, headingId, hideTitle }: FitDetailProps) {
  // 넣는 날은 폰 미리보기 머리와 같은 날(다른 칸을 골라도 그대로).
  const phone = useTrainPhone();
  const [date, setDate] = useState(() => (days.includes(phone.date) ? phone.date : days[0]));
  const pickDate = (day: string) => { setDate(day); phone.pick(day); };
  const [showPace, setShowPace] = useState(false);
  const rows = stepRows(workout, paces);
  const pace = paceText(mainPace(workout, paces), speedUnit, mile);
  const added = addedOn === date;
  return (
    <div className="fp-detail" data-mode={workout.mode}>
      {hideTitle ? star && <span className="fp-tag">★ 오늘 플랜</span> : <h2 className="fp-dtitle" id={headingId}>{star && <span className="fp-star" aria-label="오늘 플랜">★</span>}{title}</h2>}
      <TrackArt size="large" steps={workout.steps} paces={paces} still />
      <ol className="fp-steps">
        {rows.map((row) => (
          <li key={row.no} data-main={row.main || undefined}>
            <span className="fp-no" aria-hidden="true">{row.no}</span>
            <span className="fp-st"><b>{row.amount} {row.name}{row.reps > 1 && <em className="num"> × {row.reps}</em>}</b>{row.rest && <small>사이 {row.rest}</small>}</span>
            <b className="fp-sv num">{row.time}</b>
          </li>
        ))}
      </ol>
      <div className="fp-pace" role="group" aria-label="페이스">
        {breath && !showPace ? (
          <>
            <span className="fp-breath">숨 · 말하며 갈 만큼</span>
            <button type="button" className="ui-chip" onClick={() => setShowPace(true)}>숫자 보기</button>
          </>
        ) : (
          <span className="fp-pv"><b className="num">{pace.value}</b><small>{pace.unit}</small></span>
        )}
      </div>
      <div className="fp-days" role="group" aria-label="넣을 날">
        {days.map((day, index) => <button key={day} type="button" className="ui-chip" aria-pressed={day === date} onClick={() => pickDate(day)}>{DAY_NAME[index] ?? day}</button>)}
      </div>
      <button type="button" className={buttonClass({ variant: "primary", size: "lg", block: true, className: "fp-add" })} onClick={(event) => onAdd(date, event.currentTarget)} aria-pressed={added}>
        {added ? <><IconCheck size={18} strokeWidth={2.4} />넣었어요 · 하나 더</> : `+ ${DAY_NAME[days.indexOf(date)] ?? ""}에 넣기`}
      </button>
    </div>
  );
}
