// 페이스와 목표 기록 쪽의 셈과 글(PLAN_355). 식은 거리 × 페이스 하나뿐이다.
export const DIST = { "5k": { km: 5, name: "5km" }, "10k": { km: 10, name: "10km" }, half: { km: 21.0975, name: "하프" }, full: { km: 42.195, name: "풀코스" } } as const;
export type DistKey = keyof typeof DIST;
/** 5분 41초 · 6분 */
export const paceWord = (sec: number) => { const s = Math.floor(sec + 1e-6); return `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ""}`; };
/** 4시간 13분 · 1시간 · 52분 30초(한 시간 아래는 초까지) */
export function timeWord(sec: number): string {
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  if (!h) return `${m}분${r ? ` ${r}초` : ""}`;
  return `${h}시간${m ? ` ${m}분` : ""}`;
}
/** 1:52:30 · 25:00 */
export function clock(sec: number): string {
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}
/** 러닝머신 시속(소수 첫째 자리). */
export const treadmill = (pace: number) => (3600 / pace).toFixed(1);
/** 지나는 시각: 5km 마다(10km 아래는 1km 마다), 하프 지점과 결승선. */
export function passTimes(dist: DistKey, sec: number): { at: string; sec: number }[] {
  const { km } = DIST[dist], step = km > 10 ? 5 : 1, pace = sec / km, rows: { at: string; sec: number; km: number }[] = [];
  for (let k = step; k < km - 0.01; k += step) rows.push({ at: `${k}km`, sec: k * pace, km: k });
  if (dist === "full") rows.push({ at: "하프", sec: DIST.half.km * pace, km: DIST.half.km });
  rows.push({ at: "결승선", sec, km });
  return rows.sort((a, b) => a.km - b.km);
}
