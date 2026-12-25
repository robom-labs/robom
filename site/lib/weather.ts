// 날씨 자료를 받아 오는 단 하나의 창구. 다른 파일은 제공처 주소를 직접 부르지 않는다(제공처를 바꿀 때 이 폴더만 고친다).
// 제공처: 기상청 단기예보(공공누리 제1유형, "기상청 자료"). 빌드 때 scripts/kma-forecast.mjs 가 받아 둔 정적 파일만 읽는다 → lib/weather/kma.ts
// 예보 파일이 아직 없으면 WeatherUnavailableError → 화면은 "날씨 준비 중".
// Open-Meteo 는 개발용 대체로만 남긴다: NEXT_PUBLIC_WEATHER_DEV_FALLBACK=open-meteo 이고 운영 빌드가 아닐 때만 쓴다(무료판은 비상업용).
import type { HourWeather } from "./score";
import { KMA_PROVIDER, WeatherUnavailableError, fetchKmaForecast } from "./weather/kma";

export { WeatherUnavailableError } from "./weather/kma";

/** 운영에서 쓰는 제공처(출처 표시). */
export const WEATHER_PROVIDER = KMA_PROVIDER;

/** 개발 서버에서만 켜지는 Open-Meteo 대체. 운영 빌드(NODE_ENV=production)에서는 항상 꺼진다. */
export const WEATHER_DEV_FALLBACK = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_WEATHER_DEV_FALLBACK === "open-meteo";
// 운영 빌드에서는 조건이 false 로 접혀 import() 자체가 빠진다 → 브라우저 묶음에 Open-Meteo 코드·주소가 들어가지 않는다.
const loadDevFallback = WEATHER_DEV_FALLBACK ? () => import("./weather/open-meteo") : null;

export type WeatherProvider = { name: string; credit: string; url: string; licence: string };
export type WeatherPoint = { key: string; lat: number; lng: number };
export type Weather = { key: string; fetchedAt: number; hours: HourWeather[]; provider: WeatherProvider };

const CACHE_PREFIX = "robom:weather:v3:";
const CACHE_MS = 30 * 60_000;
const TIMEOUT_MS = 8_000;

function readCache(key: string): Weather | null {
  try {
    const saved = window.sessionStorage.getItem(CACHE_PREFIX + key);
    if (!saved) return null;
    const { savedAt, ...parsed } = JSON.parse(saved) as Weather & { savedAt: number; levels?: 1 };
    // levels: 등급 번호를 가려 담은 것(kma-level). 그 전에 담은 것은 새로 받는다.
    if (!parsed.levels) return null;
    delete parsed.levels;
    return Date.now() - savedAt < CACHE_MS && Array.isArray(parsed.hours) && parsed.provider ? parsed : null;
  } catch {
    return null;
  }
}

/** 오래되어 쓰지 않는 캐시라도, 마지막으로 받은 예보의 시각(fetchedAt). 못 받을 때 "마지막 자료 14:00" 에 쓴다. 없으면 null. */
export function lastWeatherAt(key: string): number | null {
  try {
    const saved = window.sessionStorage.getItem(CACHE_PREFIX + key);
    const at = saved ? (JSON.parse(saved) as { fetchedAt?: unknown }).fetchedAt : null;
    return typeof at === "number" && Number.isFinite(at) ? at : null;
  } catch {
    return null;
  }
}

function writeCache(weather: Weather) {
  // 기상청 파일의 fetchedAt 은 빌드 때 시각이라, 캐시가 신선한지는 브라우저가 저장한 시각(savedAt)으로 본다.
  try { window.sessionStorage.setItem(CACHE_PREFIX + weather.key, JSON.stringify({ ...weather, levels: 1, savedAt: Date.now() })); } catch { /* 저장 공간이 막혀 있어도 화면은 그대로 쓴다 */ }
}

async function getJson(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(`weather HTTP ${response.status}`);
  return response.json();
}

/** 고른 동네의 오늘·내일·모레 시간별 날씨. 예보 파일이 없으면 WeatherUnavailableError("날씨 준비 중"), 그 밖의 실패는 예외("날씨를 불러오지 못했어요"). */
export async function fetchWeather(point: WeatherPoint): Promise<Weather> {
  const cached = readCache(point.key);
  if (cached) return cached;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let weather: Weather;
    try {
      const file = await fetchKmaForecast(point.lat, point.lng, controller.signal);
      // 기상청 파일은 빌드 때 받은 것이라, 받은 시각은 파일의 시각을 쓴다(화면의 "○시 ○분 받음").
      weather = { key: point.key, fetchedAt: file.fetchedAt, hours: file.hours, provider: KMA_PROVIDER };
    } catch (error) {
      if (!(error instanceof WeatherUnavailableError) || !loadDevFallback) throw error;
      const { OPEN_METEO_PROVIDER, fetchOpenMeteoHours } = await loadDevFallback();
      const hours = await fetchOpenMeteoHours(point.lat, point.lng, getJson, controller.signal);
      weather = { key: point.key, fetchedAt: Date.now(), hours, provider: OPEN_METEO_PROVIDER };
    }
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
