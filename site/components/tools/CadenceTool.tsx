"use client";
// 10. 케이던스·보폭: 페이스 + 1분 걸음 수 → 보폭(m), 걸음 수를 5%·10% 올리면 같은 페이스에서 보폭이 얼마나 되는지.
// 끼워 쓰기: <CadenceTool embed initial={{ p: "6:10", c: "168" }} /> (기록 상세).
import { clockText, parseClock, strideOf } from "@/lib/tools/formulas";
import { NumberField, PaceField } from "./fields";
import { Big, ResultTable, ToolCard, Waiting } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { p: "6:00", c: "165" };
const SHARE = ["p", "c"] as const;

export type CadenceToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function CadenceTool({ embed, initial }: CadenceToolProps) {
  const { values, set, shareUrl } = useToolState("cadence", DEFAULTS, SHARE, { sync: !embed, initial });
  const pace = parseClock(values.p);
  const cadence = values.c === "" ? null : Number(values.c);
  const error = cadence !== null && !(cadence >= 100 && cadence <= 230) ? "100~230걸음으로 넣어 주세요." : undefined;
  const ok = pace !== null && cadence !== null && !error;
  const stride = ok ? strideOf(pace!, cadence!) : 0;
  return (
    <ToolCard
      title="케이던스·보폭"
      embed={embed}
      share={shareUrl}
      caution="'180이 정답'은 아니에요. 키·빠르기마다 달라요. 올린다면 한 번에 말고 조금씩."
      inputs={<>
        <PaceField label="페이스" secPerKm={pace} onChange={(sec) => set({ p: sec ? clockText(sec) : "" })} />
        <NumberField label="케이던스" hint="1분 걸음 수 · 워치 숫자" unit="걸음/분" value={values.c} onChange={(c) => set({ c })} error={error} />
      </>}
      result={ok ? <Big label="보폭" value={stride.toFixed(2)} unit="m" sub={`한 걸음에 약 ${Math.round(stride * 100)}cm`} /> : <Waiting />}
      extra={ok && <>
        <ResultTable
          caption="같은 페이스에서 케이던스를 올리면"
          head={["케이던스", "보폭"]}
          rows={[0, 5, 10].map((up) => {
            const c = Math.round(cadence! * (1 + up / 100));
            return { key: String(up), cells: [up ? `+${up}% · ${c}걸음` : `지금 · ${c}걸음`, `${strideOf(pace!, c).toFixed(2)}m`], mark: up === 0 };
          })}
        />
        <p className="tl-note">케이던스를 5~10% 올리면 무릎·엉덩이에 오는 힘이 줄었다는 연구가 있어요.</p>
      </>}
    />
  );
}
