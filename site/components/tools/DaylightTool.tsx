"use client";
// 해 지기 전에(⑱-9 입문): 동네(고른 동네, 없으면 서울) + 달릴 시간 + 날짜 → 해 뜸 · 해 짐 하늘 띠 + "몇 시까지 출발".
// 해 시각은 NOAA 식(브라우저 안 계산). 동네 좌표는 시 · 군 · 구청 근처 대략값(data/regions).
import { useEffect, useState } from "react";
import { SIDO, NATION_KEY } from "@/data/regions";
import { RENDER_DAY } from "@/lib/render-day";
import { useRegion } from "@/lib/region-store";
import { daylight } from "@/lib/tools-engine/intro";
import { ChipRadio, ErrorLine, clock, todayIso } from "./engine-parts";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { m: "30", d: "" };
const SHARE = ["m"] as const;

export function DaylightTool() {
  const { values, set, shareUrl } = useEngineState("daylight", DEFAULTS, SHARE);
  const region = useRegion();
  const place = region.key === NATION_KEY ? { label: "서울", lat: SIDO[0].lat, lng: SIDO[0].lng } : region;
  const [today, setToday] = useState(RENDER_DAY);
  useEffect(() => setToday(todayIso()), []);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(values.d) ? values.d : today;
  const made = daylight(date, place.lat, place.lng, Number(values.m));
  const x = (min: number) => 8 + (Math.min(1440, Math.max(0, min)) / 1440) * 304;
  return (
    <ToolCard
      title="해 지기 전에"
      share={shareUrl}
      inputs={<>
        <ChipRadio label="달릴 시간" options={["20", "30", "40", "60"].map((m) => ({ value: m, label: `${m}분` }))} value={values.m} onChange={(m) => set({ m })} />
        <div className="te-time tl-field">
          <label className="tl-label" htmlFor="te-day">날짜</label>
          <input id="te-day" type="date" value={date} onChange={(event) => set({ d: event.target.value })} />
        </div>
      </>}
      result={made.ok ? <>
        <Big label={`${place.label} · ${date.slice(5).replace("-", "/")}`} value={clock(made.startBy)} unit="까지 출발" sub={<span className="te-row"><span className="te-tag">해 뜸 {clock(made.rise)}</span><span className="te-tag">해 짐 {clock(made.set)}</span></span>} />
        <svg className="te-pic" viewBox="0 0 320 48" role="img" aria-label={`밝은 때 ${clock(made.rise)}~${clock(made.set)}`} width="320" height="48">
          <rect x="8" y="12" width="304" height="24" rx="12" fill="var(--c-inverse)" />
          <rect x={x(made.rise)} y="12" width={x(made.set) - x(made.rise)} height="24" fill="var(--c-accent-tint)" />
          <rect x={x(made.startBy)} y="12" width={x(made.set) - x(made.startBy)} height="24" fill="var(--c-accent-strong)" />
        </svg>
      </> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
