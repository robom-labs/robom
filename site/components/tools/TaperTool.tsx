"use client";
// D-day · 테이퍼(⑱-9 공통): 대회 날 + 거리 + 가장 많이 달린 주 → 남은 날 · 마지막 2~3주 주간 거리.
// 날짜는 2027.01.25 꼴(점 뒤 빈칸 없음): "2027. 01. 25" 는 "2027." 에서 문장이 끝난 것으로 세어진다(check-copy 설명 문장).
import { taperPlan } from "@/lib/tools-engine/race";
import { useToday } from "@/lib/use-today";
import { ErrorLine } from "./engine-parts";
import { NumberField } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { d: "", km: "42.195", wk: "50" };
const SHARE = ["d", "km", "wk"] as const;
const addDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

export function TaperTool() {
  const { values, set, shareUrl } = useEngineState("taper", DEFAULTS, SHARE);
  const today = useToday(); // 서버 · 첫 하이드레이션은 구운 날, 브라우저에서 오늘(한국)
  const race = values.d || addDays(today, 42);
  const made = taperPlan(race, today, Number(values.km), Number(values.wk));
  return (
    <ToolCard
      title="D-day · 테이퍼"
      share={shareUrl}
      inputs={<>
        <div className="te-time tl-field">
          <label className="tl-label" htmlFor="te-race-day">대회 날</label>
          <input id="te-race-day" type="date" value={race} onChange={(event) => set({ d: event.target.value })} />
        </div>
        <NumberField label="거리" hint="하프 21.0975 · 풀 42.195" unit="km" decimal value={values.km} onChange={(km) => set({ km })} />
        <NumberField label="가장 많이 달린 주" unit="km" decimal value={values.wk} onChange={(wk) => set({ wk })} />
      </>}
      result={made.ok ? <Big label="대회까지" value={`D-${made.dday}`} sub={<span className="tl-num">{race.replaceAll("-", ".")}</span>} /> : <ErrorLine>{made.error}</ErrorLine>}
      extra={made.ok && (
        <ol className="te-list" aria-label="줄이는 주">
          {made.weeks.map((week) => <li key={week.to} className="te-item"><span>{week.from.slice(5).replace("-", "/")}~{week.to.slice(5).replace("-", "/")}</span><b>{week.km}km · {Math.round(week.ratio * 100)}%</b></li>)}
        </ol>
      )}
    />
  );
}
