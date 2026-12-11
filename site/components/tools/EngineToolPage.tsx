// 새 러닝 도구 쪽 틀(⑱-9 · ⑱-15): 빵부스러기 · 제목 · 도구 카드(children) · 어떻게(조각) · 같은 탭 도구 줄 · JSON-LD.
// 설명 문장은 쓰지 않는다(④-1, check-copy). 쪽 파일은 `export const metadata = engineMeta("laps")` + `<EngineToolPage slug="laps"><LapsTool /></EngineToolPage>`.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Glyph } from "@/components/icons";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { A } from "@/components/ui/A";
import { TOOL_TIER_NAME, toolBySlug, toolsOfTier, type ToolDef } from "@/lib/tools-engine/registry";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import { copyOf } from "./engine-copy";
import { isOpenTool, openToolHref } from "./open-pages";
import "./page.css";
import "./engine.css";

/** 근거 줄의 "외. " 같은 마침표는 가운뎃점으로(문장으로 읽히지 않게). */
const plain = (label: string) => label.replace(/\.\s+/g, " · ").replace(/\.$/, "");

function need(slug: string): ToolDef {
  const tool = toolBySlug(slug);
  if (!tool || !tool.ready) throw new Error(`러닝 도구 없음: ${slug}`);
  return tool;
}

export function engineMeta(slug: string): Metadata {
  const tool = need(slug);
  const copy = copyOf(slug);
  return pageMeta({ title: copy.metaTitle ?? tool.title, description: copy.metaDescription ?? `${tool.title} · 로봄 러닝 도구`, path: openToolHref(slug) });
}

export function EngineToolPage({ slug, children }: { slug: string; children: ReactNode }) {
  const tool = need(slug);
  const copy = copyOf(slug);
  const href = openToolHref(slug);
  const nav = toolsOfTier(tool.tier).filter((item) => isOpenTool(item.slug));
  return (
    <AppShell active="tools">
      <PageHeader breadcrumb={[{ label: "러닝 도구", href: `/tools/?tab=${tool.tier}` }, { label: tool.title }]} title={tool.title} meta={`${TOOL_TIER_NAME[tool.tier]} · 가입 없이 무료 · 이 기기에만 저장`} />
      <div className="te-frame">
        {children}
        {(copy.how?.length || copy.basis?.length) ? (
          <details className="tl-how">
            <summary>어떻게 계산했나</summary>
            <div className="tl-how-body">
              {copy.how?.length ? <ul>{copy.how.map((line) => <li key={line}>{line}</li>)}</ul> : null}
              {copy.basis?.length ? <><h3>근거</h3><ul>{copy.basis.map((item) => <li key={item.label}>{item.href ? <A href={item.href} external>{plain(item.label)}</A> : plain(item.label)}</li>)}</ul></> : null}
            </div>
          </details>
        ) : null}
        <nav className="tl-more" aria-labelledby="te-more-t">
          <h2 className="tl-more-t" id="te-more-t">{TOOL_TIER_NAME[tool.tier]} 도구</h2>
          <ul className="tl-more-list">
            <li><A className="tl-more-link" href={`/tools/?tab=${tool.tier}`}>모두 보기</A></li>
            {nav.map((item) => {
              const to = openToolHref(item.slug);
              return <li key={item.slug}><A className="tl-more-link" href={to} aria-current={to === href ? "page" : undefined}><Glyph name={copyOf(item.slug).glyph} size={18} aria-hidden="true" />{item.title}</A></li>;
            })}
          </ul>
        </nav>
      </div>
      <JsonLd graph={[
        { "@type": "WebApplication", "@id": `${SITE_ORIGIN}${href}#app`, name: tool.title, description: copy.metaDescription ?? tool.title, url: `${SITE_ORIGIN}${href}`, applicationCategory: "SportsApplication", operatingSystem: "Web", inLanguage: "ko-KR", isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" } },
        breadcrumbList([{ name: "러닝 도구", path: "/tools/" }, { name: tool.title, path: href }]),
      ]} />
    </AppShell>
  );
}
