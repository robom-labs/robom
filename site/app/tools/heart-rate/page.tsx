// 러닝 도구 · 심박 구간 (/tools/heart-rate/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { HeartRateTool } from "@/components/tools/HeartRateTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("heart");

export default function Page() {
  return <ToolPage id="heart"><HeartRateTool /></ToolPage>;
}
