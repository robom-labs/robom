// 러닝 도구 · week-days(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/WeekDaysTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { WeekDaysTool } from "@/components/tools/WeekDaysTool";

export const metadata = engineMeta("week-days");

export default function Page() {
  return <EngineToolPage slug="week-days"><WeekDaysTool /></EngineToolPage>;
}
