// 달력 칸에 든 것을 끌기 · 빼기 · 옮기기에 넘길 모양으로.
import type { CellGym, CellRun, DayCell, GymItem, Payload, TrainWeekApi } from "@/lib/train-week/types";

export const findGym = (api: TrainWeekApi, id: string | null): GymItem | null =>
  (id && api.gymGroups.flatMap((group) => group.items).find((item) => item.id === id)) || null;

/** 칸의 근력 줄. 예전 화면에서 만든 루틴은 목록에 없어서 이름 · 분만 채워요. */
export function gymPayload(api: TrainWeekApi, date: string, gym: CellGym): Payload {
  const known = findGym(api, gym.id);
  const item: GymItem = known
    ? { ...known, name: gym.name, min: gym.min }
    : { id: gym.id ?? gym.blockId, name: gym.name, group: "rest", min: gym.min, sets: 0, use: "", legs: false, moves: [], refs: [] };
  return { kind: "gym", item, from: { date, blockId: gym.blockId } };
}
export const runPayload = (date: string, run: CellRun): Payload => ({ kind: "run", item: run.item, from: { date, blockId: run.blockId } });

/** 꺼내거나 옮길 수 있는 칸: 앞으로의 날 · 못 한 날(끝낸 날은 그대로 둠). */
export const canTake = (cell: DayCell) => cell.state !== "done" && (cell.canEdit || cell.state === "missed");
/** "수 12/23" */
export const dayLabel = (cell: Pick<DayCell, "date" | "dayName">) => `${cell.dayName} ${Number(cell.date.slice(5, 7))}/${Number(cell.date.slice(8, 10))}`;
