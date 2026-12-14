// 옛 주소 /tools/training-pace/ → 정식 주소 /tools/vdot/(⑥-4). 정적 배포라 서버 넘김(301)이 없어, 옮긴 시·도 쪽(/places/gwangju/)과 같은 방식으로
// canonical 은 새 주소 · 검색에서 뺌(noindex, follow) · 사이트맵에 없음(scripts/site-routes.mjs movedToolRoutes). 쪽에는 새 주소 링크만(components/tools/MovedToolPage.tsx).
import { MovedToolPage } from "@/components/tools/MovedToolPage";
import { movedToolMeta } from "@/components/tools/ToolPage";

export const metadata = movedToolMeta("training");

export default function Page() {
  return <MovedToolPage id="training" />;
}
