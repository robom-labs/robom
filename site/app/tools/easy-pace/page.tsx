// 러닝 도구 · easy-pace(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/EasyPaceTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { EasyPaceTool } from "@/components/tools/EasyPaceTool";

export const metadata = engineMeta("easy-pace");

export default function Page() {
  return <EngineToolPage slug="easy-pace"><EasyPaceTool /></EngineToolPage>;
}
