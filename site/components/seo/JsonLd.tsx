// 검색용 구조화 데이터 한 덩어리(@graph). 빵부스러기·목록·장소 꼬리표를 쪽마다 같은 모양으로 넣는다(SEO_PLAN 4-2).
import { breadcrumbList, jsonLdText } from "@/lib/seo";

export function JsonLd({ graph }: { graph: readonly object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(graph) }} />;
}

/** 빵부스러기 꼬리표만(첫 칸 로봄은 저절로 붙는다). */
export function BreadcrumbLd({ items }: { items: readonly { name: string; path: string }[] }) {
  return <JsonLd graph={[breadcrumbList(items)]} />;
}
