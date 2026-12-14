// 러닝 도구 · cheer(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/CheerTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { CheerTool } from "@/components/tools/CheerTool";

export const metadata = engineMeta("cheer");

export default function Page() {
  return <EngineToolPage slug="cheer"><CheerTool /></EngineToolPage>;
}
