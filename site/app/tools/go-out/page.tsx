// 러닝 도구 · go-out(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/GoOutTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { GoOutTool } from "@/components/tools/GoOutTool";

export const metadata = engineMeta("go-out");

export default function Page() {
  return <EngineToolPage slug="go-out"><GoOutTool /></EngineToolPage>;
}
