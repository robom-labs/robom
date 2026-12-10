// 러닝 도구 · 칼로리 (/tools/calories/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { CaloriesTool } from "@/components/tools/CaloriesTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("calories");

export default function Page() {
  return <ToolPage id="calories"><CaloriesTool /></ToolPage>;
}
