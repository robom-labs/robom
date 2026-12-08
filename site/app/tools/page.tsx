// 러닝 도구 모음(/tools/, REVISION §56). 왼쪽 메뉴 "둘러보기 › 러닝 도구". 대회 화면 아래 있던 도구 링크를 여기로 모았다.
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { IconChevronRight } from "@/components/icons";
import { A, PageHeader } from "@/components/ui";
import { RUNNING_TOOLS } from "@/components/tools/tools";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import "@/components/seo/collections.css";
import "./tools.css";

const PATH = "/tools/";

export const metadata: Metadata = pageMeta({
  title: "러닝 도구 · 페이스 계산기와 기온별 러닝 복장",
  description: "목표 기록으로 1km 페이스와 구간 시각을 계산하는 페이스 계산기, 체감 온도 12단계 기온별 러닝 복장. 가입 없이 무료로 쓰는 로봄 러닝 도구 모음이에요.",
  path: PATH,
});

export default function ToolsPage() {
  return (
    <AppShell active="tools">
      <PageHeader title="러닝 도구" meta={`${RUNNING_TOOLS.length}가지 · 가입 없이 무료`} />
      <ul className="tl-grid">
        {RUNNING_TOOLS.map((tool) => (
          <li key={tool.href}>
            <A className="ui-card tl-card" href={tool.href}>
              <span className="tl-t"><b>{tool.title}</b><small>{tool.sub}</small></span>
              <span className="tl-about">{tool.about}</span>
              <span className="tl-go">열기<IconChevronRight size={16} /></span>
            </A>
          </li>
        ))}
      </ul>
      <JsonLd graph={[
        { "@type": "CollectionPage", "@id": `${SITE_ORIGIN}${PATH}#page`, name: "러닝 도구", url: `${SITE_ORIGIN}${PATH}`, inLanguage: "ko-KR", hasPart: RUNNING_TOOLS.map((tool) => ({ "@type": "WebPage", name: tool.title, url: `${SITE_ORIGIN}${tool.href}` })) },
        breadcrumbList([{ name: "러닝 도구", path: PATH }]),
      ]} />
    </AppShell>
  );
}
