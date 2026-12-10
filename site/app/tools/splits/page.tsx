// 러닝 도구 · 대회 구간표 (/tools/splits/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { SplitsTool } from "@/components/tools/SplitsTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("splits");

export default function Page() {
  return <ToolPage id="splits"><SplitsTool /></ToolPage>;
}
