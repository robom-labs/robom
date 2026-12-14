// 옛 도구 주소(옛 #128: /tools/training-pace/ · /tools/track/ · /tools/calories/) → ⑥-4 정식 주소.
// 정적 배포라 서버 넘김(301)이 없어 옮긴 시·도 쪽(/places/gwangju/)처럼 canonical 은 새 주소 · 검색에서 뺌(noindex, follow) · 사이트맵에 없음.
// 같은 도구를 두 곳에 그리지 않고 제목 + 새 주소 링크 하나만(받은 ?값 그대로).
// 넘김은 쪽 글 안의 작은 스크립트가 바로 한다(lib/launch 의 /premium/ · /refund/ 넘김과 같은 꼴) — 하이드레이션을 기다리지 않아
// 앱 스크립트가 늦거나 못 떠도 넘어간다(b10 fitcheck not-redirect). MovedLink 의 effect 와 링크는 그 뒤 예비.
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { MovedLink } from "./MovedLink";
import { toolById } from "./tools";

/** 열리자마자 새 주소로(받은 ?… · #… 그대로, location.replace 라 뒤로 가기에 옛 주소가 안 남음). */
export const movedToolScript = (to: string) => `location.replace(${JSON.stringify(to)}+location.search+location.hash)`;

export function MovedToolPage({ id }: { id: string }) {
  const tool = toolById(id);
  if (!tool) throw new Error(`러닝 도구 없음: ${id}`);
  return (
    <AppShell active="tools">
      <script dangerouslySetInnerHTML={{ __html: movedToolScript(tool.href) }} />
      <PageHeader breadcrumb={[{ label: "러닝 도구", href: "/tools/" }, { label: tool.title }]} title={tool.title} meta="새 주소" />
      <p><MovedLink to={tool.href} label={`${tool.title} 열기`} /></p>
    </AppShell>
  );
}
