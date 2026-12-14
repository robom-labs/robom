// 러닝 도구 · walk-run(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/WalkRunTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { WalkRunTool } from "@/components/tools/WalkRunTool";

export const metadata = engineMeta("walk-run");

export default function Page() {
  return <EngineToolPage slug="walk-run"><WalkRunTool /></EngineToolPage>;
}
