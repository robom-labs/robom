// 러닝 도구 · after-meal(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/AfterMealTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { AfterMealTool } from "@/components/tools/AfterMealTool";

export const metadata = engineMeta("after-meal");

export default function Page() {
  return <EngineToolPage slug="after-meal"><AfterMealTool /></EngineToolPage>;
}
