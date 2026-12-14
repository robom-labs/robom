// 러닝 도구 · shoe-pick(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/ShoePickTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { ShoePickTool } from "@/components/tools/ShoePickTool";

export const metadata = engineMeta("shoe-pick");

export default function Page() {
  return <EngineToolPage slug="shoe-pick"><ShoePickTool /></EngineToolPage>;
}
