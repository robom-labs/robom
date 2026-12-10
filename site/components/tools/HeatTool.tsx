"use client";
// 8. 더위·추위 보정 페이스: 평소 페이스 + 기온·습도 → 늦출 페이스 어림 범위(31°C 넘으면 숫자 없이 "빠른 훈련은 미루기").
// 오늘 화면이 날씨를 넘겨 끼울 수 있다: <HeatTool embed initial={{ c: "28", h: "75" }} />. 이번 쪽은 손으로 넣는 값(기본 25°C·60%).
import { A } from "@/components/ui/A";
import { clockText, heatPace, parseClock } from "@/lib/tools/formulas";
import { NumberField, PaceField } from "./fields";
import { Big, ToolCard, Waiting, usePaceText } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { p: "6:00", c: "25", h: "60" };
const SHARE = ["p", "c", "h"] as const;

export type HeatToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function HeatTool({ embed, initial }: HeatToolProps) {
  const { values, set, shareUrl } = useToolState("heat", DEFAULTS, SHARE, { sync: !embed, initial });
  const paceText = usePaceText();
  const pace = parseClock(values.p);
  const temp = values.c.trim() === "" || values.c === "-" ? null : Number(values.c);
  const hum = values.h.trim() === "" ? null : Number(values.h);
  const tempError = temp !== null && !(temp >= -25 && temp <= 45) ? "-25~45°C로 넣어 주세요." : undefined;
  const humError = hum !== null && !(hum >= 0 && hum <= 100) ? "0~100%로 넣어 주세요." : undefined;
  const ready = pace !== null && temp !== null && !tempError && !humError;
  const result = ready ? heatPace(pace!, temp!, hum ?? 50) : null;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  return (
    <ToolCard
      title="더위·추위 페이스"
      embed={embed}
      share={shareUrl}
      caution="더운 날은 페이스보다 몸 느낌이 먼저예요. 어지럽거나 오한이 나면 바로 멈추고 그늘에서 쉬세요. 말이 어눌해지면 119."
      inputs={<>
        <PaceField label="평소 목표 페이스" secPerKm={pace} onChange={(sec) => set({ p: sec ? clockText(sec) : "" })} />
        <NumberField label="기온" unit="°C" signed value={values.c} onChange={(c) => set({ c })} error={tempError} />
        <NumberField label="습도" hint="모르면 비워 두기" unit="%" value={values.h} onChange={(h) => set({ h })} error={humError} />
      </>}
      result={result ? (
        result.band.key === "stop" ? <Big label={result.band.label} value="쉬어 가요" sub="31°C 넘는 날은 빠른 훈련을 미루고, 그늘·이른 아침에 짧게만" />
          : result.band.high === 0 ? <Big label={result.band.label} value={paceText(pace).value} unit={paceText(pace).unit} sub="평소 페이스 그대로 괜찮아요" />
            : <Big
              label={`${result.band.label} · 이만큼 늦춰요`}
              value={paceText(result.fast).unit === paceText(result.slow).unit && paceText(result.fast).unit.includes("/") ? `${paceText(result.fast).value}~${paceText(result.slow).value}` : `${paceText(result.slow).value}~${paceText(result.fast).value}`}
              unit={paceText(result.fast).unit}
              sub={`평소보다 ${pct(result.band.low)}~${pct(result.band.high)} 느리게 · 어림 범위`}
            />
      ) : <Waiting />}
      extra={result && result.band.key === "cold" && <p className="tl-note">추운 날은 몸이 풀릴 때까지 천천히 시작하세요. 옷차림은 <A className="tl-inline" href="/guide/what-to-wear/">기온별 러닝 복장</A>에서 볼 수 있어요.</p>}
    />
  );
}
