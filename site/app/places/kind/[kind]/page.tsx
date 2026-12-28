// 코스 종류 하나에 한 쪽(PLAN_355): "강변 러닝 코스".
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/seo/Landing";
import { PlaceGroup, placeListLd } from "@/components/seo/PlaceGroup";
import { PLACES } from "@/data/places";
import { KIND_LINKS, LENGTH_LINKS } from "@/lib/search-links";
import { KINDS } from "@/lib/search-slugs.mjs";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => KINDS.map(([kind]) => ({ kind: String(kind) }));
type Params = { params: Promise<{ kind: string }> };
function find(slug: string) {
  const hit = KINDS.find(([key]) => key === slug);
  return hit ? { name: hit[1], list: PLACES.filter((place) => place.kind === hit[2]) } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { kind } = await params, it = find(kind);
  if (!it) return {};
  return pageMeta({ title: `${it.name} 러닝 코스 ${it.list.length}곳, 전국 지도`, description: `${it.list.slice(0, 3).map((p) => p.name).join(", ")} 등 ${it.name} 러닝 코스 ${it.list.length}곳을 지역별로 모았어요. 코스 길이와 화장실을 지도로 봐요.`, path: `/places/kind/${kind}/` });
}

export default async function KindPage({ params }: Params) {
  const { kind } = await params, it = find(kind);
  if (!it) notFound();
  const path = `/places/kind/${kind}/`, title = `${it.name} 러닝 코스`, most = [...new Set(it.list.map((p) => p.sido))].map((sido) => ({ sido, n: it.list.filter((p) => p.sido === sido).length })).sort((a, b) => b.n - a.n)[0];
  return (
    <Landing active="places" path={path} title={title} crumbs={[{ label: "러닝 코스", href: "/places/" }]} graph={[placeListLd(title, path, it.list)]}
      answer={<>전국 <b>{it.list.length}곳</b>, 가장 많은 지역 {most.sido} <b>{most.n}곳</b></>}
      rows={[{ name: "종류", links: KIND_LINKS }, { name: "길이", links: LENGTH_LINKS }]}>
      <PlaceGroup list={it.list} />
    </Landing>
  );
}
