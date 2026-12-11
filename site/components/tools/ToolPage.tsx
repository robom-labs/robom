// 러닝 도구 쪽 틀(대개편 11b, 서버에서 그림): 빵부스러기 · 제목 · 설명 한 줄 · 도구 카드(children) · "어떻게 계산했나요"(식·출처·확인한 날) · 다른 도구 줄 · JSON-LD.
// 쪽 파일은 `export const metadata = toolMeta("predict")` + `<ToolPage id="predict"><PredictTool /></ToolPage>` 두 줄.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { A } from "@/components/ui/A";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import { TOOLS_CHECKED, toolById, type RunningTool } from "./tools";
import { ToolsNav } from "./ToolsNav";
import "./page.css";

function need(id: string): RunningTool {
  const tool = toolById(id);
  if (!tool) throw new Error(`러닝 도구 없음: ${id}`);
  return tool;
}

export function toolMeta(id: string): Metadata {
  const tool = need(id);
  return pageMeta({ title: tool.metaTitle, description: tool.metaDescription, path: tool.href });
}

/** 옛 주소 쪽(/tools/training-pace/ 등): canonical 은 새 주소, 검색에서 뺀다(noindex, follow). */
export function movedToolMeta(id: string): Metadata {
  const tool = need(id);
  return pageMeta({ title: tool.metaTitle, description: tool.metaDescription, path: tool.href, index: false });
}

export function ToolPage({ id, children, after }: { id: string; children: ReactNode; after?: ReactNode }) {
  const tool = need(id);
  return (
    <AppShell active="tools">
      <PageHeader breadcrumb={[{ label: "러닝 도구", href: "/tools/" }, { label: tool.title }]} title={tool.title} meta="가입 없이 무료 · 넣은 값은 이 브라우저에 기억해요" />
      <p className="tl-about">{tool.about}</p>
      {children}
      <details className="tl-how">
        <summary>어떻게 계산했나요</summary>
        <div className="tl-how-body">
          <h3>식</h3>
          <ul>{tool.how.map((line) => <li key={line}>{line}</li>)}</ul>
          <h3>출처</h3>
          <ul>{tool.sources.map((source) => <li key={source.label}>{source.href ? <A href={source.href} external>{source.label}</A> : source.label}</li>)}</ul>
          <p className="tl-how-date">식·숫자 확인한 날 {TOOLS_CHECKED} · 모든 계산은 이 브라우저 안에서만 해요(서버로 보내지 않아요).</p>
        </div>
      </details>
      {after}
      <ToolsNav current={tool.href} />
      <JsonLd graph={[
        { "@type": "WebApplication", "@id": `${SITE_ORIGIN}${tool.href}#app`, name: tool.title, description: tool.about, url: `${SITE_ORIGIN}${tool.href}`, applicationCategory: "SportsApplication", operatingSystem: "Web", inLanguage: "ko-KR", isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" } },
        breadcrumbList([{ name: "러닝 도구", path: "/tools/" }, { name: tool.title, path: tool.href }]),
      ]} />
    </AppShell>
  );
}
