"use client";
// 고른 동네의 날씨와 러닝 점수를 불러오는 훅. 실패하면 status "error" (화면은 조용한 안내와 "다시 시도"만 보여 준다).
import { useCallback, useEffect, useState } from "react";
import type { Region } from "@/data/regions";
import { todayView, type TodayView } from "./score";
import { fetchWeather, koreaHourNow } from "./weather";

export type WeatherState = ({ status: "loading" } | { status: "error" } | { status: "ready"; view: TodayView; fetchedAt: number }) & { retry: () => void };

export function useWeather(region: Region): WeatherState {
  const [result, setResult] = useState<{ key: string; attempt: number; state: { status: "error" } | { status: "ready"; view: TodayView; fetchedAt: number } } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let alive = true;
    fetchWeather({ key: region.key, lat: region.lat, lng: region.lng })
      .then((weather) => {
        if (!alive) return;
        const view = todayView(weather.hours, koreaHourNow());
        setResult({ key: region.key, attempt, state: view ? { status: "ready", view, fetchedAt: weather.fetchedAt } : { status: "error" } });
      })
      .catch(() => { if (alive) setResult({ key: region.key, attempt, state: { status: "error" } }); });
    return () => { alive = false; };
  }, [region.key, region.lat, region.lng, attempt]);

  if (result?.key === region.key && result.attempt === attempt) return { ...result.state, retry };
  return { status: "loading", retry };
}
