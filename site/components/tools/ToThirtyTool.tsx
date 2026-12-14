"use client";
// 30분 달리기까지(⑱-9 입문): 지금 이어 달리는 시간 + 주 2 · 3번 → 몇 주(⑱-2 초보 프로그램 길이) · 계단 그림.
import { RUN_NOW_NAME, toThirty, type RunNow } from "@/lib/tools-engine/intro";
import { ErrorLine } from "./engine-parts";
import { Choice } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { now: "short", n: "3" };
const SHARE = ["now", "n"] as const;

export function ToThirtyTool() {
  const { values, set, shareUrl } = useEngineState("to-30min", DEFAULTS, SHARE);
  const now = (values.now in RUN_NOW_NAME ? values.now : "short") as RunNow;
  const made = toThirty(now, Number(values.n));
  return (
    <ToolCard
      title="30분 달리기까지"
      share={shareUrl}
      inputs={<>
        <div className="te-seg4">
          <Choice label="지금 쉬지 않고" options={(Object.keys(RUN_NOW_NAME) as RunNow[]).map((key) => ({ value: key, label: RUN_NOW_NAME[key] }))} value={now} onChange={(v) => set({ now: v })} />
        </div>
        <Choice label="주 몇 번" options={[{ value: "2", label: "2번" }, { value: "3", label: "3번" }]} value={values.n} onChange={(n) => set({ n })} />
      </>}
      result={made.ok ? (made.weeks
        ? <Big label="30분 달리기까지" value={made.weeks} unit="주" sub={<span className="tl-num">달리는 날 {made.sessions}번</span>} />
        : <Big label="30분 달리기" value="이미 OK" sub={<span className="te-tag" data-tone="good">다음: 5K 첫 완주</span>} />)
        : <ErrorLine>{made.error}</ErrorLine>}
      extra={made.ok && made.weeks > 0 && (
        <ol className="te-steps" aria-label="주차 계단">
          {Array.from({ length: made.weeks }, (_, i) => <li key={i} className="te-step" style={{ height: `${2 + (i + 1) * (6 / made.weeks)}rem` }}><span className="tl-num">{i + 1}</span></li>)}
        </ol>
      )}
    />
  );
}
