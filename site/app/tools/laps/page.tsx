// 러닝 도구 · laps(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/LapsTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { LapsTool } from "@/components/tools/LapsTool";

export const metadata = engineMeta("laps");

export default function Page() {
  return <EngineToolPage slug="laps"><LapsTool /></EngineToolPage>;
}
