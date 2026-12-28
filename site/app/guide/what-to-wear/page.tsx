// 기온별 러닝 복장(/guide/what-to-wear/). 오늘 화면이 쓰는 옷차림 12단계(lib/today-model.ts OUTFIT_STEPS, 24판 §18)를 그대로 보여 준다.
import type { Metadata } from "next";
import { ToolsNav } from "@/components/tools/ToolsNav";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { A, PageHeader, SectionTitle } from "@/components/ui";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import { SEASON_LINKS, WEAR_LINKS } from "@/lib/search-links";
import { ChipRows } from "@/components/seo/ChipRows";
import { OUTFIT_CONDITIONS, OUTFIT_LEVELS, outfitParts } from "@/lib/outfit";
import { OutfitLook } from "@/components/outfit/OutfitLook";
import data from "@/data/outfit-v24.json";
import "@/components/seo/collections.css";

const PATH = "/guide/what-to-wear/";

export const metadata: Metadata = pageMeta({
  title: "기온별 러닝 복장, 겨울부터 여름까지 옷차림",
  description: "영하 12도부터 28도까지, 몇 도에 뭘 입고 뛸지 그림으로 봐요. 윗옷과 바지, 장갑, 모자를 체감 온도 12단계로 나눴어요.",
  path: PATH,
});

export default function WhatToWearPage() {
  return (
    <AppShell active="tools">
      <PageHeader breadcrumb={[{ label: "러닝 도구", href: "/tools/" }, { label: "기온별 러닝 복장" }]} title="기온별 러닝 복장" meta="체감 온도 12단계 · 로봄 오늘 화면과 같은 기준" />
      <p className="cx-intro">달리기 옷은 기온보다 <b>체감 온도</b>로 고르면 덜 틀려요. 뛰다 보면 몸이 데워지니 처음 1km가 조금 쌀쌀한 정도가 알맞아요. 추위를 많이 타면 한 칸 더 추운 쪽 옷을, 더위를 많이 타면 한 칸 더 따뜻한 쪽 옷을 고르세요.</p>

      <section className="cx-sec" aria-labelledby="cx-wear-t">
        <SectionTitle id="cx-wear-t">체감 온도별 옷차림</SectionTitle>
        <ol className="cx-wear">
          {OUTFIT_LEVELS.map((step, index) => (
            <li key={step.id} className="cx-wear-card">
              <h3><A href={WEAR_LINKS[index].href}><span>체감</span> {step.range}</A></h3>
              <OutfitLook pics={(["w", "m"] as const).map((who) => ({ pic: step.pics[who], alt: `${who === "w" ? "여자" : "남자"} 러너: ${step.items.join(", ")}` }))} parts={outfitParts(step, null)} dots={false}>
                <dl className="cx-wear-more">
                  {step.wear.filter(([part]) => part === "바꿔 입기").map(([part, item]) => <div key={part}><dt>{part}</dt><dd>{item}</dd></div>)}
                  {step.carry.length > 0 && <div><dt>챙길 것</dt><dd><ul>{step.carry.map((item) => <li key={item}>{item}</li>)}</ul></dd></div>}
                </dl>
              </OutfitLook>
            </li>
          ))}
        </ol>
      </section>

      <section className="cx-sec" aria-labelledby="cx-extra-t">
        <SectionTitle id="cx-extra-t">이런 날은 더 챙겨요</SectionTitle>
        <div className="cx-wear-pics cx-sit-pics">
          {data.situations.map((sit) => <figure key={sit.id}><img src={sit.pics.w.src} width={sit.pics.w.size[0]} height={sit.pics.w.size[1]} alt={`${sit.when}: ${sit.items.join(", ")}`} loading="lazy" decoding="async" /><figcaption><b>{sit.when.split(" · ")[0]}</b><span>{sit.when.split(" · ").slice(1).join(" · ")}</span></figcaption></figure>)}
        </div>
        <ul className="cx-list cx-extra">
          {OUTFIT_CONDITIONS.map((item) => <li key={item.id}><b>{item.label}</b><span className="cx-when">{item.when}</span><span>{[...item.wear, ...item.carry].join(" · ") || item.tips[0]}{item.wear.length + item.carry.length > 0 && item.tips[0] ? ` — ${item.tips[0]}` : ""}</span></li>)}
        </ul>
      </section>

      <p className="cx-intro cx-after">내 동네의 지금 체감 온도와 오늘 제일 뛰기 좋은 시간은 <A href="/today/">로봄 오늘 화면</A>에서 볼 수 있어요.</p>
      <ChipRows rows={[{ name: "기온", links: WEAR_LINKS }, { name: "계절", links: SEASON_LINKS }]} />
      <ToolsNav current={PATH} />
      <JsonLd graph={[
        {
          "@type": "Article", "@id": `${SITE_ORIGIN}${PATH}#article`, headline: "기온별 러닝 복장, 겨울부터 여름까지 옷차림", inLanguage: "ko-KR", url: `${SITE_ORIGIN}${PATH}`,
          author: { "@id": `${SITE_ORIGIN}/#organization` }, publisher: { "@id": `${SITE_ORIGIN}/#organization` },
        },
        breadcrumbList([{ name: "러닝 도구", path: "/tools/" }, { name: "기온별 러닝 복장", path: PATH }]),
      ]} />
    </AppShell>
  );
}
