"use client";
// 대회 상세에서 오늘 날짜에 따라 달라지는 부분(D-day, 접수 상태, 비슷한 대회, 주소 복사).
import { RaceCard } from "@/components/RaceCard";
import { StateLabel } from "@/components/ui/Chip";
import { toast } from "@/components/ui/Toast";
import { registrationState, regText, type RaceRow } from "@/data/races";
import { dday, daysUntil } from "@/lib/dates";
import { useToday } from "@/lib/use-today";

export function RaceDday({ date }: { date: string }) {
  const today = useToday();
  const past = daysUntil(date, today) < 0;
  return <p className="rd-dday"><small>{past ? "끝난 대회" : "대회까지"}</small><b className="num">{dday(date, today)}</b></p>;
}

export function RaceRegState({ race }: { race: Pick<RaceRow, "regOpen" | "regClose" | "date"> }) {
  const state = registrationState(race, useToday());
  return <StateLabel state={state.key}>{regText(state)}</StateLabel>;
}

export function SimilarRaces({ rows }: { rows: RaceRow[] }) {
  const today = useToday();
  const list = rows.filter((race) => !race.date || daysUntil(race.date, today) >= 0).slice(0, 6);
  if (!list.length) return <p className="ui-meta">지금은 비슷한 대회가 없어요.</p>;
  return <div className="rd-similar">{list.map((race) => <RaceCard key={race.id} race={race} today={today} />)}</div>;
}

export function CopyLinkButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        navigator.clipboard?.writeText(window.location.href).then(() => toast("주소를 복사했어요"), () => toast("주소를 복사하지 못했어요. 주소창에서 복사해 주세요"));
      }}
    >
      {children}
    </button>
  );
}
