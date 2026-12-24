// 단기예보 마지막 하루(연장기간)의 비 · 눈 · 바람은 양이 아니라 등급 번호(1 · 2 · 3)로 온다. 등급은 등급(grade)으로만 들고, 양 칸은 비운다.
// 연장기간: 02 · 05 · 08 · 11 · 14시 발표는 +3일, 17 · 20 · 23시 발표는 +4일의 0시 뒤부터(0시 한 줄은 숫자).
// 기준(기상자료개방포털 단기예보 안내) — 비 1: 3mm/h 미만 · 2: 3~15 · 3: 15 이상 / 눈 1: 1cm/h 미만 · 2: 1cm 이상 / 바람 1: 4m/s 미만 · 2: 4~9 · 3: 9 이상.
// 예보 파일을 만드는 scripts/kma-forecast.mjs 와 읽는 lib/weather/kma.ts 가 같이 쓴다.
import type { HourWeather } from "../score";

export type HourLevel = { rain?: 1 | 2 | 3; snow?: 1 | 2; wind?: 1 | 2 | 3 };
type Wet = { rain: number | null; snow?: number; grade?: HourLevel };
type Windy = { wind: number | null; grade?: HourLevel };

/** 이 발표(날짜 "YYYY-MM-DD", 시)에서 숫자로 오는 마지막 시각 "YYYY-MM-DDT00:00". 이보다 뒤는 등급 번호. */
export function numbersUntil(date: string, hour: number): string {
  const day = new Date(Date.parse(`${date}T00:00:00Z`) + (hour >= 17 ? 4 : 3) * 86_400_000);
  return `${day.toISOString().slice(0, 10)}T00:00`;
}

/** 등급 번호면 그 번호, 아니면 undefined. */
export function levelNo(value: unknown, max: 2 | 3): 1 | 2 | 3 | undefined {
  const n = Number(value);
  return n === 1 || n === 2 || (n === 3 && max === 3) ? n : undefined;
}

/** 체감온도: 겨울(기온 10°C 이하 · 바람 1.3m/s 이상)은 기상청 겨울 식, 5~9월은 기상청 여름 식(습구온도 Stull), 그 밖은 기온. 바람을 숫자로 모르면 바람을 넣지 않는다. */
export function feelsLike(t: number, rh: number, ws: number | null, month: number): number {
  if (month >= 5 && month <= 9) {
    const tw = t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) + Math.atan(t + rh) - Math.atan(rh - 1.67633) + 0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) - 4.686035;
    return -0.2442 + 0.55399 * tw + 0.45535 * t - 0.0022 * tw * tw + 0.00278 * tw * t + 3.0;
  }
  if (ws != null && t <= 10 && ws >= 1.3) {
    const v = Math.pow(ws * 3.6, 0.16);
    return 13.12 + 0.6215 * t - 11.37 * v + 0.3965 * v * t;
  }
  return t;
}

/** 등급 표시가 없던 때 만든 파일(양 칸에 번호가 들어 있음)을 지금 모양으로. 이미 표시가 있으면 그대로 둔다. */
export function fillLevels(base: string, hours: HourWeather[]): HourWeather[] {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}/.test(base ?? "")) return hours;
  const until = numbersUntil(base.slice(0, 10), Number(base.slice(11, 13)));
  return hours.map((hour) => {
    if (hour.time <= until || hour.grade || hour.wind == null) return hour;
    const { snow, ...rest } = hour;
    const grade: HourLevel = {};
    const rainNo = levelNo(hour.rain, 3), snowNo = levelNo(snow, 2) as 1 | 2 | undefined, windNo = levelNo(hour.wind, 3);
    if (rainNo) grade.rain = rainNo;
    if (snowNo) grade.snow = snowNo;
    if (windNo) grade.wind = windNo;
    const wind = windNo ? null : hour.wind;
    return {
      ...rest, ...(snow != null && !snowNo ? { snow } : {}), rain: rainNo ? null : hour.rain, wind, grade,
      feel: Math.round(feelsLike(hour.temp, hour.humidity, wind, Number(hour.time.slice(5, 7))) * 10) / 10,
      code: rainNo && (hour.code === 61 || hour.code === 63) ? (rainNo > 1 ? 63 : 61) : hour.code,
    };
  });
}

// ── 묻기: 양을 알면 양으로, 등급만 알면 그 등급이 뜻하는 가장 작은 값으로(넘겨짚지 않는다) ──
const RAIN_FLOOR = [0, 0.3, 3, 15] as const; // 1등급은 "비가 온다"까지만(점수의 비 기준 0.3mm)
const WIND_FLOOR = [0, 0, 4, 9] as const;

/** 비가 오는 시각인지(양이나 등급). */
export const rains = (hour: Wet) => (hour.rain ?? 0) > 0 || Boolean(hour.grade?.rain);
/** 눈이 오는 시각인지(양이나 등급). */
export const snows = (hour: Wet) => (hour.snow ?? 0) > 0 || Boolean(hour.grade?.snow);
/** 비가 확실히 이만큼(mm/h)은 되는지. */
export const rainAtLeast = (hour: Wet, mm: number) => (hour.rain ?? RAIN_FLOOR[hour.grade?.rain ?? 0]) >= mm;
/** 확실히 부는 바람(m/s): 숫자, 등급이면 그 등급의 아래 끝. 점수와 옷차림만 쓰고 화면에는 적지 않는다. */
export const sureWind = (hour: Windy) => hour.wind ?? WIND_FLOOR[hour.grade?.wind ?? 0];
/** 바람 등급 낱말. 숫자가 없을 때 숫자 자리에 쓴다. */
export const WIND_LEVEL_WORD = ["", "약함", "조금 강함", "강함"] as const;
/** "3m/s", 숫자를 모르면 "조금 강함", 둘 다 모르면 "". */
export const windText = (hour: Windy, digits = 0) => (hour.wind == null ? WIND_LEVEL_WORD[hour.grade?.wind ?? 0] : `${digits ? hour.wind.toFixed(digits) : Math.round(hour.wind)}m/s`);
