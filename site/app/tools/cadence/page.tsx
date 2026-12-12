// 러닝 도구 · 케이던스·보폭 (/tools/cadence/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { CadenceTool } from "@/components/tools/CadenceTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("cadence");

export default function Page() {
  return <ToolPage id="cadence"><CadenceTool /></ToolPage>;
}
