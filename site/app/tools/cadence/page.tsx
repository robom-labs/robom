// 러닝 도구 · 케이던스·보폭 + 메트로놈(⑱-9 "케이던스 · 메트로놈") (/tools/cadence/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { CadenceTool } from "@/components/tools/CadenceTool";
import { MetronomeTool } from "@/components/tools/MetronomeTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("cadence");

export default function Page() {
  return <ToolPage id="cadence" after={<div className="tl-sec"><MetronomeTool /></div>}><CadenceTool /></ToolPage>;
}
