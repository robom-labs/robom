// 러닝 도구 · gap(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/GapTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { GapTool } from "@/components/tools/GapTool";

export const metadata = engineMeta("gap");

export default function Page() {
  return <EngineToolPage slug="gap"><GapTool /></EngineToolPage>;
}
