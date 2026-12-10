// 러닝 도구 · 러닝머신 속도 (/tools/treadmill/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { TreadmillTool } from "@/components/tools/TreadmillTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("treadmill");

export default function Page() {
  return <ToolPage id="treadmill"><TreadmillTool /></ToolPage>;
}
