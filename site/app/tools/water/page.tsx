// 러닝 도구 · water(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/WaterTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { WaterTool } from "@/components/tools/WaterTool";

export const metadata = engineMeta("water");

export default function Page() {
  return <EngineToolPage slug="water"><WaterTool /></EngineToolPage>;
}
