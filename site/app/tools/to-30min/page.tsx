// 러닝 도구 · to-30min(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/ToThirtyTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { ToThirtyTool } from "@/components/tools/ToThirtyTool";

export const metadata = engineMeta("to-30min");

export default function Page() {
  return <EngineToolPage slug="to-30min"><ToThirtyTool /></EngineToolPage>;
}
