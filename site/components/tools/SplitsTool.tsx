"use client";
// 5. 대회 구간표: 거리 + 목표 기록 + 방식(고르게 / 후반 1%·2% 빠르게) → 1km(풀은 5km)마다 지나는 시각 · 하프 지점 · 결승.
// 마일 설정이면 1마일(풀은 5마일)마다. 끼워 쓰기: <SplitsTool embed initial={{ d: "full", t: "4:30:00" }} /> (대회 상세 "준비").
import { MILE_KM, clockText, distanceKm, parseClock, splitPaces, splitTable } from "@/lib/tools/formulas";
import { useUnits } from "@/lib/prefs/display";
import { Choice, DistanceField, TimeField } from "./fields";
import { Big, NextLinks, ResultTable, ToolCard, Waiting, usePaceText } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { d: "half", t: "2:00:00", s: "0" };
const SHARE = ["d", "t", "s"] as const;
const STYLES = [{ value: "0", label: "고르게" }, { value: "1", label: "후반 1%" }, { value: "2", label: "후반 2%" }] as const;

export type SplitsToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function SplitsTool({ embed, initial }: SplitsToolProps) {
  const { values, set, shareUrl } = useToolState("splits", DEFAULTS, SHARE, { sync: !embed, initial });
  const u = useUnits();
  const paceText = usePaceText();
  const mile = u.prefs.unit === "mile";
  const km = distanceKm(values.d);
  const sec = parseClock(values.t);
  const style = STYLES.find((item) => item.value === values.s)?.value ?? "0";
  const s = Number(style) / 100;
  const long = (km ?? 0) > 21.1;
  const step = (mile ? MILE_KM : 1) * (long ? 5 : 1);
  const rows = km && sec ? splitTable(sec, km, s, step) : [];
  const paces = km && sec ? splitPaces(sec, km, s) : null;
  const markName = (at: number, row: (typeof rows)[number]) => (row.finish ? "결승" : row.half ? "하프 지점" : mile ? `${Math.round(at / MILE_KM)}mi` : `${Math.round(at * 10) / 10}km`);
  return (
    <ToolCard
      title="대회 구간표"
      embed={embed}
      share={shareUrl}
      caution="출발 그룹이 붐비면 첫 1~2km는 표보다 늦어도 괜찮아요. 시계 거리가 대회 표지판보다 조금 길게 나오는 게 보통이에요."
      inputs={<>
        <DistanceField label="대회 거리" value={values.d} onChange={(d) => set({ d })} />
        <TimeField label="목표 기록" sec={sec} onChange={(next) => set({ t: next ? clockText(next) : "" })} />
        <Choice label="달리는 방식" hint="후반을 그만큼 빠르게" options={STYLES} value={style} onChange={(next) => set({ s: next })} />
      </>}
      result={paces ? (
        <Big
          label="평균 페이스"
          value={paceText(paces.even).value}
          unit={paceText(paces.even).unit}
          sub={s ? `앞 절반 ${paceText(paces.first).text} · 뒤 절반 ${paceText(paces.second).text}` : "처음부터 끝까지 같은 빠르기"}
        />
      ) : <Waiting />}
      extra={rows.length > 0 && <>
        <ResultTable
          caption={`${clockText(sec!)} 목표 구간표`}
          head={["지점", "지나는 시각"]}
          rows={rows.map((row) => ({ key: String(row.km), cells: [markName(row.km, row), clockText(row.sec)], mark: row.half || row.finish }))}
        />
        {!embed && <NextLinks links={[{ href: `/tools/fuel/?t=${values.t}`, label: "이 기록으로 물·젤 계획" }]} />}
      </>}
    />
  );
}
