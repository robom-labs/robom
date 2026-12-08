// 페이스 계산기(/tools/pace/). 대회 상세의 목표·구간 페이스 계산기를 따로 쓴다 + 페이스별 완주 기록 표(계산한 값, 지어낸 기록 없음).
import type { Metadata } from "next";
import { CollectionNav } from "@/components/seo/RaceCollection";
import { JsonLd } from "@/components/seo/JsonLd";
import { STANDARD_DISTANCES } from "@/components/race-detail/pace";
import { PaceCalculator } from "@/components/race-detail/PaceCalculator";
import { AppShell } from "@/components/shell";
import { A, Card, PageHeader, SectionTitle } from "@/components/ui";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import "@/components/seo/collections.css";

const PATH = "/tools/pace/";

export const metadata: Metadata = pageMeta({
  title: "러닝 페이스 계산기 · 마라톤 목표 기록과 구간 시각",
  description: "풀코스·하프·10K·5K 목표 기록을 넣으면 1km 평균 페이스와 5km마다 지나는 시각을 바로 계산해요. 페이스별 완주 기록 표도 함께, 가입 없이 무료.",
  path: PATH,
});

const pad = (value: number) => String(value).padStart(2, "0");
function clock(seconds: number) {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** 1km 4:00 ~ 8:00, 30초 간격. 완주 기록 = 페이스 × 거리(오르막·급수 보정 없음). */
const PACES = Array.from({ length: 9 }, (_, index) => 240 + index * 30);

export default function PaceToolPage() {
  return (
    <AppShell active="races">
      <PageHeader breadcrumb={[{ label: "대회", href: "/races/" }, { label: "페이스 계산기" }]} title="러닝 페이스 계산기" meta="풀·하프·10K·5K · 가입 없이 무료" />
      <p className="cx-intro">목표 기록을 고르거나 넣으면 1km 평균 페이스와 구간마다 지나는 시각이 나와요. 오르막·바람 보정 없이 고른 페이스 그대로 계산해요.</p>

      <Card as="section" className="cx-tool" aria-labelledby="cx-calc">
        <SectionTitle id="cx-calc">목표 · 구간 페이스</SectionTitle>
        <PaceCalculator distances={STANDARD_DISTANCES} />
      </Card>

      <section className="cx-sec" aria-labelledby="cx-table-t">
        <SectionTitle id="cx-table-t">페이스별 완주 기록</SectionTitle>
        <p className="cx-lead">1km를 이 페이스로 끝까지 달렸을 때의 기록이에요. 대회 날에는 출발 줄·급수대에서 조금 더 걸려요.</p>
        <Card flush className="cx-table">
          <div className="ui-table-wrap" tabIndex={0} role="group" aria-label="페이스별 완주 기록 표">
            <table className="ui-table">
              <caption className="sr-only">1km 페이스별 5K·10K·하프·풀코스 완주 기록</caption>
              <thead><tr><th scope="col">페이스<span className="sr-only">(1km)</span></th>{STANDARD_DISTANCES.slice().reverse().map((item) => <th key={item.label} scope="col" className="r">{item.label}</th>)}</tr></thead>
              <tbody>
                {PACES.map((pace) => (
                  <tr key={pace}>
                    <th scope="row"><b className="num">{clock(pace)}</b></th>
                    {STANDARD_DISTANCES.slice().reverse().map((item) => <td key={item.label} className="r"><span className="num">{clock(pace * item.km)}</span></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <p className="cx-intro cx-after">대회를 골랐다면 <A href="/races/">전국 대회 달력</A>에서 그 대회 쪽을 열어 보세요. 그 대회 종목 거리로 바로 계산해요.</p>
      <CollectionNav current={PATH} />
      <JsonLd graph={[
        { "@type": "WebApplication", "@id": `${SITE_ORIGIN}${PATH}#app`, name: "러닝 페이스 계산기", url: `${SITE_ORIGIN}${PATH}`, applicationCategory: "SportsApplication", operatingSystem: "Web", inLanguage: "ko-KR", isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" } },
        breadcrumbList([{ name: "대회", path: "/races/" }, { name: "페이스 계산기", path: PATH }]),
      ]} />
    </AppShell>
  );
}
