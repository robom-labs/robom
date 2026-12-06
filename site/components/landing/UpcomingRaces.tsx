"use client";
// 첫 화면 "다가오는 대회" 6개. 진짜 대회 자료에서 지역이 겹치지 않게 고른다(오늘 날짜는 브라우저에서 맞춘다).
import { pickMixedRegions, type RaceRow } from "@/data/races";
import { useToday } from "@/lib/use-today";
import { RaceCard } from "../RaceCard";

export function UpcomingRaces({ rows }: { rows: RaceRow[] }) {
  const today = useToday();
  return (
    <div className="ld-races">
      {pickMixedRegions(rows, today, 6).map((race) => <RaceCard key={race.id} race={race} today={today} />)}
    </div>
  );
}
