"use client";
// 7. 러닝머신 속도 ↔ 페이스: 시속(km/h, 러닝머신 화면 단위)을 넣으면 페이스, 페이스를 넣으면 시속. 아래 6~16km/h 표.
// 페이스는 설정(km/마일)대로. 끼워 쓰기: <TreadmillTool embed /> (오늘 화면 비 오는 날 → 실내).
import { paceOfSpeed, speedOf, treadmillTable } from "@/lib/tools/formulas";
import { NumberField, PaceField } from "./fields";
import { Big, ResultTable, ToolCard, Waiting, usePaceText } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { v: "10" };
const SHARE = ["v"] as const;
const TABLE = treadmillTable(6, 16, 0.5);

export type TreadmillToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function TreadmillTool({ embed, initial }: TreadmillToolProps) {
  const { values, set, shareUrl } = useToolState("treadmill", DEFAULTS, SHARE, { sync: !embed, initial });
  const paceText = usePaceText();
  const v = values.v === "" ? null : Number(values.v);
  const error = v !== null && !(v >= 3 && v <= 30) ? "3~30km/h로 넣어 주세요." : undefined;
  const ok = v !== null && !error;
  const pace = ok ? paceOfSpeed(v!) : null;
  const shown = pace ? paceText(pace, "per") : null;
  return (
    <ToolCard
      title="러닝머신 속도"
      embed={embed}
      share={shareUrl}
      caution="러닝머신마다 속도가 조금씩 달라요. 숫자보다 숨이 차는 정도로 맞추세요. 경사는 1%가 밖과 비슷해요."
      inputs={<>
        <NumberField label="러닝머신 속도" hint="화면의 숫자" unit="km/h" decimal value={values.v} onChange={(next) => set({ v: next })} error={error} />
        <PaceField label="또는 목표 페이스" secPerKm={pace} onChange={(sec) => { if (sec) set({ v: String(Math.round(speedOf(sec) * 100) / 100) }); }} />
      </>}
      result={shown ? <Big label={`시속 ${v}km 페이스`} value={shown.value} unit={shown.unit} sub={`10분이면 ${(v! / 6).toFixed(2)}km`} /> : <Waiting />}
      extra={<ResultTable
        caption="러닝머신 속도별 페이스"
        head={["시속(km/h)", "페이스"]}
        rows={TABLE.map((row) => ({ key: String(row.speed), cells: [row.speed.toFixed(1), paceText(row.pace, "per").text], mark: ok && Math.abs(row.speed - v!) < 0.01 }))}
      />}
    />
  );
}
