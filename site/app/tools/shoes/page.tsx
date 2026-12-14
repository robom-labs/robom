// 러닝 도구 · shoes(⑱-9). 계산은 lib/tools-engine, 화면은 components/tools/ShoesTool.tsx.
import { EngineToolPage, engineMeta } from "@/components/tools/EngineToolPage";
import { ShoesTool } from "@/components/tools/ShoesTool";

export const metadata = engineMeta("shoes");

export default function Page() {
  return <EngineToolPage slug="shoes"><ShoesTool /></EngineToolPage>;
}
