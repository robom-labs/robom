"use client";
// 첫 화면 "곧 접수하는 대회" 3개(OVERHAUL_PLAN ⑤ 첫 화면 ③). 진짜 대회 자료에서 오늘(브라우저 날짜) 기준으로 고른다.
// 순서: 접수 시작이 가까운 대회 → 모자라면 마감이 가까운 접수 중 대회. 접수 날짜를 모르는 대회는 넣지 않는다(지어낸 날짜 없음).
import { registrationState, type RaceRow } from "@/data/races";
import { daysUntil, formatDay } from "@/lib/dates";
import { useKoreaNow } from "@/lib/use-today";
import { A } from "../ui/A";

type Pick = { race: RaceRow; key: "soon" | "open"; days: number; line: string };

export function pickSoonRaces(rows: readonly RaceRow[], today: string, count = 3): Pick[] {
  const soon: Pick[] = [];
  const open: Pick[] = [];
  for (const race of rows) {
    if (!race.date || daysUntil(race.date, today) < 0) continue;
    const state = registrationState(race, today);
    const openDay = race.regOpen?.slice(0, 10);
    const closeDay = race.regClose?.slice(0, 10);
    if (state.key === "soon" && openDay) soon.push({ race, key: "soon", days: daysUntil(openDay, today), line: `${formatDay(openDay)} 접수 시작` });
    else if (state.key === "open" && closeDay) open.push({ race, key: "open", days: daysUntil(closeDay, today), line: `접수 중 · ${formatDay(closeDay)} 마감` });
  }
  const byDays = (a: Pick, b: Pick) => a.days - b.days || (a.race.date! < b.race.date! ? -1 : 1);
  return [...soon.sort(byDays), ...open.sort(byDays)].slice(0, count);
}

export function SoonRaces({ rows }: { rows: readonly RaceRow[] }) {
  const today = useKoreaNow();
  const list = pickSoonRaces(rows, today);
  if (!list.length) return <p className="ld-soon-none">지금은 곧 접수하는 대회가 없어요 · 대회 달력에서 날짜순으로 보기</p>;
  return (
    <ul className="ld-soon-list">
      {list.map(({ race, key, days, line }) => (
        <li key={race.id}>
          <A href={`/races/${race.id}/`} className="ld-soon-row" data-state={key}>
            <span className="ld-soon-d">{days === 0 ? "오늘" : <><b className="num">{days}</b>{key === "soon" ? "일 뒤" : "일 남음"}</>}</span>
            <span className="ld-soon-tx">
              <b>{race.name}</b>
              <small>{line}</small>
            </span>
          </A>
        </li>
      ))}
    </ul>
  );
}
