// 러닝 도구 · 물·젤 계획 (/tools/fuel/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { FuelTool } from "@/components/tools/FuelTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("fuel");

export default function Page() {
  return <ToolPage id="fuel"><FuelTool /></ToolPage>;
}
