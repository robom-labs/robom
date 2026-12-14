"use client";
// 러닝화 주행거리(⑱-9 공통): 지금까지 km + 한 주 km → 800km 까지 남은 거리 · 몇 주(닳아 가는 띠).
import { shoeLife } from "@/lib/tools-engine/more";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { km: "300", wk: "20" };
const SHARE = ["km", "wk"] as const;

export function ShoesTool() {
  const { values, set, shareUrl } = useEngineState("shoes", DEFAULTS, SHARE);
  const made = shoeLife(Number(values.km), Number(values.wk));
  return (
    <ToolCard
      title="러닝화 주행거리"
      share={shareUrl}
      inputs={<>
        <NumberField label="지금까지" unit="km" decimal value={values.km} onChange={(km) => set({ km })} />
        <NumberField label="한 주에" unit="km" decimal value={values.wk} onChange={(wk) => set({ wk })} />
      </>}
      result={made.ok ? <>
        <Big label="남은 거리" value={made.leftKm} unit="km" sub={<span className="te-row"><span className="te-tag" data-tone={made.state === "괜찮음" ? "good" : "bad"}>{made.state}</span>{made.weeks != null && <span className="te-tag">{made.weeks}주쯤</span>}</span>} />
        <svg className="te-pic" viewBox="0 0 320 24" role="img" aria-label={`800km 가운데 ${Math.round(made.ratio * 100)}%`} width="320" height="24">
          <rect x="0" y="4" width="320" height="16" rx="8" fill="var(--c-line)" />
          <rect x="0" y="4" width={320 * made.ratio} height="16" rx="8" fill={made.state === "괜찮음" ? "var(--c-accent-strong)" : "var(--c-bad)"} />
          <rect x="239" y="0" width="2" height="24" fill="var(--c-text)" />
        </svg>
      </> : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
