// 러닝 도구 · 칼로리 (/tools/calorie/, ⑥-4 정식 주소). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
// 옛 주소 /tools/calories/ 는 canonical 을 이 주소로 둔다(app/tools/calories/page.tsx).
import { CaloriesTool } from "@/components/tools/CaloriesTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("calories");

export default function Page() {
  return <ToolPage id="calories"><CaloriesTool /></ToolPage>;
}
