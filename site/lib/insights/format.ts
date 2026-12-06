// 시간·페이스 글자(분석 화면 공용). 초 → "1:55:30" / "52:10", 페이스 "5:13".

export function clockText(seconds: number) {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
}

/** "1:55:30" · "52:10" · "4:41" → 초 */
export const parseClock = (text: string) => text.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);

/** 범위 끝을 분 단위로: 1시간 넘으면 "1:53", 아니면 "25:10"(초까지). */
export function roughText(seconds: number) {
  if (seconds < 3600) return clockText(Math.round(seconds / 5) * 5);
  const min = Math.round(seconds / 60);
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
}

/** 예측 범위 글자: "1:53~1:57" · "24:50~25:30" */
export const rangeText = (low: number, high: number) => `${roughText(low)}~${roughText(high)}`;

/** 차이 글자(부호 없음): 45 → "45초", 90 → "1분 30초", 120 → "2분" */
export function gapText(seconds: number) {
  const s = Math.round(Math.abs(seconds));
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m}분 ${r}초` : `${m}분`;
}

/** 페이스(초/km) → "5:13" */
export const paceText = (secPerKm: number) => clockText(secPerKm);

export const signed = (value: number, digits = 0) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(digits)}`;

/** 거리 이름 */
export const RACE_DISTANCES = [
  { key: "5k", label: "5K", meters: 5000 },
  { key: "10k", label: "10K", meters: 10000 },
  { key: "half", label: "하프", meters: 21097.5 },
  { key: "full", label: "풀", meters: 42195 },
] as const;
export type RaceDistanceKey = (typeof RACE_DISTANCES)[number]["key"];
