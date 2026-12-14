// 러닝 도구 · vo2max(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/Vo2maxTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { Vo2maxTool } from "@/components/tools/Vo2maxTool";

export const metadata = engineMeta("vo2max");

export default function Page() {
  return <EngineToolPage slug="vo2max"><Vo2maxTool /></EngineToolPage>;
}
