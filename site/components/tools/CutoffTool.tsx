"use client";
// 제한시간 체크(⑱-9 공통): 거리 + 내 페이스 + 제한시간 → 완주 예상 · 남는 시간 · 필요한 페이스.
import { cutoffCheck } from "@/lib/tools-engine/race";
import { ErrorLine, dur } from "./engine-parts";
import { NumberField, PaceField, TimeField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { km: "21.0975", p: "390", lim: "9000" };
const SHARE = ["km", "p", "lim"] as const;
const n = (text: string) => (text === "" ? null : Number(text));

export function CutoffTool() {
  const { values, set, shareUrl } = useEngineState("cutoff", DEFAULTS, SHARE);
  const made = cutoffCheck(Number(values.km), n(values.p) ?? Number.NaN, n(values.lim) ?? Number.NaN);
  return (
    <ToolCard
      title="제한시간 체크"
      share={shareUrl}
      inputs={<>
        <NumberField label="거리" hint="하프 21.0975 · 풀 42.195" unit="km" decimal value={values.km} onChange={(km) => set({ km })} />
        <PaceField label="내 페이스" secPerKm={n(values.p)} onChange={(sec) => set({ p: sec == null ? "" : String(Math.round(sec)) })} />
        <TimeField label="제한시간" sec={n(values.lim)} onChange={(sec) => set({ lim: sec == null ? "" : String(sec) })} />
      </>}
      result={made.ok
        ? <Big label={made.pass ? "통과" : "제한시간 넘음"} value={dur(made.finishSec)} sub={<span className="te-row"><span className="te-tag" data-tone={made.pass ? "good" : "bad"}>{made.margin >= 0 ? `${dur(made.margin)} 남음` : `${dur(-made.margin)} 넘음`}</span><span className="te-tag">필요 {dur(made.needPace)}/km</span></span>} />
        : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
