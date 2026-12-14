// 러닝 도구 · walk-vs-run(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/WalkVsRunTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { WalkVsRunTool } from "@/components/tools/WalkVsRunTool";

export const metadata = engineMeta("walk-vs-run");

export default function Page() {
  return <EngineToolPage slug="walk-vs-run"><WalkVsRunTool /></EngineToolPage>;
}
