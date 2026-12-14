// 러닝 도구 · cutoff(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/CutoffTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { CutoffTool } from "@/components/tools/CutoffTool";

export const metadata = engineMeta("cutoff");

export default function Page() {
  return <EngineToolPage slug="cutoff"><CutoffTool /></EngineToolPage>;
}
