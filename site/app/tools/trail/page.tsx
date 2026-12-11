// 러닝 도구 · trail(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/TrailTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { TrailTool } from "@/components/tools/TrailTool";

export const metadata = engineMeta("trail");

export default function Page() {
  return <EngineToolPage slug="trail"><TrailTool /></EngineToolPage>;
}
