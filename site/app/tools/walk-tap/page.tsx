// 러닝 도구 · walk-tap(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/WalkTapTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { WalkTapTool } from "@/components/tools/WalkTapTool";

export const metadata = engineMeta("walk-tap");

export default function Page() {
  return <EngineToolPage slug="walk-tap"><WalkTapTool /></EngineToolPage>;
}
