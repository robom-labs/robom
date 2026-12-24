"use client";
// 출발 시각 예보 한 줄(MASTER_PLAN §15-18): 대회 10일 전부터 "비 40% · 1mm 미만 · 3°". 대회 상세 머리와 대회 목록 오른쪽 칸이 같이 쓴다.
// 자료는 빌드 때 받은 기상청 정적 파일: 3일 안은 단기예보(lib/weather/kma, "비 40% · 1mm 미만"),
// 4~10일 뒤는 중기예보(lib/weather/kma-mid, 양 없음 → "비 60%" + 작은 "양은 3일 전부터", rainForDay). 둘 다 없으면 "대회 3일 전부터".
import { useEffect, useState } from "react";
import { IconRain } from "@/components/icons";
import { daysUntil } from "@/lib/dates";
import { fetchKmaForecast, type KmaForecastFile } from "@/lib/weather/kma";
import { fetchKmaMid, midPopOn, midRegId } from "@/lib/weather/kma-mid";
import { rainForDay } from "@/lib/weather/rain-text";
import { useToday } from "@/lib/use-today";

/** 대회 며칠 전부터 예보 줄을 보이나. */
export const FORECAST_DAYS = 10;

type Where = { date: string | null; startTime?: string | null; lat: number; lng: number; sido?: string | null; city?: string | null };
type Forecast = { state: "loading" } | { state: "ready"; text: string; note?: string | null } | { state: "later" } | { state: "none" };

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
  const key = `${race.date}|${hour}|${race.lat}|${race.lng}|${race.sido ?? ""}|${race.city ?? ""}`;
  useEffect(() => {
    if (!on || !race.date) return;
    let live = true;
    const at = `${race.date}T${String(hour).padStart(2, "0")}:00`;
    const regId = race.sido ? midRegId(race.sido, race.city) : null;
    const date = race.date;
    void (async () => {
      const file = await forecastFile(race.lat, race.lng);
      const cell = file?.hours.find((item) => item.time === at);
      if (cell) {
        const line = rainForDay(cell.pop, cell.rain, left, cell.snow, cell.grade);
        if (live) setResult({ key, forecast: { state: "ready", text: `${line.text} · ${Math.round(cell.temp)}°`, note: line.note } });
        return;
      }
      // 단기예보 밖(4~10일 뒤): 중기예보 하루 확률만
      const mid = regId ? await fetchKmaMid(regId) : null;
      const pop = mid ? midPopOn(mid, date) : null;
      if (!live) return;
      if (pop != null) { const line = rainForDay(pop, null, left); setResult({ key, forecast: { state: "ready", text: line.text, note: line.note } }); return; }
      setResult({ key, forecast: file || mid ? { state: "later" } : { state: "none" } });
    })();
    return () => { live = false; };
  }, [on, key, race.date, race.lat, race.lng, race.sido, race.city, hour, left]);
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
      {forecast.state === "ready" && forecast.note && <small className="fc-note">{forecast.note}</small>}
    </p>
  );
}
