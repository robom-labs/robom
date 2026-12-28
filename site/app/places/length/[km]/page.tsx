// 코스 길이 하나에 한 쪽(PLAN_355): "5km 러닝 코스".
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/seo/Landing";
import { PlaceGroup, kmOf, kmWord, placeListLd } from "@/components/seo/PlaceGroup";
import { PLACES } from "@/data/places";
import { KIND_LINKS, LENGTH_LINKS } from "@/lib/search-links";
import { LENGTHS } from "@/lib/search-slugs.mjs";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => LENGTHS.map(([km]) => ({ km: String(km) }));
type Params = { params: Promise<{ km: string }> };
function find(slug: string) {
  const hit = LENGTHS.find(([key]) => key === slug);
  if (!hit) return null;
  const [, km, from, to] = hit as [string, number, number, number], list = PLACES.filter((place) => { const n = kmOf(place); return n !== null && n >= from && n < to; });
  return { km, list, span: to >= 100 ? `${from}km가 넘는` : `${from}~${to}km` };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { km: slug } = await params, it = find(slug);
  if (!it) return {};
  return pageMeta({ title: `${it.km}km 러닝 코스 ${it.list.length}곳, 전국 지도`, description: `${it.span} 러닝 코스를 전국에서 모았어요. ${it.list.slice(0, 3).map((p) => p.name).join(", ")} 등 ${it.list.length}곳의 길과 화장실을 지도로 봐요.`, path: `/places/length/${slug}/` });
}

export default async function LengthPage({ params }: Params) {
  const { km: slug } = await params, it = find(slug);
  if (!it) notFound();
  const path = `/places/length/${slug}/`, title = `${it.km}km 러닝 코스`, near = [...it.list].sort((a, b) => Math.abs(kmOf(a)! - it.km) - Math.abs(kmOf(b)! - it.km))[0];
  return (
    <Landing active="places" path={path} title={title} crumbs={[{ label: "러닝 코스", href: "/places/" }]} graph={[placeListLd(title, path, it.list)]}
      answer={<>전국 <b>{it.list.length}곳</b>, {near.name} <b>{kmWord(kmOf(near)!)}</b> 등</>}
      rows={[{ name: "길이", links: LENGTH_LINKS }, { name: "종류", links: KIND_LINKS }]}>
      <PlaceGroup list={it.list} />
    </Landing>
  );
}
