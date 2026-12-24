// 기상청 단기예보(빌드 때 받은 정적 파일)를 읽는다. 브라우저는 기상청을 직접 부르지 않는다(열쇠를 내보내지 않는다).
// 파일은 scripts/kma-forecast.mjs 가 public/weather-data/kma/<nx>-<ny>.json 으로 만든다. 없으면(404) "준비 중".
import type { HourWeather } from "../score";
import { kmaForecastPath, toKmaGrid } from "./kma-grid";
import { fillLevels } from "./kma-level";

export const KMA_PROVIDER = { name: "기상청", credit: "기상청 자료", url: "https://www.weather.go.kr/", licence: "공공누리 제1유형" } as const;

export type KmaForecastFile = { v: 1; provider: "kma"; base: string; fetchedAt: number; grid: { nx: number; ny: number }; hours: HourWeather[] };

/** 아직 예보 파일이 없음(키 연결 전, 또는 그 격자 파일 없음). 화면은 오류 대신 "날씨 준비 중"을 보여 준다. */
export class WeatherUnavailableError extends Error {
  constructor() {
    super("weather unavailable");
    this.name = "WeatherUnavailableError";
  }
}

export function isKmaForecastFile(value: unknown): value is KmaForecastFile {
  const doc = value as Partial<KmaForecastFile> | null;
  return Boolean(doc && doc.v === 1 && doc.provider === "kma" && Array.isArray(doc.hours) && doc.hours.length > 0 && typeof doc.fetchedAt === "number");
}

export async function fetchKmaForecast(lat: number, lng: number, signal: AbortSignal): Promise<KmaForecastFile> {
  const response = await fetch(kmaForecastPath(toKmaGrid(lat, lng)), { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  if (response.status === 404) throw new WeatherUnavailableError();
  if (!response.ok) throw new Error(`weather HTTP ${response.status}`);
  const doc: unknown = await response.json();
  if (!isKmaForecastFile(doc)) throw new Error("weather file shape");
  return { ...doc, hours: fillLevels(doc.base, doc.hours) };
}
