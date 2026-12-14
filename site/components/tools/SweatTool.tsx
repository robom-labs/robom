"use client";
// 수분 · 땀 손실(⑱-9 공통): 달리기 전후 몸무게(기기에만) + 마신 물 + 달린 시간 → 시간당 땀 · 다음에 마실 양.
import { sweatRate } from "@/lib/tools-engine/body";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { pre: "", post: "", l: "0.5", min: "60" };
const SHARE = ["l", "min"] as const;

export function SweatTool() {
  const { values, set, shareUrl } = useEngineState("sweat", DEFAULTS, SHARE);
  const empty = values.pre === "" || values.post === "";
  const made = sweatRate(Number(values.pre), Number(values.post), Number(values.l), Number(values.min));
  return (
    <ToolCard
      title="수분 · 땀 손실"
      share={shareUrl}
      inputs={<>
        <fieldset className="tl-field">
          <legend className="tl-label">전 · 뒤 몸무게<small>이 기기에만</small></legend>
          <div className="tl-inputs">
            {(["pre", "post"] as const).map((key) => (
              <label key={key} className="tl-box">
                <input inputMode="decimal" autoComplete="off" aria-label={key === "pre" ? "전 몸무게" : "뒤 몸무게"} value={values[key]} onChange={(event) => set({ [key]: event.target.value.replace(/[^\d.,]/g, "").replace(",", ".").slice(0, 6) })} />
                <span aria-hidden="true">{key === "pre" ? "전 kg" : "뒤 kg"}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <NumberField label="마신 물" unit="L" decimal value={values.l} onChange={(l) => set({ l })} />
        <NumberField label="달린 시간" unit="분" value={values.min} onChange={(min) => set({ min })} />
      </>}
      result={empty ? <Big label="시간당 땀" value="—" unit="L" sub={<span className="te-tag">전 · 뒤 몸무게를 넣으면 계산</span>} />
        : made.ok ? <Big label="시간당 땀" value={made.perHourL.toFixed(2)} unit="L" sub={<span className="te-row"><span className="te-tag">다음에 시간당 {made.drinkPerHourL[0].toFixed(1)}~{made.drinkPerHourL[1].toFixed(1)}L</span><span className="te-tag" data-tone={made.lossPct >= 2 ? "bad" : "good"}>몸무게 {made.lossPct.toFixed(1)}% 줄어듦</span></span>} />
        : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
