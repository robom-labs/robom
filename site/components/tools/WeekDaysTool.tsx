"use client";
// 주 몇 번 · 무슨 요일(⑱-9 입문): 주 2 · 3 · 4번 + 안 되는 요일 → 요일 7칸(이틀 연달아 없음).
import { WEEKDAY, pickRunDays } from "@/lib/tools-engine/intro";
import { ErrorLine, Toggles } from "./engine-parts";
import { Choice } from "./fields";
import { ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { n: "3", off: "" };
const SHARE = ["n", "off"] as const;

export function WeekDaysTool() {
  const { values, set, shareUrl } = useEngineState("week-days", DEFAULTS, SHARE);
  const off = values.off.split(",").filter((s) => /^[0-6]$/.test(s)).map(Number);
  const made = pickRunDays(Number(values.n), off);
  return (
    <ToolCard
      title="주 몇 번 · 무슨 요일"
      share={shareUrl}
      inputs={<>
        <Choice label="주 몇 번" options={["2", "3", "4"].map((n) => ({ value: n, label: `${n}번` }))} value={values.n} onChange={(n) => set({ n })} />
        <Toggles label="안 되는 요일" options={WEEKDAY.map((label, value) => ({ value, label }))} value={off} onChange={(next) => set({ off: [...next].sort().join(",") })} />
      </>}
      result={made.ok ? (
        <ol className="te-week" aria-label="이번 주">
          {WEEKDAY.map((label, day) => {
            const run = made.days.includes(day);
            return <li key={label} className="te-day" data-run={run ? "" : undefined}><b>{label}</b><small>{run ? "달리기" : off.includes(day) ? "안 됨" : "쉬기"}</small></li>;
          })}
        </ol>
      ) : <ErrorLine>{made.error}</ErrorLine>}
    />
  );
}
