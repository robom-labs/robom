// 이번 주 7칸: 요일 · 훈련 색 띠 · 상태(끝냄 ✓ / 오늘 / 예정 / 건너뜀 / 옮김). 칸마다 누르는 곳 44 이상.
// 주 시작 요일은 설정(표시 › 주 시작)을 따른다 — weekDays() 로 날짜를 만든 뒤 넘긴다.
import type { ReactNode } from "react";
import { IconCheck } from "../../icons";
import { WORKOUTS, type WorkoutKind } from "./workout";

export type DayStatus = "done" | "planned" | "skipped" | "moved" | "none";
export type WeekDay = {
  /** "YYYY-MM-DD" */
  date: string;
  /** 요일 글자 "월" */
  dow: string;
  kind?: WorkoutKind;
  status: DayStatus;
  today?: boolean;
  /** 누르면 그 날로(없으면 보기만) */
  href?: string;
};

const STATUS_TEXT: Record<DayStatus, string> = { done: "끝냄", planned: "예정", skipped: "건너뜀", moved: "옮김", none: "쉬는 날" };

function mark(day: WeekDay): ReactNode {
  if (day.status === "done") return <IconCheck size={16} strokeWidth={3} />;
  if (day.today) return <span className="ds-week-today">오늘</span>;
  if (day.status === "skipped") return <span className="ds-week-dash">–</span>;
  if (day.status === "moved") return <span className="ds-week-dash">→</span>;
  return <span className="ds-week-dot" />;
}

export function WeekStrip({ days, label = "이번 주", onSelect, selected }: {
  days: readonly WeekDay[];
  label?: string;
  /** 칸을 누를 때(href 대신) */
  onSelect?: (date: string) => void;
  selected?: string;
}) {
  return (
    <ol className="ds-week" aria-label={label}>
      {days.map((day) => {
        const name = `${day.dow}요일 ${day.kind ? WORKOUTS[day.kind].label : "쉬는 날"} · ${day.today ? "오늘 · " : ""}${STATUS_TEXT[day.status]}`;
        const body = (
          <>
            <span className="ds-week-dow" aria-hidden="true">{day.dow}</span>
            <i className="ds-week-band" data-kind={day.kind ?? "none"} aria-hidden="true" />
            <span className="ds-week-mark" data-status={day.status} aria-hidden="true">{mark(day)}</span>
          </>
        );
        const cell = day.href
          ? <a className="ds-week-cell" href={day.href} aria-label={name} aria-current={day.today ? "date" : undefined}>{body}</a>
          : onSelect
            ? <button type="button" className="ds-week-cell" aria-label={name} aria-pressed={selected === day.date} onClick={() => onSelect(day.date)}>{body}</button>
            : <span className="ds-week-cell" role="img" aria-label={name}>{body}</span>;
        return <li key={day.date} data-today={day.today || undefined} data-status={day.status}>{cell}</li>;
      })}
    </ol>
  );
}
