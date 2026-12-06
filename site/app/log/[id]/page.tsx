// 기록 상세(24판 PcRunDetail·RunDetail, LAYOUT_MAP §3). 예시 러너 피리의 최근 기록 8개를 정적 쪽으로 만든다(미리 보기).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell";
import { DETAIL_SLUGS, dayOf, getRunDetail, monthDayOf } from "@/data/log";
import { pageMeta } from "@/lib/seo";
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
  const [m, d] = monthDayOf(dayOf(r.date));
  return pageMeta({
    title: `${m}월 ${d}일 ${r.name} · 기록`,
    description: `${m}월 ${d}일 ${r.place}에서 달린 ${r.name} ${r.km.toFixed(2)}km, ${r.time} · 평균 ${r.pace}/km 기록 미리 보기예요. 달린 길 지도, 1km 구간, 페이스·심박·고도 그래프를 봐요.`,
    path: `/log/${detail.slug}/`,
    index: false,
  });
}

export default async function RunDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const detail = getRunDetail((await params).id);
  if (!detail) notFound();
  return (
    <AppShell active="log" preview>
      <RunDetailView detail={detail} />
    </AppShell>
  );
}
