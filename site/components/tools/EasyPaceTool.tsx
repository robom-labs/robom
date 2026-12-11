"use client";
// 내 편한 속도 찾기(⑱-9 입문): 3분 뛰어 본 숨(말하기 시험) + (선택) 그때 속도 → 그대로 · 더 천천히 · 걷기 섞기.
import { BREATH_NAME, easyPace, type Breath } from "@/lib/tools-engine/intro";
import { ErrorLine, dur } from "./engine-parts";
import { Choice, NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { b: "talk", v: "" };
const SHARE = ["b", "v"] as const;
const VERDICT = { keep: "지금 그대로", slower: "더 천천히", walk: "걷기 섞기" } as const;

export function EasyPaceTool() {
  const { values, set, shareUrl } = useEngineState("easy-pace", DEFAULTS, SHARE);
  const breath = (values.b in BREATH_NAME ? values.b : "talk") as Breath;
  const made = easyPace(breath, values.v === "" ? null : Number(values.v));
  return (
    <ToolCard
      title="내 편한 속도 찾기"
      share={shareUrl}
      inputs={<>
        <Choice label="3분 뛰어 본 숨" options={(Object.keys(BREATH_NAME) as Breath[]).map((key) => ({ value: key, label: BREATH_NAME[key] }))} value={breath} onChange={(b) => set({ b })} />
        <NumberField label="그때 속도" hint="선택 · 러닝머신" unit="km/h" decimal value={values.v} onChange={(v) => set({ v })} error={made.ok ? undefined : made.error} />
      </>}
      result={made.ok
        ? <Big label={BREATH_NAME[breath]} value={VERDICT[made.verdict]} sub={made.easyKmh ? <span className="tl-num">편한 속도 {made.easyKmh}km/h · 1km {dur(made.pace!)}</span> : undefined} />
        : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
