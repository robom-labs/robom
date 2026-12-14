// 러닝 도구 · my-5k(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/My5kTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { My5kTool } from "@/components/tools/My5kTool";

export const metadata = engineMeta("my-5k");

export default function Page() {
  return <EngineToolPage slug="my-5k"><My5kTool /></EngineToolPage>;
}
