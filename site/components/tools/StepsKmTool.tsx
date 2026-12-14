"use client";
// 만 보는 몇 km(⑱-9 입문): 걸음 수(+ 키, 기기에만) → km · 분당 100걸음으로 몇 분.
import { stepsToKm } from "@/lib/tools-engine/intro";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { n: "10000", cm: "" };
const SHARE = ["n"] as const;

export function StepsKmTool() {
  const { values, set, shareUrl } = useEngineState("steps-km", DEFAULTS, SHARE);
  const made = stepsToKm(Number(values.n), values.cm === "" ? null : Number(values.cm));
  return (
    <ToolCard
      title="만 보는 몇 km"
      share={shareUrl}
      inputs={<>
        <NumberField label="걸음 수" unit="걸음" value={values.n} onChange={(n) => set({ n })} />
        <NumberField label="키" hint="선택 · 이 기기에만" unit="cm" value={values.cm} onChange={(cm) => set({ cm })} />
      </>}
      result={made.ok
        ? <Big label={`${Number(values.n).toLocaleString("ko-KR")}걸음`} value={made.km} unit="km" sub={<span className="te-row"><span className="te-tag">보폭 {made.strideM}m</span><span className="te-tag">걸어서 {made.minutes}분</span>{made.assumed && <span className="te-tag">키 165cm로 어림</span>}</span>} />
        : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
