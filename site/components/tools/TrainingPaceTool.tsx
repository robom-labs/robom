"use client";
// 3. 훈련 페이스(다니엘스 방식): 최근 대회(거리 + 기록) → 달리기 실력 숫자 + 훈련 종류별 페이스.
// 끼워 쓰기: <TrainingPaceTool embed /> (훈련 자세히). 이름은 "달리기 실력 숫자" — 'VDOT' 는 남의 서비스 이름이라 쓰지 않는다(tools-spec 3).
import { clockText, distanceKm, parseClock, predictInRange, trainingFromRace } from "@/lib/tools/formulas";
import { WorkoutBadge } from "@/components/ui/ds";
import { DistanceField, TimeField } from "./fields";
import { Big, NextLinks, ResultTable, ToolCard, Waiting, usePaceText } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { d: "10k", t: "50:00" };
const SHARE = ["d", "t"] as const;

export type TrainingPaceToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function TrainingPaceTool({ embed, initial }: TrainingPaceToolProps) {
  const { values, set, shareUrl } = useToolState("training", DEFAULTS, SHARE, { sync: !embed, initial });
  const paceText = usePaceText();
  const km = distanceKm(values.d);
  const sec = parseClock(values.t);
  const ok = km !== null && sec !== null && predictInRange(sec) && km >= 1.5;
  const result = ok ? trainingFromRace(sec!, km!) : null;
  const range = (slow: number, fast: number) => { const a = paceText(fast), b = paceText(slow); return a.unit === b.unit && a.unit.includes("/") ? `${b.value}~${a.value}${a.unit}` : `${a.text}~${b.text}`; };
  return (
    <ToolCard
      title="훈련 페이스"
      embed={embed}
      share={shareUrl}
      caution="기록을 낸 날의 날씨·코스에 따라 숫자가 달라져요. 쉬운 달리기는 표보다 느려도 괜찮아요."
      inputs={<>
        <DistanceField label="최근 대회 거리" value={values.d} onChange={(d) => set({ d })} />
        <TimeField label="그때 기록" sec={sec} onChange={(next) => set({ t: next ? clockText(next) : "" })} hint="6주 안 기록이 좋아요" />
      </>}
      result={result ? (
        <Big label="달리기 실력 숫자" value={result.score.toFixed(1)} sub="다니엘스 방식 · 기록이 빨라지면 숫자가 커져요" />
      ) : <Waiting>{sec !== null && km !== null && !ok ? "1.5km 이상, 3분~4시간 사이 기록을 넣어 주세요." : undefined}</Waiting>}
      extra={result && <>
        <ResultTable
          caption="훈련 종류별 페이스"
          head={["훈련", "페이스"]}
          rows={[
            { key: "easy", cells: [<WorkoutBadge key="b" size={28} kind="easy" label="쉬운 달리기" />, range(result.paces.easy.slow, result.paces.easy.fast)] },
            { key: "marathon", cells: [<WorkoutBadge key="b" size={28} kind="lsd" label="마라톤 페이스" />, paceText(result.paces.marathon).text] },
            { key: "threshold", cells: [<WorkoutBadge key="b" size={28} kind="tempo" label="역치(템포런)" />, paceText(result.paces.threshold).text] },
            { key: "interval", cells: [<WorkoutBadge key="b" size={28} kind="interval" label="인터벌" />, paceText(result.paces.interval).text] },
            { key: "repetition", cells: [<WorkoutBadge key="b" size={28} kind="interval" label="반복(짧고 빠르게)" />, paceText(result.paces.repetition).text] },
          ]}
        />
        {!embed && <NextLinks links={[
          { href: `/tools/predict/?d=${values.d}&t=${values.t}`, label: "같은 기록으로 다른 거리 예측" },
          { href: `/tools/convert/?p=${clockText(result.paces.interval)}`, label: "인터벌 페이스로 트랙 한 바퀴 시각" },
        ]} />}
      </>}
    />
  );
}
