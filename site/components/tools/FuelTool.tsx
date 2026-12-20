"use client";
// 6. 대회 날 물·젤 계획: 예상 완주 시간 + 젤 한 개 탄수화물(g) + 시간당 g(비우면 시간에 맞춰 자동) → 젤 개수·먹는 시각·물 양.
// 끼워 쓰기: <FuelTool embed initial={{ t: "4:30:00" }} /> (대회 상세 "준비").
import { carbRate, clockText, fuelPlan, parseClock } from "@/lib/tools/formulas";
import { NumberField, TimeField } from "./fields";
import { Big, ToolCard, Waiting } from "./parts";
import { useToolState } from "./use-tool-state";

const DEFAULTS = { t: "4:00:00", g: "25", r: "" };
const SHARE = ["t", "g", "r"] as const;

const minuteText = (sec: number) => { const m = Math.round(sec / 60); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`; };

export type FuelToolProps = { embed?: boolean; initial?: Partial<typeof DEFAULTS> };

export function FuelTool({ embed, initial }: FuelToolProps) {
  const { values, set, shareUrl } = useToolState("fuel", DEFAULTS, SHARE, { sync: !embed, initial });
  const sec = parseClock(values.t);
  const gel = Number(values.g);
  const gelError = values.g !== "" && !(gel >= 10 && gel <= 60) ? "10~60g으로 넣어 주세요." : undefined;
  const auto = sec ? carbRate(sec) : null;
  const typed = values.r.trim() === "" ? null : Number(values.r);
  const rateError = typed !== null && !(typed >= 0 && typed <= 120) ? "0~120g으로 넣어 주세요." : undefined;
  const rate = typed !== null && !rateError ? typed : auto?.rate ?? 0;
  const plan = sec && !gelError && values.g !== "" ? fuelPlan(sec, gel, rate) : null;
  const short = sec !== null && sec < 45 * 60;
  return (
    <ToolCard
      title="물·젤 계획"
      embed={embed}
      share={shareUrl}
      caution="대회 날 처음 먹는 젤은 배탈이 날 수 있어요. LSD에서 미리 먹어 보세요. 몸무게가 늘 만큼 마시지 마세요. 신장·심장 질환, 당뇨가 있으면 의사와 정하세요."
      inputs={<>
        <TimeField label="예상 완주 시간" sec={sec} onChange={(next) => set({ t: next ? clockText(next) : "" })} />
        <NumberField label="젤 한 개 탄수화물" hint="포장 뒷면" unit="g" value={values.g} onChange={(g) => set({ g })} error={gelError} />
        <NumberField label="시간당 탄수화물" hint={auto ? `비우면 자동 ${auto.rate}g` : "비우면 자동"} unit="g" value={values.r} onChange={(r) => set({ r })} error={rateError} />
      </>}
      result={plan ? (
        short ? <Big label="달리는 중 젤" value="필요 없어요" sub="45분 안쪽은 물만으로 충분해요" />
          : <Big label="달리는 중 젤" value={plan.count} unit="개" sub={plan.count ? `시간당 ${rate}g${auto && typed === null ? ` · 권장 범위 ${auto.low}~${auto.high}g` : ""}` : "원하면 스포츠음료 몇 모금이면 돼요"} />
      ) : <Waiting />}
      extra={plan && <>
        {plan.times.length > 0 && (
          <div className="tl-list">
            <span className="tl-list-t">먹는 시각(출발부터)</span>
            <ol className="tl-chips">{plan.times.map((at, index) => <li key={at} className="tl-chip-s"><span className="sr-only">{index + 1}번째 </span>{minuteText(at)}</li>)}</ol>
          </div>
        )}
        <ul className="tl-facts">
          <li><b>물</b> 대회 전체 {plan.water.low}~{plan.water.high}L · 시간당 0.4~0.8L, 목마를 때 마셔요</li>
          {plan.salt && <li><b>소금기</b> 2시간이 넘으면 물 대신 스포츠음료를 섞어요</li>}
          <li><b>급수대</b> 젤은 급수대 바로 앞에서 먹고 물로 넘기면 편해요</li>
        </ul>
      </>}
    />
  );
}
