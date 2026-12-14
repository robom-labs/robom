"use client";
// 응원 시각표(⑱-9 공통): 출발 시각 + 거리 + 예상 기록 → 5km마다 지나는 시각 카드 → [공유].
import { cheerTimes } from "@/lib/tools-engine/more";
import { ClockField, ErrorLine, clock, minOf } from "./engine-parts";
import { NumberField, TimeField } from "./fields";
import { ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { at: "08:00", km: "42.195", t: "16200" };
const SHARE = ["at", "km", "t"] as const;

export function CheerTool() {
  const { values, set, shareUrl } = useEngineState("cheer", DEFAULTS, SHARE);
  const start = minOf(values.at);
  const made = cheerTimes(start ?? Number.NaN, Number(values.km), values.t === "" ? Number.NaN : Number(values.t));
  return (
    <ToolCard
      title="응원 시각표"
      share={shareUrl}
      inputs={<>
        <ClockField label="출발 시각" value={values.at} onChange={(at) => set({ at })} error={start === null ? "출발 시각을 넣어 주세요" : undefined} />
        <NumberField label="거리" hint="하프 21.0975 · 풀 42.195" unit="km" decimal value={values.km} onChange={(km) => set({ km })} />
        <TimeField label="예상 기록" sec={values.t === "" ? null : Number(values.t)} onChange={(sec) => set({ t: sec == null ? "" : String(sec) })} />
      </>}
      result={made.ok ? (
        <ul className="te-cards" aria-label="지나는 시각">
          {made.points.map((point, i) => <li key={point.km} className="te-card" data-on={i === made.points.length - 1 ? "" : undefined}><small>{i === made.points.length - 1 ? "결승" : `${point.km}km`}</small><b>{clock(point.at)}</b></li>)}
        </ul>
      ) : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
