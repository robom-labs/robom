"use client";
// 지난 5년 같은 날 날씨 = 해마다 날씨 그림 카드 5장(v2 5 대회 2차 · 2-1 "5년 날씨 새 모양").
// 카드 = 하늘 그림 + 출발 기온 큰 숫자 + 바람(비 온 해는 비 양, 카드 바탕 파랑). 표·차트 없음.
// 시간별 숫자는 카드를 눌렀을 때만 카드 줄 아래에 한 줄(출발 1시간 전부터 4시간 뒤).
import { useId, useState } from "react";
import type { RaceWeatherSky } from "@/lib/weather/race-weather";

export type WxCard = {
  year: number;
  sky: RaceWeatherSky | null;
  wet: boolean;
  rain: number;
  temp: number | null;
  wind: number | null;
  hours: { hour: number; temp: number | null; rain: number | null }[];
};

const deg = (value: number | null) => (value == null ? "–" : `${Math.round(value)}°`);
const mm = (value: number) => (value < 1 ? "<1mm" : `${Math.round(value)}mm`);

/** 하늘 그림 종류: 비·눈은 그대로, 무인 관측소라 구름 양을 모르면(sky null) 비 없음 그림(맑음이라고 지어내지 않음). */
function skyKind(card: WxCard): "sun" | "cloud" | "over" | "rain" | "snow" | "dry" {
  if (card.sky === "눈") return "snow";
  if (card.sky === "비" || card.wet) return "rain";
  if (card.sky === "맑음") return "sun";
  if (card.sky === "구름") return "cloud";
  if (card.sky === "흐림") return "over";
  return "dry";
}

const SKY_NAME = { sun: "맑음", cloud: "구름 조금", over: "흐림", rain: "비", snow: "눈", dry: "비 없음" } as const;

function SkyArt({ kind }: { kind: ReturnType<typeof skyKind> }) {
  const sun = <g className="wx-sun"><circle cx="20" cy="17" r="7" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M20 5.5v3" transform={`rotate(${a} 20 17)`} />)}</g>;
  const cloud = (x = 0, y = 0, cls = "wx-cloud") => <path className={cls} transform={`translate(${x} ${y})`} d="M14 33h20a6.5 6.5 0 0 0 .6-13 9 9 0 0 0-17.2 2.4A5.3 5.3 0 0 0 14 33z" />;
  return (
    <svg className="rd-wxc-art" viewBox="0 0 48 44" aria-hidden="true" focusable="false">
      {kind === "sun" && sun}
      {kind === "cloud" && <>{sun}{cloud(4, 4)}</>}
      {kind === "over" && <>{cloud(-6, -2, "wx-cloud wx-cloud--back")}{cloud(2, 2, "wx-cloud wx-cloud--dark")}</>}
      {kind === "rain" && <>{cloud(0, -4, "wx-cloud wx-cloud--dark")}{[16, 24, 32].map((x) => <path key={x} className="wx-drop" d={`M${x} 33l-2 6`} />)}</>}
      {kind === "snow" && <>{cloud(0, -4, "wx-cloud")}{[16, 24, 32].map((x) => <circle key={x} className="wx-flake" cx={x - 1} cy="37" r="1.8" />)}</>}
      {kind === "dry" && <>{cloud(0, -2, "wx-cloud wx-cloud--line")}</>}
    </svg>
  );
}

function WindArt() {
  return <svg className="rd-wxc-flag" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 2v12M3 3h8l-2 2.5L11 8H3" /></svg>;
}

export function WeatherCards({ cards, start }: { cards: WxCard[]; start: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  const shown = cards.find((card) => card.year === open) ?? null;
  return (
    <div className="rd-wxc">
      <ul className="rd-wxc-row">
        {cards.map((card) => {
          const kind = skyKind(card);
          const on = open === card.year;
          return (
            <li key={card.year}>
              <button
                type="button"
                className="rd-wxc-card"
                data-wet={card.wet || undefined}
                aria-expanded={on}
                aria-controls={`${id}-h`}
                aria-label={`${card.year}년 ${SKY_NAME[kind]} · 출발 ${deg(card.temp)}${card.wet ? ` · 비 ${mm(card.rain)}` : card.wind != null ? ` · 바람 ${Math.round(card.wind)}m/s` : ""} · 시간별 ${on ? "닫기" : "보기"}`}
                onClick={() => setOpen(on ? null : card.year)}
              >
                <SkyArt kind={kind} />
                <small className="rd-wxc-y num">{card.year}</small>
                <b className="rd-wxc-t num">{deg(card.temp)}</b>
                <span className="rd-wxc-w">
                  {card.wet ? <><i className="rd-wxc-dropic" aria-hidden="true" />{mm(card.rain)}</> : card.wind != null ? <><WindArt />{Math.round(card.wind)}m/s</> : "–"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div id={`${id}-h`} className="rd-wxc-hours" hidden={!shown}>
        {shown && (
          <ol aria-label={`${shown.year}년 시간별 기온`}>
            {shown.hours.map((cell) => (
              <li key={cell.hour} data-start={cell.hour === start || undefined} data-wet={(cell.rain ?? 0) > 0 || undefined}>
                <small>{cell.hour}시</small>
                <b className="num">{deg(cell.temp)}</b>
                {(cell.rain ?? 0) > 0 && <em className="num">{cell.rain}mm</em>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
