// 러닝 도구 · warmup(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/WarmupTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { WarmupTool } from "@/components/tools/WarmupTool";

export const metadata = engineMeta("warmup");

export default function Page() {
  return <EngineToolPage slug="warmup"><WarmupTool /></EngineToolPage>;
}
