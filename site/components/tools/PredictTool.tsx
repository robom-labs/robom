"use client";
// 2. 기록 예측: 최근 기록(거리 + 기록) + 알고 싶은 거리 → 리겔·다니엘스 두 값을 범위로(빠른 값~느린 값).
// 끼워 쓰기: <PredictTool embed initial={{ x: "full" }} /> (기록 상세·플랜 만들기).
import { RACE_DISTANCES, clockText, distanceKm, parseClock, predictInRange, predictRow } from "@/lib/tools/formulas";
import { Choice, DistanceField, TimeField } from "./fields";
import { Big, NextLinks, ResultTable, ToolCard, Waiting, useDistanceLabel } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { d: "10k", t: "50:00", x: "half" };
const SHARE = ["d", "t", "x"] as const;
const TARGETS = RACE_DISTANCES.map((item) => ({ value: item.key as string, label: item.label }));

export type PredictToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function PredictTool({ embed, initial }: PredictToolProps) {
  const { values, set, shareUrl } = useToolState("predict", DEFAULTS, SHARE, { sync: !embed, initial });
  const name = useDistanceLabel();
  const km = distanceKm(values.d);
  const sec = parseClock(values.t);
  const target = RACE_DISTANCES.find((item) => item.key === values.x) ?? RACE_DISTANCES[2];
  const outOfRange = sec !== null && !predictInRange(sec);
  const row = km && sec && !outOfRange ? predictRow(sec, km, target.km) : null;
  const longJump = km !== null && target.km >= 42 && km < 21;
  return (
    <ToolCard
      title="기록 예측"
      embed={embed}
      share={shareUrl}
      caution={row && (longJump || target.km > km! * 2) ? "짧은 거리 기록으로 풀코스를 예측하면 실제보다 빠르게 나와요. 풀코스는 하프 기록과 롱런 훈련이 있을 때 잘 맞아요." : undefined}
      inputs={<>
        <DistanceField label="최근 대회 거리" value={values.d} onChange={(d) => set({ d })} />
        <TimeField label="그때 기록" sec={sec} onChange={(next) => set({ t: next ? clockText(next) : "" })} hint="6주 안 기록이 좋아요" />
        <Choice label="알고 싶은 거리" options={TARGETS} value={target.key} onChange={(x) => set({ x })} />
      </>}
      result={row ? (
        <Big
          label={`${target.label} 예상 기록`}
          value={row.fast === row.slow ? clockText(row.fast) : `${clockText(row.fast)}~${clockText(row.slow)}`}
          sub={`리겔 ${clockText(row.riegel)} · 다니엘스 ${clockText(row.daniels)}`}
        />
      ) : <Waiting>{outOfRange ? "3분보다 짧거나 4시간보다 긴 기록은 이 식이 맞지 않아요." : undefined}</Waiting>}
      extra={row && <>
        <ResultTable
          caption={`${name(values.d)} ${values.t} 기록으로 본 거리별 예상 기록`}
          head={["거리", "예상 기록"]}
          rows={RACE_DISTANCES.filter((item) => Math.abs(item.km - km!) > 0.01).map((item) => {
            const r = predictRow(sec!, km!, item.km);
            return { key: item.key, cells: [item.label, `${clockText(r.fast)}~${clockText(r.slow)}`], mark: item.key === target.key };
          })}
        />
        {!embed && <NextLinks links={[
          { href: `/tools/splits/?d=${target.key}&t=${clockText(row.slow)}`, label: "이 기록으로 구간표 만들기" },
          { href: `/tools/fuel/?t=${clockText(row.slow)}`, label: "이 대회 물·젤 계획" },
          { href: `/tools/training-pace/?d=${values.d}&t=${values.t}`, label: "같은 기록으로 훈련 페이스" },
        ]} />}
      </>}
    />
  );
}
