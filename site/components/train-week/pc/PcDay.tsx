"use client";
// 달력 아래 고른 날 상세(큰 트랙 · 순서 줄 · 오늘 하기 · 옮기기). 두 주가 모두 비었으면 내 기록에 맞는 훈련 하나를 권해요.
import type { DayCell, TrainWeekApi } from "@/lib/train-week/types";
import { GymDetail, RunDetail } from "../parts";
import { findGym } from "./payload";

export function PcDay({ api, cell }: { api: TrainWeekApi; cell: DayCell | null }) {
  if (cell?.run) return <div className="twp-day" data-date={cell.date}><RunDetail key={cell.run.blockId} api={api} layout="pc" item={cell.run.item} date={cell.date} /></div>;
  const gym = findGym(api, cell?.gyms.find((each) => findGym(api, each.id))?.id ?? null);
  if (gym) return <div className="twp-day" data-date={cell?.date}><GymDetail key={gym.id} api={api} layout="pc" item={gym} date={cell?.date} /></div>;
  const item = api.todayView.suggest;
  return item && !cell ? <div className="twp-day" data-suggest=""><RunDetail key={item.key} api={api} layout="pc" item={item} /></div> : null;
}
