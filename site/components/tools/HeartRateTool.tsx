"use client";
// 4. 심박 구간(카르보넨): 나이 또는 아는 최대 심박 + 안정 심박(선택) → 5구간. 심박·나이는 이 브라우저에만(주소·공유 없음).
// 끼워 쓰기: <HeartRateTool embed /> (훈련 자세히·오늘).
import { hrZones, maxHrOfAge } from "@/lib/tools/formulas";
import { NumberField } from "./fields";
import { Big, ResultTable, ToolCard, Waiting } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { a: "40", mx: "", r: "" };
const SHARE = [] as const;

const num = (text: string) => (text.trim() === "" ? null : Number(text));

export type HeartRateToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function HeartRateTool({ embed, initial }: HeartRateToolProps) {
  const { values, set } = useToolState("heart", DEFAULTS, SHARE, { sync: false, initial });
  const age = num(values.a);
  const knownMax = num(values.mx);
  const rest = num(values.r);
  const ageError = age !== null && !(age >= 10 && age <= 100) ? "10~100세로 넣어 주세요." : undefined;
  const maxError = knownMax !== null && !(knownMax >= 100 && knownMax <= 230) ? "100~230회로 넣어 주세요." : undefined;
  const max = knownMax !== null && !maxError ? knownMax : age !== null && !ageError ? Math.round(maxHrOfAge(age)) : null;
  const restError = rest !== null && !(rest >= 30 && rest <= 110 && (max === null || rest < max - 20)) ? "30~110회, 최대 심박보다 충분히 낮게 넣어 주세요." : undefined;
  const zones = max ? hrZones(max, rest !== null && !restError ? rest : 0) : [];
  const z2 = zones[1];
  return (
    <ToolCard
      title="심박 구간"
      embed={embed}
      caution="나이 공식은 사람마다 10회 넘게 틀릴 수 있어요. 심장 질환이 있거나 혈압약(베타차단제 등)을 먹는다면 '말할 수 있는 정도'로 강도를 정하고 의사와 상의하세요."
      inputs={<>
        <NumberField label="나이" unit="세" value={values.a} onChange={(a) => set({ a })} error={ageError} />
        <NumberField label="최대 심박" hint="알면 · 대회에서 본 가장 높은 값" unit="회/분" value={values.mx} onChange={(mx) => set({ mx })} error={maxError} />
        <NumberField label="안정 심박" hint="모르면 비워 두기" unit="회/분" value={values.r} onChange={(r) => set({ r })} error={restError} />
      </>}
      result={z2 ? (
        <Big label="2구간(존2) 쉬운 달리기" value={`${z2.low}~${z2.high}`} unit="회/분" sub={`최대 ${max}회 ${knownMax !== null && !maxError ? "(넣은 값)" : "(나이로 어림)"} · ${rest !== null && !restError ? "여유 심박 방식" : "최대 심박 % 방식"}`} />
      ) : <Waiting>나이나 최대 심박을 넣으면 바로 계산해요.</Waiting>}
      extra={zones.length > 0 && (
        <ResultTable
          caption="심박 5구간"
          head={["구간", "심박(회/분)"]}
          rows={zones.map((zone) => ({ key: String(zone.zone), cells: [<span key="n" className="tl-zone"><b>{zone.zone}구간 {zone.name}</b><small>{zone.note}</small></span>, `${zone.low}~${zone.high}`], mark: zone.zone === 2 }))}
        />
      )}
    />
  );
}
