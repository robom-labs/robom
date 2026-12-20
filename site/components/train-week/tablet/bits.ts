// 태블릿 훈련 화면이 같이 쓰는 작은 셈(그림에만 쓰는 것). 저장 · 훈련 계산은 하지 않아요.
import { useEffect, useState, type CSSProperties } from "react";
import type { DayCell, GymItem, Payload, Tone, TrainWeekApi } from "@/lib/train-week/types";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
/** "2026-12-23" → "12/23" */
export const md = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
/** "2026-12-23" → "수 12/23" */
export const dayLabel = (date: string) => `${DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${md(date)}`;

/** 종류 색을 그 칸 안에서 쓰는 이름으로(--tw-c 점 · --tw-ink 글자 · --tw-tint 바탕). */
export const toneVars = (tone: Tone) => ({ "--tw-c": `var(--t-${tone})`, "--tw-ink": `var(--t-${tone}-ink)`, "--tw-tint": `var(--t-${tone}-tint)` }) as CSSProperties;

/** 이름을 낱말로 나눠요. 좁은 칸에서 낱말 가운데가 끊기지 않게, "× 4"는 한 낱말. */
export const words = (name: string) => name.replace(/([×·]) /g, "$1\u00a0").split(" ");

/** 빼고 옮길 수 있는 날: 오늘부터 다음 주까지 + 이번 주에 못 한 날. 끝낸 날은 그대로 둬요. */
export const canTake = (cell: DayCell, thisWeek: boolean) => cell.state !== "done" && !cell.empty && (cell.canEdit || thisWeek);

export const findGym = (api: TrainWeekApi, id: string | null): GymItem | null => {
  if (!id) return null;
  for (const group of api.gymGroups) { const hit = group.items.find((item) => item.id === id); if (hit) return hit; }
  return api.todayView.gyms.find((gym) => gym.id === id)?.item ?? null;
};

/** 달력 칸의 근력 줄을 끌 값. 목록에 없는 옛 근력은 이름과 분만 있는 채로 옮겨요. */
export const gymPayload = (api: TrainWeekApi, cell: DayCell, gym: DayCell["gyms"][number]): Payload => ({
  kind: "gym",
  item: findGym(api, gym.id) ?? { id: gym.id ?? gym.blockId, name: gym.name, group: "rest", min: gym.min, sets: 1, use: "", legs: false, moves: [], refs: [] },
  from: { date: cell.date, blockId: gym.blockId },
});

const signature = (cell: DayCell) => [cell.run?.blockId, cell.run?.item.key, ...cell.extra.map((run) => run.blockId), ...cell.gyms.map((gym) => gym.blockId)].join("|");

/** 훈련표가 막 바뀌었을 때만 참(되돌리기를 잠깐 띄우는 데 써요). 주를 넘겨 본 것은 바뀐 것이 아니에요. */
export function useJustChanged(cells: readonly DayCell[], ms = 8000) {
  const now = Object.fromEntries(cells.map((cell) => [cell.date, signature(cell)]));
  const key = JSON.stringify(now);
  const [seen, setSeen] = useState({ key, now });
  const [stamp, setStamp] = useState(0);
  const [closed, setClosed] = useState(0);
  if (seen.key !== key) {
    setSeen({ key, now });
    if (Object.entries(now).some(([date, value]) => date in seen.now && seen.now[date] !== value)) setStamp(stamp + 1);
  }
  useEffect(() => {
    if (stamp === closed) return;
    const timer = window.setTimeout(() => setClosed(stamp), ms);
    return () => window.clearTimeout(timer);
  }, [stamp, closed, ms]);
  return stamp !== closed;
}

/** "30분 이지런" → "30분 이지런과 바꿈" */
export function swapText(name: string) {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0);
  const closed = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 > 0 : "013678lmnrLMNR".includes(last);
  return `${name}${closed ? "과" : "와"} 바꿈`;
}
