// 개발용 대체 제공처: Open-Meteo. 무료판은 비상업용이라 운영 빌드에서는 절대 부르지 않는다(lib/weather.ts 의 WEATHER_DEV_FALLBACK).
// 켜는 법(개발 서버만): NEXT_PUBLIC_WEATHER_DEV_FALLBACK=open-meteo npm run dev
import type { HourWeather } from "../score";

export const OPEN_METEO_PROVIDER = { name: "Open-Meteo(개발용)", credit: "Open-Meteo(개발용)", url: "https://open-meteo.com/", licence: "CC BY 4.0" } as const;

type ForecastJson = {
  hourly: { time: string[]; temperature_2m: number[]; apparent_temperature: number[]; relative_humidity_2m: number[]; dew_point_2m: number[]; precipitation_probability: (number | null)[]; precipitation: (number | null)[]; snowfall?: (number | null)[]; wind_speed_10m: number[]; uv_index: (number | null)[]; weather_code: number[] };
  daily: { sunrise: string[]; sunset: string[] };
};
type AirJson = { hourly: { time: string[]; pm2_5: (number | null)[] } };

export async function fetchOpenMeteoHours(lat: number, lng: number, getJson: (url: string, signal: AbortSignal) => Promise<unknown>, signal: AbortSignal): Promise<HourWeather[]> {
  const place = `latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}&timezone=Asia%2FSeoul&forecast_days=3`;
  const [forecast, air] = await Promise.all([
    getJson(`https://api.open-meteo.com/v1/forecast?${place}&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,snowfall,wind_speed_10m,uv_index,weather_code&daily=sunrise,sunset&wind_speed_unit=ms`, signal) as Promise<ForecastJson>,
    // 공기 자료는 없어도 점수를 낼 수 있으므로 실패해도 넘어간다.
    (getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${place}&hourly=pm2_5`, signal) as Promise<AirJson>).catch(() => null),
  ]);
  const pmAt = new Map<string, number | null>();
  air?.hourly.time.forEach((time, index) => pmAt.set(time, air.hourly.pm2_5[index] ?? null));
  const sun = new Map(forecast.daily.sunrise.map((rise, index) => [rise.slice(0, 10), [rise, forecast.daily.sunset[index]] as const]));
  const h = forecast.hourly;
  return h.time.map((time, index) => {
    const [rise, set] = sun.get(time.slice(0, 10)) ?? ["", ""];
    return {
      time, hour: Number(time.slice(11, 13)),
      temp: h.temperature_2m[index], feel: h.apparent_temperature[index], humidity: h.relative_humidity_2m[index], dew: h.dew_point_2m[index],
      pop: h.precipitation_probability[index] ?? 0, rain: h.precipitation[index] ?? 0, ...((h.snowfall?.[index] ?? 0) > 0 ? { snow: h.snowfall![index]! } : {}), wind: h.wind_speed_10m[index], uv: h.uv_index[index] ?? 0,
      code: h.weather_code[index], pm25: pmAt.get(time) ?? null,
      light: rise && set ? time >= rise.slice(0, 16) && time <= set.slice(0, 16) : true,
    };
  });
}
