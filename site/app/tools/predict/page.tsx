// 러닝 도구 · 기록 예측 (/tools/predict/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { PredictTool } from "@/components/tools/PredictTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("predict");

export default function Page() {
  return <ToolPage id="predict"><PredictTool /></ToolPage>;
}
