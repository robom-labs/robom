"use client";
// 11. 칼로리(ACSM 달리기 식): 몸무게 + 거리 + 시간 → 쓴 에너지 어림. 몸무게는 이 브라우저에만(공유 주소에는 거리·시간만).
// 끼워 쓰기: <CaloriesTool embed initial={{ d: "7.2", t: "42:10" }} /> (기록 상세).
import { clockText, distanceKm, parseClock, runKcal } from "@/lib/tools/formulas";
import { DistanceField, NumberField, TimeField } from "./fields";
import { Big, ToolCard, Waiting } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { kg: "65", d: "10k", t: "1:00:00" };
const SHARE = ["d", "t"] as const;

export type CaloriesToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function CaloriesTool({ embed, initial }: CaloriesToolProps) {
  const { values, set, shareUrl } = useToolState("calories", DEFAULTS, SHARE, { sync: !embed, initial });
  const kg = values.kg === "" ? null : Number(values.kg);
  const kgError = kg !== null && !(kg >= 25 && kg <= 200) ? "25~200kg으로 넣어 주세요." : undefined;
  const km = distanceKm(values.d);
  const sec = parseClock(values.t);
  const ok = kg !== null && !kgError && km !== null && sec !== null;
  const kcal = ok ? runKcal(kg!, km!, sec!) : null;
  return (
    <ToolCard
      title="칼로리"
      embed={embed}
      share={shareUrl}
      caution="시계·앱마다 칼로리가 크게 달라요. 어림값으로만 보세요. 몸무게를 바꾸고 싶다면 먹는 것을 줄이기보다 꾸준함이 먼저예요."
      inputs={<>
        <NumberField label="몸무게" hint="이 브라우저에만 저장" unit="kg" decimal value={values.kg} onChange={(next) => set({ kg: next })} error={kgError} />
        <DistanceField label="달린 거리" value={values.d} onChange={(d) => set({ d })} />
        <TimeField label="달린 시간" sec={sec} onChange={(next) => set({ t: next ? clockText(next) : "" })} />
      </>}
      result={kcal ? <Big label="쓴 에너지" value={Math.round(kcal.total).toLocaleString("ko-KR")} unit="kcal" sub={`쉬고 있을 때 몫을 빼면 약 ${Math.round(kcal.net).toLocaleString("ko-KR")}kcal · 쉬운 어림(몸무게 × 거리) ${Math.round(kcal.rough).toLocaleString("ko-KR")}kcal`} /> : <Waiting />}
    />
  );
}
