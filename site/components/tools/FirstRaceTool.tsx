"use client";
// 첫 대회 고르기(⑱-9 입문): 지금 이어 달리는 시간 + 주 2 · 3번 → 5K 준비까지 몇 주 + 그 뒤 열리는 5K 대회 3개(로봄 대회 자료).
// 날짜는 2027.01.25 꼴(점 뒤 빈칸 없음): "2027. 01. 25" 는 "2027." 에서 문장이 끝난 것으로 세어진다(check-copy 설명 문장).
import { A } from "@/components/ui/A";
import { RUN_NOW_NAME, firstRace, type RaceLite, type RunNow } from "@/lib/tools-engine/intro";
import { useToday } from "@/lib/use-today";
import { ErrorLine } from "./engine-parts";
import { Choice } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { now: "short", n: "3" };
const SHARE = ["now", "n"] as const;

export function FirstRaceTool({ races, today }: { races: readonly RaceLite[]; today: string }) {
  const { values, set, shareUrl } = useEngineState("first-race", DEFAULTS, SHARE);
  const now = (values.now in RUN_NOW_NAME ? values.now : "short") as RunNow;
  const local = useToday(); // 서버 · 첫 하이드레이션은 구운 날, 브라우저에서 오늘(한국)
  const day = local > today ? local : today;
  const made = firstRace(now, Number(values.n), day, races);
  return (
    <ToolCard
      title="첫 대회 고르기"
      share={shareUrl}
      inputs={<>
        <div className="te-seg4">
          <Choice label="지금 쉬지 않고" options={(Object.keys(RUN_NOW_NAME) as RunNow[]).map((key) => ({ value: key, label: RUN_NOW_NAME[key] }))} value={now} onChange={(v) => set({ now: v })} />
        </div>
        <Choice label="주 몇 번" options={[{ value: "2", label: "2번" }, { value: "3", label: "3번" }]} value={values.n} onChange={(n) => set({ n })} />
      </>}
      result={made.ok
        ? <Big label="5K 준비" value={made.weeks ? `${made.weeks}주 뒤` : "지금"} sub={<span className="tl-num">{made.readyOn.replaceAll("-", ".")}부터</span>} />
        : <ErrorLine>{made.error}</ErrorLine>}
      extra={made.ok && (made.races.length ? (
        <ul className="te-list" aria-label="그때 열리는 5K 대회">
          {made.races.map((race) => <li key={race.id}><A className="te-item" href={`/races/${race.id}/`}><span>{race.name}</span><b>{race.date.slice(5).replace("-", "/")} · {race.sido}</b></A></li>)}
        </ul>
      ) : <span className="te-tag" data-copy="empty">그 뒤 5K 대회 아직 없음</span>)}
    />
  );
}
