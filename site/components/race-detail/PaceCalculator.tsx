"use client";
// 목표·구간 페이스 계산기: 종목과 목표 기록을 고르면 평균 페이스와 구간마다 지나는 시각을 보여 준다.
// 높이 자료가 없으니 오르막 보정 없이 고른 페이스로 계산한다(지어낸 보정 숫자를 넣지 않는다).
import { useId, useState } from "react";
import type { PaceDistance } from "./pace";

/** 거리마다 흔히 잡는 목표(초). */
function presetsFor(km: number) {
  if (km > 42 && km < 42.3) return [3.5, 4, 4.5, 5].map((h) => h * 3600);
  if (km > 21 && km < 21.2) return [6300, 6900, 7200, 8100];
  if (km === 10) return [2700, 3000, 3300, 3600];
  if (km === 5) return [1320, 1500, 1680, 1800];
  // 그 밖의 거리: km 당 5:30 · 6:00 · 6:30 · 7:00 을 분 단위로 맞춘다.
  return [330, 360, 390, 420].map((pace) => Math.round((pace * km) / 60) * 60);
}

const pad = (value: number) => String(value).padStart(2, "0");
export function clock(seconds: number) {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
const kmText = (km: number) => (Number.isInteger(km) ? `${km}` : km.toFixed(km > 42 && km < 42.3 ? 3 : 1).replace(/0+$/, ""));

/** 구간 간격: 5km 이하는 1km, 풀까지는 5km, 그보다 길면 10km. */
function splitsOf(km: number, total: number) {
  const step = km <= 5 ? 1 : km <= 42.2 ? 5 : 10;
  const rows: { from: number; to: number; at: number }[] = [];
  for (let from = 0; from < km - 0.001; from += step) {
    const to = Math.min(from + step, km);
    rows.push({ from, to, at: (total * to) / km });
  }
  return rows;
}

export function PaceCalculator({ distances }: { distances: readonly PaceDistance[] }) {
  const id = useId();
  const [pick, setPick] = useState(0);
  const dist = distances[Math.min(pick, distances.length - 1)];
  const presets = presetsFor(dist.km);
  const [goal, setGoal] = useState<number>(presets[1]);
  const [h, m, s] = [Math.floor(goal / 3600), Math.floor((goal % 3600) / 60), goal % 60];

  const chooseDistance = (index: number) => {
    setPick(index);
    setGoal(presetsFor(distances[index].km)[1]);
  };
  const setPart = (part: "h" | "m" | "s", raw: string) => {
    const value = Math.max(0, Math.min(part === "h" ? 30 : 59, Math.floor(Number(raw) || 0)));
    const next = { h, m, s, [part]: value };
    setGoal(next.h * 3600 + next.m * 60 + next.s);
  };
  const pace = goal > 0 ? goal / dist.km : 0;
  const splits = goal > 0 ? splitsOf(dist.km, goal) : [];

  return (
    <div className="rd-pace">
      {distances.length > 1 && (
        <div className="ui-seg rd-pace-seg" role="group" aria-label="종목">
          {distances.map((item, index) => (
            <button key={item.label} type="button" aria-pressed={index === pick} onClick={() => chooseDistance(index)}>{item.label}</button>
          ))}
        </div>
      )}
      <div className="rd-pace-presets" role="group" aria-label="자주 고르는 목표">
        {presets.map((value) => (
          <button key={value} type="button" className="rd-pace-chip num" aria-pressed={value === goal} onClick={() => setGoal(value)}>{(value >= 3600 ? clock(value).replace(/:00$/, "") : clock(value))}</button>
        ))}
      </div>
      <fieldset className="rd-pace-input">
        <legend>목표 기록 <small>{dist.label} · {kmText(dist.km)}km</small></legend>
        <label htmlFor={`${id}-h`}><input id={`${id}-h`} className="ui-input num" type="number" inputMode="numeric" min={0} max={30} value={h} onChange={(event) => setPart("h", event.target.value)} /><span>시간</span></label>
        <label htmlFor={`${id}-m`}><input id={`${id}-m`} className="ui-input num" type="number" inputMode="numeric" min={0} max={59} value={m} onChange={(event) => setPart("m", event.target.value)} /><span>분</span></label>
        <label htmlFor={`${id}-s`}><input id={`${id}-s`} className="ui-input num" type="number" inputMode="numeric" min={0} max={59} value={s} onChange={(event) => setPart("s", event.target.value)} /><span>초</span></label>
      </fieldset>
      {goal > 0 ? (
        <>
          <div className="rd-pace-result" aria-live="polite">
            <p><small>목표 기록</small><b className="num">{clock(goal)}</b></p>
            <p><small>평균 페이스</small><b className="num rd-pace-pace">{clock(pace)}<em>/km</em></b></p>
          </div>
          <div className="rd-pace-table" tabIndex={0} role="region" aria-label={`${dist.label} 구간별 통과 시각`}>
            <table className="ui-table">
              <caption className="sr-only">{dist.label} 목표 {clock(goal)} 구간별 통과 시각</caption>
              <thead><tr><th scope="col">구간</th><th scope="col" className="r">페이스</th><th scope="col" className="r">통과</th></tr></thead>
              <tbody>
                {splits.map((row) => (
                  <tr key={row.from}>
                    <td>{kmText(row.from)}~{kmText(row.to)}km</td>
                    <td className="r"><span className="num">{clock(pace)}</span></td>
                    <td className="r"><b className="num">{clock(row.at)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="rd-pace-empty">목표 기록을 넣어 주세요</p>
      )}
    </div>
  );
}
