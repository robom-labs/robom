// 날씨 자료를 받아 오는 단 하나의 창구. 다른 파일은 제공처 주소를 직접 부르지 않는다(제공처를 바꿀 때 이 파일만 고친다).
// 지금 제공처: Open-Meteo (열쇠 없음, 자료 CC BY 4.0, 무료 API는 비상업용·하루 1만 번 한도) — 출시 전 상업 이용 조건을 다시 확인한다.
import type { HourWeather } from "./score";

export const WEATHER_PROVIDER = { name: "Open-Meteo", url: "https://open-meteo.com/", licence: "CC BY 4.0" } as const;

export type WeatherPoint = { key: string; lat: number; lng: number };
export type Weather = { key: string; fetchedAt: number; hours: HourWeather[] };

const CACHE_PREFIX = "robom:weather:v2:";
const CACHE_MS = 30 * 60_000;
const TIMEOUT_MS = 8_000;

function readCache(key: string): Weather | null {
  try {
    const saved = window.sessionStorage.getItem(CACHE_PREFIX + key);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as Weather;
    return Date.now() - parsed.fetchedAt < CACHE_MS && Array.isArray(parsed.hours) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(weather: Weather) {
  try { window.sessionStorage.setItem(CACHE_PREFIX + weather.key, JSON.stringify(weather)); } catch { /* 저장 공간이 막혀 있어도 화면은 그대로 쓴다 */ }
}

async function getJson(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(`weather HTTP ${response.status}`);
  return response.json();
}

type ForecastJson = {
  hourly: { time: string[]; temperature_2m: number[]; apparent_temperature: number[]; relative_humidity_2m: number[]; dew_point_2m: number[]; precipitation_probability: (number | null)[]; precipitation: (number | null)[]; wind_speed_10m: number[]; uv_index: (number | null)[]; weather_code: number[] };
  daily: { sunrise: string[]; sunset: string[] };
};
type AirJson = { hourly: { time: string[]; pm2_5: (number | null)[] } };

/** 고른 동네의 오늘·내일·모레 시간별 날씨. 실패하면 예외를 던지고, 부르는 쪽이 "날씨를 불러오지 못했어요"를 보여 준다. */
export async function fetchWeather(point: WeatherPoint): Promise<Weather> {
  const cached = readCache(point.key);
  if (cached) return cached;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  const place = `latitude=${point.lat.toFixed(3)}&longitude=${point.lng.toFixed(3)}&timezone=Asia%2FSeoul&forecast_days=3`;
  try {
    const [forecast, air] = await Promise.all([
      getJson(`https://api.open-meteo.com/v1/forecast?${place}&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,wind_speed_10m,uv_index,weather_code&daily=sunrise,sunset&wind_speed_unit=ms`, controller.signal) as Promise<ForecastJson>,
      // 공기 자료는 없어도 점수를 낼 수 있으므로 실패해도 넘어간다.
      (getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${place}&hourly=pm2_5`, controller.signal) as Promise<AirJson>).catch(() => null),
    ]);
    const pmAt = new Map<string, number | null>();
    air?.hourly.time.forEach((time, index) => pmAt.set(time, air.hourly.pm2_5[index] ?? null));
    const sun = new Map(forecast.daily.sunrise.map((rise, index) => [rise.slice(0, 10), [rise, forecast.daily.sunset[index]] as const]));
    const h = forecast.hourly;
    const hours: HourWeather[] = h.time.map((time, index) => {
      const [rise, set] = sun.get(time.slice(0, 10)) ?? ["", ""];
      return {
        time, hour: Number(time.slice(11, 13)),
        temp: h.temperature_2m[index], feel: h.apparent_temperature[index], humidity: h.relative_humidity_2m[index], dew: h.dew_point_2m[index],
        pop: h.precipitation_probability[index] ?? 0, rain: h.precipitation[index] ?? 0, wind: h.wind_speed_10m[index], uv: h.uv_index[index] ?? 0,
        code: h.weather_code[index], pm25: pmAt.get(time) ?? null,
        light: rise && set ? time >= rise.slice(0, 16) && time <= set.slice(0, 16) : true,
      };
    });
    const weather: Weather = { key: point.key, fetchedAt: Date.now(), hours };
    writeCache(weather);
    return weather;
  } finally {
    window.clearTimeout(timer);
  }
}

/** 지금 한국 시간 "YYYY-MM-DDTHH" */
export function koreaHourNow(now: Date = new Date()) {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 13);
}
