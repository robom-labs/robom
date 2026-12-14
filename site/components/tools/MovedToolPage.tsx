// 옛 도구 주소(옛 #128: /tools/training-pace/ · /tools/track/ · /tools/calories/) → ⑥-4 정식 주소.
// 정적 배포라 서버 넘김(301)이 없어 옮긴 시·도 쪽(/places/gwangju/)처럼 canonical 은 새 주소 · 검색에서 뺌(noindex, follow) · 사이트맵에 없음.
// 같은 도구를 두 곳에 그리지 않고 제목 + 새 주소 링크 하나만(받은 ?값 그대로).
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { MovedLink } from "./MovedLink";
import { toolById } from "./tools";

export function MovedToolPage({ id }: { id: string }) {
  const tool = toolById(id);
  if (!tool) throw new Error(`러닝 도구 없음: ${id}`);
  return (
    <AppShell active="tools">
      <PageHeader breadcrumb={[{ label: "러닝 도구", href: "/tools/" }, { label: tool.title }]} title={tool.title} meta="새 주소" />
      <p><MovedLink to={tool.href} label={`${tool.title} 열기`} /></p>
    </AppShell>
  );
}
