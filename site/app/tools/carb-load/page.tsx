// 러닝 도구 · carb-load(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/CarbLoadTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { CarbLoadTool } from "@/components/tools/CarbLoadTool";

export const metadata = engineMeta("carb-load");

export default function Page() {
  return <EngineToolPage slug="carb-load"><CarbLoadTool /></EngineToolPage>;
}
