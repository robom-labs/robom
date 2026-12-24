// 중기예보(4~10일 뒤)를 받아 파일로 만드는 셈. scripts/kma-forecast.mjs 가 쓰고 tests/kma-mid.test.mjs 가 하루 여덟 번을 모두 돌려 본다.
// 기상청 규칙(2026-11-26 부터): 중기는 하루 한 번 18시 발표, 다섯째 날(발표일+5)부터 +10일까지. API 는 최근 24시간 발표만 준다.
//   단기는 02~14시 발표가 글피(+3)까지, 17~23시 발표가 그글피(+4)까지. 마지막 하루는 3시간 간격이고 비 · 눈 · 바람이 숫자가 아니라 등급 번호다.
import type { KmaMidDay } from "./kma-mid";

/** 이어받은 줄은 이만큼 지난 발표까지만. */
export const MID_CARRY_MS = 72 * 3_600_000;
type Item = Record<string, unknown>;
/** [최저, 최고] · 다른 발표에서 이어받았으면 그 발표 시각까지 */
export type MidTemp = [low: number, high: number, tmFc?: string];

const ymd = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10).replace(/-/g, "");
/** 발표 시각 글("202612241800", 한국) → 밀리초 */
export const midMs = (tmFc: string) => Date.parse(`${tmFc.slice(0, 4)}-${tmFc.slice(4, 6)}-${tmFc.slice(6, 8)}T${tmFc.slice(8, 10)}:${tmFc.slice(10, 12)}:00+09:00`);
/** 발표일에서 n일 뒤 "YYYY-MM-DD" */
const after = (tmFc: string, n: number) => new Date(Date.UTC(+tmFc.slice(0, 4), +tmFc.slice(4, 6) - 1, +tmFc.slice(6, 8) + n)).toISOString().slice(0, 10);

/** 받아 볼 발표 시각: 가장 최근 18시(30분 여유), 그것이 아직 없으면 하루 앞. */
export function midTimes(now: number): [string, string] {
  const kst = new Date(now - 30 * 60_000 + 9 * 3_600_000), back = kst.getUTCHours() >= 18 ? 0 : 1;
  return [`${ymd(now - 30 * 60_000 - back * 86_400_000)}1800`, `${ymd(now - 30 * 60_000 - (back + 1) * 86_400_000)}1800`];
}

const num = (value: unknown) => (value === undefined || value === null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value));

/** 육상예보 답 한 줄(rnSt4Am · rnSt4Pm … rnSt8 …, wf…) → 날마다 높은 쪽 비 확률. 오전 · 오후로 온 날은 나눠서도 둔다. 하늘 글은 기상청 글 그대로. */
export function midDays(item: Item, tmFc: string): KmaMidDay[] {
  const days: KmaMidDay[] = [];
  for (let n = 3; n <= 10; n += 1) {
    const half = (part: string) => { const pop = num(item[`rnSt${n}${part}`]), sky = item[`wf${n}${part}`]; return pop === null ? null : { pop, ...(sky ? { sky: String(sky) } : {}) }; };
    const am = half("Am"), pm = half("Pm"), all = half("");
    const pops = [am, pm, all].flatMap((x) => (x ? [x.pop] : []));
    if (pops.length) days.push({ date: after(tmFc, n), pop: Math.max(...pops), ...(am && pm ? { am, pm } : {}), ...(all?.sky ? { sky: all.sky } : {}) });
  }
  return days;
}

/** 기온 답 한 줄(taMin4 · taMax4 …) → 날짜마다 [최저, 최고]. 둘 다 온 날만. */
export function midTemps(item: Item, tmFc: string): Record<string, MidTemp> {
  const out: Record<string, MidTemp> = {};
  for (let n = 3; n <= 10; n += 1) {
    const low = num(item[`taMin${n}`]), high = num(item[`taMax${n}`]);
    if (low !== null && high !== null && low <= high && low > -60 && high < 60) out[after(tmFc, n)] = [low, high];
  }
  return out;
}

const usable = (tmFc: unknown, now: number): tmFc is string => typeof tmFc === "string" && /^\d{12}$/.test(tmFc) && now - midMs(tmFc) <= MID_CARRY_MS && midMs(tmFc) <= now;
const today = (now: number) => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);

/** 새로 받은 날에 없는 날짜만 지난 파일에서 이어받는다. 이어받은 줄에는 그 줄의 발표 시각(tmFc)이 남는다. */
export function carryDays(days: readonly KmaMidDay[], previous: { tmFc?: unknown; days?: unknown } | null, now: number): KmaMidDay[] {
  const have = new Set(days.map((d) => d.date));
  const old = (Array.isArray(previous?.days) ? (previous.days as KmaMidDay[]) : []).flatMap((d) => {
    const tmFc = d?.tmFc ?? previous?.tmFc;
    return typeof d?.date === "string" && typeof d.pop === "number" && d.date >= today(now) && !have.has(d.date) && usable(tmFc, now) ? [{ ...d, tmFc }] : [];
  });
  return [...days, ...old].sort((a, b) => a.date.localeCompare(b.date));
}
export function carryTemps(temps: Readonly<Record<string, MidTemp>>, previous: { tmFc?: unknown } | null, old: Readonly<Record<string, MidTemp>> | undefined, now: number): Record<string, MidTemp> {
  const out = { ...temps };
  for (const [date, row] of Object.entries(old ?? {})) {
    const tmFc = row?.[2] ?? previous?.tmFc;
    if (!out[date] && date >= today(now) && typeof row?.[0] === "number" && typeof row[1] === "number" && usable(tmFc, now)) out[date] = [row[0], row[1], tmFc];
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}
