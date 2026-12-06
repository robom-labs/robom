"use client";
// 고른 동네의 날씨와 러닝 점수를 불러오는 훅. 실패하면 status "error" (화면은 조용한 안내만 보여 준다).
import { useEffect, useState } from "react";
import type { Region } from "@/data/regions";
import { todayView, type TodayView } from "./score";
import { fetchWeather, koreaHourNow } from "./weather";

export type WeatherState = { status: "loading" } | { status: "error" } | { status: "ready"; view: TodayView };

export function useWeather(region: Region): WeatherState {
  const [result, setResult] = useState<{ key: string; state: WeatherState } | null>(null);

  useEffect(() => {
    let alive = true;
    fetchWeather({ key: region.key, lat: region.lat, lng: region.lng })
      .then((weather) => {
        if (!alive) return;
        const view = todayView(weather.hours, koreaHourNow());
        setResult({ key: region.key, state: view ? { status: "ready", view } : { status: "error" } });
      })
      .catch(() => { if (alive) setResult({ key: region.key, state: { status: "error" } }); });
    return () => { alive = false; };
  }, [region.key, region.lat, region.lng]);

  return result?.key === region.key ? result.state : { status: "loading" };
}
