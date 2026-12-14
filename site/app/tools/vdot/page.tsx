// 러닝 도구 · 훈련 페이스 (/tools/vdot/, ⑥-4 정식 주소). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
// 옛 주소 /tools/training-pace/ 는 canonical 을 이 주소로 둔다(app/tools/training-pace/page.tsx).
import { TrainingPaceTool } from "@/components/tools/TrainingPaceTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("training");

export default function Page() {
  return <ToolPage id="training"><TrainingPaceTool /></ToolPage>;
}
