// 러닝 도구 모음(/tools/, 대개편 11b). 아이콘 + 이름 격자(계산기 11 + 기온별 러닝 복장). 목록은 components/tools/tools.ts 하나.
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { Glyph } from "@/components/icons";
import { PageHeader } from "@/components/ui";
import { Card } from "@/components/ui/ds";
import { RUNNING_TOOLS, TOOL_LINKS } from "@/components/tools/tools";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import "@/components/tools/page.css";

const PATH = "/tools/";
const ALL = [...RUNNING_TOOLS, ...TOOL_LINKS];

export const metadata: Metadata = pageMeta({
  title: "러닝 도구 · 페이스 계산기·기록 예측·심박 구간·구간표",
  description: "페이스 계산기, 기록 예측, 훈련 페이스, 심박 구간, 대회 구간표, 물·젤 계획, 러닝머신 속도, 더위 페이스, 트랙 랩타임, 케이던스, 칼로리, 기온별 복장. 가입 없이 무료로 쓰는 로봄 러닝 도구 모음이에요.",
  path: PATH,
});

export default function ToolsPage() {
  return (
    <AppShell active="tools">
      <PageHeader title="러닝 도구" meta={`${ALL.length}가지 · 가입 없이 무료 · 넣은 값은 이 브라우저에 기억해요`} />
      <ul className="tl-grid">
        {ALL.map((tool) => (
          <li key={tool.href}>
            <Card className="tl-card" href={tool.href}>
              <span className="tl-card-ic" aria-hidden="true"><Glyph name={tool.glyph} size={26} /></span>
              <b className="tl-card-t">{tool.title}</b>
              <span className="tl-card-s">{tool.sub}</span>
            </Card>
          </li>
        ))}
      </ul>
      <JsonLd graph={[
        { "@type": "CollectionPage", "@id": `${SITE_ORIGIN}${PATH}#page`, name: "러닝 도구", url: `${SITE_ORIGIN}${PATH}`, inLanguage: "ko-KR", hasPart: ALL.map((tool) => ({ "@type": "WebPage", name: tool.title, url: `${SITE_ORIGIN}${tool.href}` })) },
        breadcrumbList([{ name: "러닝 도구", path: PATH }]),
      ]} />
    </AppShell>
  );
}
