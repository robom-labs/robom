// 러닝 도구 모음(/tools/, ⑱-9): 탭 3개(처음 · 공통 · 고수) → 칸. 목록은 lib/tools-engine/registry.ts(쪽이 열린 것만 — components/tools/open-pages.ts).
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { copyOf } from "@/components/tools/engine-copy";
import { isOpenTool, openToolHref } from "@/components/tools/open-pages";
import { ToolTabs, type ToolTile } from "@/components/tools/ToolTabs";
import { TOOL_TIERS, toolsOfTier, type ToolTier } from "@/lib/tools-engine/registry";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import "@/components/tools/page.css";
import "@/components/tools/engine.css";

const PATH = "/tools/";

const TILES = Object.fromEntries(TOOL_TIERS.map((tier) => [tier, toolsOfTier(tier).filter((tool) => isOpenTool(tool.slug)).map((tool): ToolTile => {
  const copy = copyOf(tool.slug);
  return { slug: tool.slug, href: openToolHref(tool.slug), title: tool.title, sub: copy.sub, glyph: copy.glyph, ...(tool.tier !== tier ? { from: tool.tier } : {}) };
})])) as Record<ToolTier, ToolTile[]>;
const ALL = [...new Map(TOOL_TIERS.flatMap((tier) => TILES[tier]).map((tile) => [tile.href, tile])).values()];

export const metadata: Metadata = pageMeta({
  title: "러닝 도구 · 걷기·달리기 타이머 · 페이스 계산기 · 기록 예측 · 심박 구간",
  description: "처음 달리는 사람을 위한 걷기·달리기 타이머 · 몇 바퀴 · 해 지기 전에부터 페이스 계산기 · 기록 예측 · 훈련 페이스 · 심박 구간까지. 처음 · 공통 · 고수 탭으로 나눈 로봄 러닝 도구, 가입 없이 무료예요.",
  path: PATH,
});

export default function ToolsPage() {
  return (
    <AppShell active="tools">
      <PageHeader title="러닝 도구" meta={`${ALL.length}가지 · 가입 없이 무료`} />
      <ToolTabs tiles={TILES} />
      <JsonLd graph={[
        { "@type": "CollectionPage", "@id": `${SITE_ORIGIN}${PATH}#page`, name: "러닝 도구", url: `${SITE_ORIGIN}${PATH}`, inLanguage: "ko-KR", hasPart: ALL.map((tile) => ({ "@type": "WebPage", name: tile.title, url: `${SITE_ORIGIN}${tile.href}` })) },
        breadcrumbList([{ name: "러닝 도구", path: PATH }]),
      ]} />
    </AppShell>
  );
}
