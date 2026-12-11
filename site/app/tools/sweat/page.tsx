// 러닝 도구 · sweat(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/SweatTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { SweatTool } from "@/components/tools/SweatTool";

export const metadata = engineMeta("sweat");

export default function Page() {
  return <EngineToolPage slug="sweat"><SweatTool /></EngineToolPage>;
}
