"use client";
// 출발 시각 예보 한 줄(MASTER_PLAN §15-18): 대회 10일 전부터 "비 40% · 1mm 미만 · 3°". 대회 상세 머리와 대회 목록 오른쪽 칸이 같이 쓴다.
// 자료는 빌드 때 받은 기상청 단기예보 정적 파일(lib/weather/kma). 단기예보는 약 3일 뒤까지라 그 전에는 "대회 3일 전부터"로 둔다.
import { useEffect, useState } from "react";
import { IconRain } from "@/components/icons";
import { daysUntil } from "@/lib/dates";
import { fetchKmaForecast, type KmaForecastFile } from "@/lib/weather/kma";
import { rainShort } from "@/lib/weather/rain-text";
import { useToday } from "@/lib/use-today";

/** 대회 며칠 전부터 예보 줄을 보이나. */
export const FORECAST_DAYS = 10;

type Where = { date: string | null; startTime?: string | null; lat: number; lng: number };
type Forecast = { state: "loading" } | { state: "ready"; text: string } | { state: "later" } | { state: "none" };

// 같은 격자 파일은 한 번만 받는다(목록에서 대회를 바꿔 골라도).
const files = new Map<string, Promise<KmaForecastFile | null>>();
function forecastFile(lat: number, lng: number) {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  if (!files.has(key)) files.set(key, fetchKmaForecast(lat, lng, new AbortController().signal).catch(() => null));
  return files.get(key)!;
}

const startHour = (time?: string | null) => (time ? Number(time.slice(0, 2)) : 8);
const hourName = (hour: number) => `${hour < 12 ? "오전" : "오후"} ${hour % 12 === 0 ? 12 : hour % 12}시`;

function useStartForecast(race: Where): { on: boolean; hour: number; forecast: Forecast } {
  const today = useToday();
  const left = race.date ? daysUntil(race.date, today) : -1;
  const on = left >= 0 && left <= FORECAST_DAYS;
  const hour = startHour(race.startTime);
  const [result, setResult] = useState<{ key: string; forecast: Forecast } | null>(null);
  const key = `${race.date}|${hour}|${race.lat}|${race.lng}`;
  useEffect(() => {
    if (!on || !race.date) return;
    let live = true;
    const at = `${race.date}T${String(hour).padStart(2, "0")}:00`;
    forecastFile(race.lat, race.lng).then((file) => {
      if (!live) return;
      if (!file) { setResult({ key, forecast: { state: "none" } }); return; }
      const cell = file.hours.find((item) => item.time === at);
      setResult({ key, forecast: cell ? { state: "ready", text: `${rainShort(cell.pop, cell.rain, cell.snow)} · ${Math.round(cell.temp)}°` } : { state: "later" } });
    });
    return () => { live = false; };
  }, [on, key, race.date, race.lat, race.lng, hour]);
  return { on, hour, forecast: result?.key === key ? result.forecast : { state: "loading" } };
}

/** "출발 시각 예보 · 오전 8시 · 비 40% · 1mm 미만 · 3°". 대회가 10일 넘게 남았거나 끝났으면 그리지 않는다. */
export function StartForecast({ race, className }: { race: Where; className?: string }) {
  const { on, hour, forecast } = useStartForecast(race);
  if (!on) return null;
  const value = forecast.state === "ready" ? forecast.text : forecast.state === "later" ? "대회 3일 전부터" : forecast.state === "none" ? "준비 중" : "불러오는 중";
  return (
    <p className={className} data-state={forecast.state}>
      <IconRain size={16} />
      <span className="fc-label">출발 시각 예보</span>
      <span className="fc-hour">{hourName(hour)}{race.startTime ? "" : " 가정"}</span>
      <b className="fc-value">{value}</b>
    </p>
  );
}
