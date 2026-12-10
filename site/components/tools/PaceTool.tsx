"use client";
// 1. 페이스 계산기: 거리 + 기록 → 1km 페이스, 또는 거리 + 페이스 → 완주 기록. 아래에 "같은 빠르기를 유지하면" 대회 거리 4개.
// 끼워 쓰기: <PaceTool embed initial={{ d: "half" }} /> (대회 상세 등). 값은 /tools/pace/ 와 같은 기억을 쓴다.
import { clockText, distanceKm, paceOf, parseClock, sameSpeedTimes, timeAt } from "@/lib/tools/formulas";
import { Choice, DistanceField, PaceField, TimeField } from "./fields";
import { Big, NextLinks, ResultTable, ToolCard, Waiting, useDistanceLabel, usePaceText } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { d: "full", m: "time", t: "4:00:00", p: "5:41" };
const SHARE = ["d", "m", "t", "p"] as const;
const MODES = [{ value: "time", label: "기록 → 페이스" }, { value: "pace", label: "페이스 → 기록" }] as const;

export type PaceToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function PaceTool({ embed, initial }: PaceToolProps) {
  const { values, set, shareUrl } = useToolState("pace", DEFAULTS, SHARE, { sync: !embed, initial });
  const name = useDistanceLabel();
  const paceText = usePaceText();
  const km = distanceKm(values.d);
  const mode = values.m === "pace" ? "pace" : "time";
  const time = parseClock(values.t);
  const pace = parseClock(values.p);
  // 두 방향이 늘 맞게: 기록을 바꾸면 페이스도, 페이스를 바꾸면 기록도 같이 적어 둔다.
  const result = km && (mode === "time" ? time : pace) ? (mode === "time" ? { time: time!, pace: paceOf(time!, km) } : { time: timeAt(pace!, km), pace: pace! }) : null;
  const setTime = (sec: number | null) => set(sec && km ? { t: clockText(sec), p: clockText(paceOf(sec, km)) } : { t: sec ? clockText(sec) : "" });
  const setPace = (sec: number | null) => set(sec && km ? { p: clockText(sec), t: clockText(timeAt(sec, km)) } : { p: sec ? clockText(sec) : "" });
  const setDistance = (d: string) => {
    const nextKm = distanceKm(d);
    // 거리를 바꿔도 넣은 값은 지킨다: 기록 모드면 페이스를, 페이스 모드면 기록을 새 거리로 다시 계산.
    if (nextKm && mode === "time" && time && km) set({ d, t: clockText(timeAt(paceOf(time, km), nextKm)) });
    else if (nextKm && mode === "pace" && pace) set({ d, t: clockText(timeAt(pace, nextKm)) });
    else set({ d });
  };
  const main = result && (mode === "time" ? paceText(result.pace) : { value: clockText(result.time), unit: "" });
  return (
    <ToolCard
      title="페이스 계산기"
      embed={embed}
      share={shareUrl}
      inputs={<>
        <Choice label="무엇을 알고 싶나요" options={MODES} value={mode} onChange={(m) => set({ m })} />
        <DistanceField value={values.d} onChange={setDistance} />
        {mode === "time"
          ? <TimeField label="기록" sec={time} onChange={setTime} />
          : <PaceField label="페이스" secPerKm={pace} onChange={setPace} />}
      </>}
      result={result && main ? (
        <Big
          label={mode === "time" ? "평균 페이스" : "완주 기록"}
          value={main.value}
          unit={main.unit}
          sub={mode === "time" ? `${name(values.d)} ${clockText(result.time)} · ${paceText(result.pace, "speed").text}` : `${name(values.d)} · 페이스 ${paceText(result.pace, "per").text}`}
        />
      ) : <Waiting />}
      extra={result && <>
        <ResultTable
          caption="같은 빠르기를 유지하면 대회 거리별 기록"
          head={["같은 빠르기로", "기록"]}
          rows={sameSpeedTimes(result.pace).map((row) => ({ key: row.key, cells: [row.label, clockText(row.sec)], mark: Math.abs(row.km - km!) < 0.01 }))}
        />
        <p className="tl-note">예측이 아니라 같은 빠르기를 끝까지 유지했을 때의 기록이에요.</p>
        {!embed && <NextLinks links={[
          { href: `/tools/splits/?d=${values.d}&t=${clockText(result.time)}`, label: "이 기록으로 구간표 만들기" },
          { href: `/tools/predict/?d=${values.d}&t=${clockText(result.time)}`, label: "이 기록으로 다른 거리 예측" },
        ]} />}
      </>}
    />
  );
}
