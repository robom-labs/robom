// 기록 상세(24판 PcRunDetail·RunDetail, LAYOUT_MAP §3). 예시 러너 피리의 최근 기록 8개를 정적 쪽으로 만든다(미리 보기).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell";
import { DETAIL_SLUGS, getRunDetail } from "@/data/log";
import { pageMeta } from "@/lib/seo";
import { EARLY_TAP_SCRIPT } from "@/lib/early-tap-script";
import { RunDetailView } from "./RunDetailView";
import "../log.css";
import "./run.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return DETAIL_SLUGS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const detail = getRunDetail((await params).id);
  if (!detail) return {};
  const r = detail.run;
  // 날짜는 미리 보기 시계로 브라우저에서 미는 값이라 머리글(정적)에는 넣지 않는다.
  return pageMeta({
    title: `${r.name} ${r.km.toFixed(1)}km ${r.time} · 기록`,
    description: `${r.place}에서 달린 ${r.name} ${r.km.toFixed(2)}km, ${r.time} · 평균 ${r.pace}/km 기록 미리 보기 · 달린 길 지도 · 1km 구간 · 페이스·심박·고도 그래프.`,
    path: `/log/${detail.slug}/`,
    index: false,
  });
}

export default async function RunDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const detail = getRunDetail((await params).id);
  if (!detail) notFound();
  return (
    <AppShell active="log" preview>
      <script dangerouslySetInnerHTML={{ __html: EARLY_TAP_SCRIPT }} />
      <RunDetailView detail={detail} />
    </AppShell>
  );
}
