// 러닝 도구 · taper(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/TaperTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { TaperTool } from "@/components/tools/TaperTool";

export const metadata = engineMeta("taper");

export default function Page() {
  return <EngineToolPage slug="taper"><TaperTool /></EngineToolPage>;
}
