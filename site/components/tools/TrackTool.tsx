"use client";
// 9. 트랙 한 바퀴 시각: 목표 페이스 → 200·400·800·1000·1200·1600m 반복 시각(1레인 기준).
// 끼워 쓰기: <TrackTool embed initial={{ p: "4:40" }} /> (훈련 자세히 인터벌).
import { LANE_EXTRA_M, TRACK_REPS, clockText, parseClock, repTime } from "@/lib/tools/formulas";
import { PaceField } from "./fields";
import { Big, ResultTable, ToolCard, Waiting } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { p: "5:00" };
const SHARE = ["p"] as const;

const secText = (sec: number) => (sec < 60 ? `${Math.round(sec)}초` : clockText(sec));

export type TrackToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function TrackTool({ embed, initial }: TrackToolProps) {
  const { values, set, shareUrl } = useToolState("track", DEFAULTS, SHARE, { sync: !embed, initial });
  const pace = parseClock(values.p);
  return (
    <ToolCard
      title="트랙 한 바퀴"
      embed={embed}
      share={shareUrl}
      caution="트랙은 시계 반대 방향이에요. 안쪽 1·2레인은 빠른 사람에게 비켜 주세요(규칙은 시설마다 달라요)."
      inputs={<PaceField label="목표 페이스" secPerKm={pace} onChange={(sec) => set({ p: sec ? clockText(sec) : "" })} />}
      result={pace ? <Big label="400m 한 바퀴" value={secText(repTime(pace, 400))} sub={`1레인 기준 · 바깥 레인은 한 바퀴에 약 ${LANE_EXTRA_M.toFixed(1)}m씩 길어요`} /> : <Waiting />}
      extra={pace && <ResultTable
        caption="반복 거리별 시각"
        head={["반복 거리", "시각"]}
        rows={TRACK_REPS.map((meters) => ({ key: String(meters), cells: [`${meters.toLocaleString("ko-KR")}m`, secText(repTime(pace, meters))], mark: meters === 400 }))}
      />}
    />
  );
}
