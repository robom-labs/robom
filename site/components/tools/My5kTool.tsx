"use client";
// 내 속도로 5K는(⑱-9 입문): 1km 시간 또는 러닝머신 속도 → 3K · 5K · 10K 걸리는 시간.
import { myRaceTimes } from "@/lib/tools-engine/intro";
import { ErrorLine, dur } from "./engine-parts";
import { Choice, NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { m: "pace", p: "7.5", v: "8" };
const SHARE = ["m", "p", "v"] as const;

export function My5kTool() {
  const { values, set, shareUrl } = useEngineState("my-5k", DEFAULTS, SHARE);
  const byKmh = values.m === "kmh";
  const kmh = Number(values.v);
  const pace = byKmh ? (kmh > 0 ? 3600 / kmh : Number.NaN) : Number(values.p) * 60;
  const made = myRaceTimes(pace);
  const error = made.ok ? undefined : byKmh ? "속도는 3~20km/h" : made.error;
  return (
    <ToolCard
      title="내 속도로 5K는"
      share={shareUrl}
      inputs={<>
        <Choice label="넣는 것" options={[{ value: "pace", label: "1km 시간" }, { value: "kmh", label: "러닝머신 km/h" }]} value={byKmh ? "kmh" : "pace"} onChange={(m) => set({ m })} />
        {byKmh
          ? <NumberField label="러닝머신 속도" unit="km/h" decimal value={values.v} onChange={(v) => set({ v })} error={error} />
          : <NumberField label="1km 시간" hint="7.5 → 7분 30초" unit="분" decimal value={values.p} onChange={(p) => set({ p })} error={error} />}
      </>}
      result={made.ok ? <Big label="5K" value={dur(made.rows[1].sec)} sub={<span className="tl-num">1km {dur(pace)}</span>} /> : <ErrorLine>{error}</ErrorLine>}
      extra={made.ok && (
        <ul className="te-cards" aria-label="거리별 시간">
          {made.rows.map((row) => <li key={row.km} className="te-card" data-on={row.km === 5 ? "" : undefined}><small>{row.km}K</small><b>{dur(row.sec)}</b></li>)}
        </ul>
      )}
    />
  );
}
