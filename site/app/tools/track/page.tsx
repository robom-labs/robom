// 러닝 도구 · 트랙 한 바퀴 (/tools/track/, 대개편 11b). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
import { TrackTool } from "@/components/tools/TrackTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("track");

export default function Page() {
  return <ToolPage id="track"><TrackTool /></ToolPage>;
}
