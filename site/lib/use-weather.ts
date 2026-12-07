"use client";
// 고른 동네의 날씨와 러닝 점수를 불러오는 훅. 실패하면 status "error" (화면은 조용한 안내와 "다시 시도"만 보여 준다).
// 기상청 예보 파일이 아직 없으면 status "error" + pending: true → 화면은 "날씨 준비 중"(다시 시도 없음). 문구는 weatherFailText 로 고른다.
import { useCallback, useEffect, useState } from "react";
import { NATION_KEY, type Region } from "@/data/regions";
import { todayView, type TodayView } from "./score";
import { WeatherUnavailableError, fetchWeather, koreaHourNow, lastWeatherAt } from "./weather";

/** 못 받았을 때 lastAt = 이 브라우저가 마지막으로 받은 예보 시각(없으면 null). */
type Settled = { status: "error"; pending: boolean; lastAt: number | null } | { status: "ready"; view: TodayView; fetchedAt: number };
export type WeatherState = ({ status: "loading" } | Settled) & { retry: () => void };

export const WEATHER_PENDING_TEXT = "날씨 준비 중";

/** 실패 문구: 예보가 아직 준비 전이면 "날씨 준비 중", 그 밖의 실패면 넘겨준 문구. */
export const weatherFailText = (state: WeatherState, failed: string) => (state.status === "error" && state.pending ? WEATHER_PENDING_TEXT : failed);

/** "마지막 자료 14:00"(한국 시각). 받은 적이 없으면 null. */
export function weatherLastText(state: WeatherState) {
  if (state.status !== "error" || state.lastAt == null) return null;
  const at = new Date(state.lastAt + 9 * 3_600_000);
  return `마지막 자료 ${String(at.getUTCHours()).padStart(2, "0")}:${String(at.getUTCMinutes()).padStart(2, "0")}`;
}

export function useWeather(region: Region): WeatherState {
  const [result, setResult] = useState<{ key: string; attempt: number; state: Settled } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const nation = region.key === NATION_KEY;
  useEffect(() => {
    // 동네를 안 골랐으면("전국") 날씨를 부르지 않는다 — 화면은 "동네 고르기".
    if (nation) return;
    let alive = true;
    fetchWeather({ key: region.key, lat: region.lat, lng: region.lng })
      .then((weather) => {
        if (!alive) return;
        const view = todayView(weather.hours, koreaHourNow());
        setResult({ key: region.key, attempt, state: view ? { status: "ready", view, fetchedAt: weather.fetchedAt } : { status: "error", pending: false, lastAt: lastWeatherAt(region.key) } });
      })
      .catch((error: unknown) => { if (alive) setResult({ key: region.key, attempt, state: { status: "error", pending: error instanceof WeatherUnavailableError, lastAt: lastWeatherAt(region.key) } }); });
    return () => { alive = false; };
  }, [nation, region.key, region.lat, region.lng, attempt]);

  if (result?.key === region.key && result.attempt === attempt) return { ...result.state, retry };
  return { status: "loading", retry };
}
