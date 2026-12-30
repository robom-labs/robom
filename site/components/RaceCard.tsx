"use client";
// 대회 카드(첫 화면·대회 목록·비슷한 대회에서 함께 쓴다). 날짜가 아직 없는 대회는 "미정"과 지난 대회 달을 보여 준다.
import { noDot } from "@/lib/no-dot";
import { registrationState, regText, type RaceRow } from "@/data/races";
import { weekday } from "@/lib/dates";
import { useIsClient, useKoreaNow } from "@/lib/use-today";
import { IconPin } from "./icons";
import { A } from "./ui/A";
import { DistanceChip, StateLabel } from "./ui/Chip";
import "./race-card.css";

export function RaceCard({ race, today }: { race: RaceRow; today: string }) {
  // 정적 HTML 은 받은 날짜로, 브라우저에서는 지금 시각으로(마감 시각이 지나면 바로 접수 마감).
  const live = useIsClient(), now = useKoreaNow();
  const state = registrationState(race, live ? now : today);
  return (
    <A className="ui-card rcard" href={`/races/${race.id}/`}>
      {race.date ? (
        <span className="rcard-date" data-sat={weekday(race.date) === "토" || undefined}>
          <small>{Number(race.date.slice(5, 7))}월</small><b className="num">{Number(race.date.slice(8, 10))}</b><small>{weekday(race.date)}</small>
        </span>
      ) : (
        <span className="rcard-date rcard-date--tba"><small>날짜</small><b>미정</b>{race.prevDate && <><small>지난 대회</small><small>{race.prevDate.slice(0, 4)}.{Number(race.prevDate.slice(5, 7))}</small></>}</span>
      )}
      <span className="rcard-main">
        <b>{race.name}</b>
        <small><IconPin size={14} />{race.sido}{race.city ? ` ${race.city}` : ""}{race.venue ? `, ${noDot(race.venue)}` : ""}</small>
      </span>
      <span className="rcard-foot">
        <span className="rcard-dists">
          {race.distances.slice(0, 4).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}
          {!race.distances.length && <span className="ui-meta">종목은 공식 사이트</span>}
        </span>
        {race.date ? <StateLabel state={state.key}>{regText(state)}</StateLabel> : <span className="ui-meta">날짜 발표 전</span>}
      </span>
    </A>
  );
}
