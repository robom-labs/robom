// 러닝 도구 · reverse-goal(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/ReverseGoalTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { ReverseGoalTool } from "@/components/tools/ReverseGoalTool";

export const metadata = engineMeta("reverse-goal");

export default function Page() {
  return <EngineToolPage slug="reverse-goal"><ReverseGoalTool /></EngineToolPage>;
}
