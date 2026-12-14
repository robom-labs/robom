// 러닝 도구 · load(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/LoadTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { LoadTool } from "@/components/tools/LoadTool";

export const metadata = engineMeta("load");

export default function Page() {
  return <EngineToolPage slug="load"><LoadTool /></EngineToolPage>;
}
