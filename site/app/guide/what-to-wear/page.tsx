// 기온별 러닝 복장(/guide/what-to-wear/). 오늘 화면이 쓰는 옷차림 12단계(lib/today-model.ts OUTFIT_STEPS, 24판 §18)를 그대로 보여 준다.
import type { Metadata } from "next";
import { ToolsNav } from "@/components/tools/ToolsNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { A, PageHeader, SectionTitle } from "@/components/ui";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import { OUTFIT_STEPS } from "@/lib/today-model";
import "@/components/seo/collections.css";

const PATH = "/guide/what-to-wear/";

export const metadata: Metadata = pageMeta({
  title: "기온별 러닝 복장 · 체감 온도 12단계 옷차림",
  description: "영하 12도 아래부터 28도 위까지 체감 온도 12단계별 러닝 옷차림. 머리·윗옷·겉옷·장갑·아래옷·양말을 한눈에, 비·밤·바람 부는 날 더 챙길 것까지.",
  path: PATH,
});

const EXTRA = [
  { when: "비 올 확률 40% 이상", add: "방수 모자 · 얇은 방수 재킷" },
  { when: "해 진 뒤 · 해 뜨기 전", add: "반사 조끼 · 라이트" },
  { when: "바람 초속 6m 이상 · 체감 4° 이상", add: "바람막이" },
];

export default function WhatToWearPage() {
  return (
    <AppShell active="tools">
      <PageHeader breadcrumb={[{ label: "러닝 도구", href: "/tools/" }, { label: "기온별 러닝 복장" }]} title="기온별 러닝 복장" meta="체감 온도 12단계 · 로봄 오늘 화면과 같은 기준" />
      <p className="cx-intro">달리기 옷은 기온보다 <b>체감 온도</b>로 고르면 덜 틀려요. 뛰다 보면 몸이 데워지니 처음 1km가 조금 쌀쌀한 정도가 알맞아요. 추위를 많이 타면 한 칸 더 추운 쪽 옷을, 더위를 많이 타면 한 칸 더 따뜻한 쪽 옷을 고르세요.</p>

      <section className="cx-sec" aria-labelledby="cx-wear-t">
        <SectionTitle id="cx-wear-t">체감 온도별 옷차림</SectionTitle>
        <ol className="cx-wear">
          {OUTFIT_STEPS.map((step) => (
            <li key={step.range} className="cx-wear-card">
              <h3><span>체감</span> {step.range}</h3>
              <dl>
                {step.items.map(([part, item]) => (
                  <div key={part}><dt>{part}</dt><dd>{item}</dd></div>
                ))}
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <section className="cx-sec" aria-labelledby="cx-extra-t">
        <SectionTitle id="cx-extra-t">이런 날은 더 챙겨요</SectionTitle>
        <ul className="cx-list cx-extra">
          {EXTRA.map((item) => <li key={item.when}><b>{item.add}</b><span>{item.when}</span></li>)}
        </ul>
      </section>

      <p className="cx-intro cx-after">내 동네의 지금 체감 온도와 오늘 제일 뛰기 좋은 시간은 <A href="/today/">로봄 오늘 화면</A>에서 볼 수 있어요.</p>
      <ToolsNav current={PATH} />
      <JsonLd graph={[
        {
          "@type": "Article", "@id": `${SITE_ORIGIN}${PATH}#article`, headline: "기온별 러닝 복장 · 체감 온도 12단계 옷차림", inLanguage: "ko-KR", url: `${SITE_ORIGIN}${PATH}`,
          author: { "@id": `${SITE_ORIGIN}/#organization` }, publisher: { "@id": `${SITE_ORIGIN}/#organization` },
        },
        breadcrumbList([{ name: "러닝 도구", path: "/tools/" }, { name: "기온별 러닝 복장", path: PATH }]),
      ]} />
    </AppShell>
  );
}
