"use client";
// 달력 아래 고른 날 상세: 큰 트랙 · 같은 번호의 순서 줄 · 오늘 하기 · 날 옮기기.
// 두 주가 모두 비었으면 내 기록에 맞는 훈련 하나를 권해요.
import { useState } from "react";
import { TrackArt } from "@/components/train/TrackArt";
import type { DayCell, Payload, RunItem, TrainWeekApi } from "@/lib/train-week/types";
import { useGrab } from "../drag";
import { DayPicker, GymDetail } from "../parts";
import { Ic } from "./icons";
import { canTake, dayLabel, findGym, runPayload } from "./payload";

export function PcDay({ api, cell, onDay }: { api: TrainWeekApi; cell: DayCell | null; onDay: (date: string) => void }) {
  if (!cell) {
    const item = api.todayView.suggest;
    return item ? <RunCard key={item.key} api={api} item={item} when="오늘" payload={{ kind: "run", item }} take={false} cta="오늘 담기" onDay={onDay} /> : null;
  }
  if (cell.run) {
    const take = canTake(cell);
    return <RunCard key={cell.run.blockId} api={api} item={cell.run.item} when={dayLabel(cell)} payload={runPayload(cell.date, cell.run)} take={take} cta={take && !cell.isToday ? "오늘 하기" : ""} onDay={onDay} />;
  }
  const gym = findGym(api, cell.gyms[0]?.id ?? null);
  return gym ? <div className="twp-day-gym"><GymDetail key={gym.id} api={api} layout="pc" item={gym} /></div> : null;
}

function RunCard({ api, item, when, payload, take, cta, onDay }: { api: TrainWeekApi; item: RunItem; when: string; payload: Payload; take: boolean; cta: string; onDay: (date: string) => void }) {
  const [moving, setMoving] = useState(false);
  const grab = useGrab(take || !payload.from ? payload : null);
  const today = () => { api.put(payload, api.today); onDay(api.today); };
  return (
    <section className="twp-day" data-tone={item.tone} aria-label={`${when} ${item.name}`}>
      <div className="twp-day-art twp-art" {...grab}><TrackArt steps={item.steps} mode="big" w={360} /></div>
      <div className="twp-day-info">
        <span className="twp-day-when">{when}</span>
        <div className="twp-chips"><span className="twp-tag">{item.tagName}</span><span className="twp-tag twp-tag--line">{api.record.distName} {api.record.nowText}</span></div>
        <h2>{item.name}</h2>
        <div className="twp-chips">
          <span className="twp-pill"><Ic name="clock" size={16} />{item.min}분</span>
          {item.km != null && <span className="twp-pill"><Ic name="route" size={16} />{item.km}km</span>}
          <span className="twp-pill">{item.effort}</span>
        </div>
        <ol className="twp-steps">
          {item.rows.map((row) => (
            <li key={row.n} data-tone={row.tone}>
              <b className="twp-no">{row.n}</b><i aria-hidden="true" />
              <span className="twp-step-name">{row.label}{row.sub && <small>{row.sub}</small>}</span>
              <span className="twp-pace">{row.pace || row.effort}</span>
            </li>
          ))}
        </ol>
        {(cta || take) && (
          <div className="twp-day-do">
            {cta && <button type="button" className="twp-btn twp-btn--go" onClick={today}>{cta}</button>}
            {take && <button type="button" className="twp-btn twp-btn--tall" aria-expanded={moving} onClick={() => setMoving(!moving)}><Ic name="cal" size={18} />옮기기</button>}
          </div>
        )}
        {moving && <DayPicker api={api} payload={payload} onDone={() => setMoving(false)} />}
      </div>
    </section>
  );
}
