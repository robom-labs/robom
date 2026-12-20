// 모바일 그림에만 쓰는 작은 계산(날짜 글 · 근력 줄을 담을 것으로 바꾸기).
import type { CellGym, GymItem, TodayView, TrainWeekApi } from "@/lib/train-week/types";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const parse = (date: string) => { const [y, m, d] = date.split("-").map(Number); return new Date(y, m - 1, d); };
/** "목 12/24" */
export const dayTitle = (date: string) => { const d = parse(date); return `${DAYS[d.getDay()]} ${d.getMonth() + 1}/${d.getDate()}`; };
/** "12월 24일 목요일" */
export const dayLong = (date: string) => { const d = parse(date); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일`; };
export const weekdayOf = (date: string) => parse(date).getDay();

/** 달력 줄의 근력은 이름과 분만 있어요. 근력 목록에서 같은 것을 찾아 붙여요(못 찾으면 이름과 분만). */
export function gymOf(api: Pick<TrainWeekApi, "gymGroups">, gym: CellGym): GymItem {
  const found = api.gymGroups.flatMap((group) => group.items).find((item) => item.id === gym.id);
  return found
    ? { ...found, name: gym.name, min: gym.min }
    : { id: gym.id ?? gym.blockId, name: gym.name, group: "post", min: gym.min, sets: 0, use: "", legs: false, moves: [], refs: [] };
}

/** "이지런과 바꿈" · "지속주와 바꿈" */
export function swapText(name: string) {
  const last = name.charCodeAt(name.length - 1);
  const closed = last >= 0xac00 && last <= 0xd7a3 ? (last - 0xac00) % 28 > 0 : /[013678lmnLMNR]$/.test(name);
  return `${name}${closed ? "과" : "와"} 바꿈`;
}

export type Brief = { name: string; tone: string; gyms: string; care: string };
/** 오늘 띠의 이름과 작은 글. */
export function todayBrief(view: TodayView): Brief {
  const { run, gyms, care } = view;
  return {
    name: run?.name ?? gyms[0]?.name ?? "",
    tone: run?.tone ?? "strength",
    gyms: run ? (gyms.length ? `근력 ${gyms.length}` : "") : gyms.length > 1 ? `외 ${gyms.length - 1}` : "",
    care: careText(view),
  };
}
/** "준비 5 · 마무리 5"(끔이거나 달리기가 없으면 빈 글) */
export function careText({ care }: Pick<TodayView, "care">) {
  if (!care.show || !care.on) return "";
  return [care.warm ? `준비 ${care.warm}` : "", care.cool ? `마무리 ${care.cool}` : ""].filter(Boolean).join(" · ");
}
