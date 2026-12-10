// 러닝 도구 · 더위·추위 페이스 (/tools/heat/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { HeatTool } from "@/components/tools/HeatTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("heat");

export default function Page() {
  return <ToolPage id="heat"><HeatTool /></ToolPage>;
}
