// 러닝 도구 · steps-km(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/StepsKmTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { StepsKmTool } from "@/components/tools/StepsKmTool";

export const metadata = engineMeta("steps-km");

export default function Page() {
  return <EngineToolPage slug="steps-km"><StepsKmTool /></EngineToolPage>;
}
