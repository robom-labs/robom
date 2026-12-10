// 러닝 도구 · 훈련 페이스 (/tools/training-pace/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { TrainingPaceTool } from "@/components/tools/TrainingPaceTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("training");

export default function Page() {
  return <ToolPage id="training"><TrainingPaceTool /></ToolPage>;
}
