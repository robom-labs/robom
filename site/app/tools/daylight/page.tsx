// 러닝 도구 · daylight(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/DaylightTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { DaylightTool } from "@/components/tools/DaylightTool";

export const metadata = engineMeta("daylight");

export default function Page() {
  return <EngineToolPage slug="daylight"><DaylightTool /></EngineToolPage>;
}
