// 러닝 도구 · first-kit(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/FirstKitTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { FirstKitTool } from "@/components/tools/FirstKitTool";

export const metadata = engineMeta("first-kit");

export default function Page() {
  return <EngineToolPage slug="first-kit"><FirstKitTool /></EngineToolPage>;
}
