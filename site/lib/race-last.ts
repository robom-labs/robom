// 지난 대회 값과 제한 시간(data/race-last.json, scripts/build-race-last.mjs). 올해 값이 비었을 때만 쓰고, 화면에는 늘 어느 해 값인지 적는다.
import raw from "../data/race-last.json";

export type LastEdition = { y: number | null; v?: string; t?: string; k?: string[]; c?: number; o?: string };
type Row = { l?: LastEdition; m?: { y: number; i: [string, number][] } };
const ROWS = raw as unknown as Record<string, Row>;

export const lastOf = (id: string): LastEdition | null => ROWS[id]?.l ?? null;
export const limitsOf = (id: string) => ROWS[id]?.m ?? null;
/** "2026년 대회" · 해를 모르면 "지난 대회". */
export const editionText = (year: number | null | undefined) => (year ? `${year}년 대회` : "지난 대회");

/** 10800 → "3시간", 5400 → "1시간 30분" */
export function limitText(sec: number) {
  const hour = Math.floor(sec / 3600), minute = Math.round((sec % 3600) / 60);
  return [hour ? `${hour}시간` : "", minute ? `${minute}분` : ""].filter(Boolean).join(" ");
}

const plain = (label: string) => label.replace(/^트레일/, "");
/** 종목 하나의 제한 시간(초). 모르면 null. */
export const limitFor = (id: string, label: string) => limitsOf(id)?.i.find(([name]) => plain(name) === plain(label))?.[1] ?? null;
