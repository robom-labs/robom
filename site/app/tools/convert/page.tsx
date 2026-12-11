// 러닝 도구 · 트랙 한 바퀴 (/tools/convert/, ⑥-4 정식 주소). 식·출처는 components/tools/tools.ts, 계산은 lib/tools/formulas.ts.
// 옛 주소 /tools/track/ 는 canonical 을 이 주소로 둔다(app/tools/track/page.tsx).
import { TrackTool } from "@/components/tools/TrackTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";

export const metadata = toolMeta("track");

export default function Page() {
  return <ToolPage id="track"><TrackTool /></ToolPage>;
}
