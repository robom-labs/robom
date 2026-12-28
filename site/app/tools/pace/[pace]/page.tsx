// 페이스 하나에 한 쪽(PLAN_355): "러닝 페이스 6분". 셈은 lib/pace-math.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandTable, Landing } from "@/components/seo/Landing";
import { DIST, clock, paceWord, timeWord, treadmill } from "@/lib/pace-math";
import { GOAL_LINKS, PACE_LINKS } from "@/lib/search-links";
import { PACES, paceSlug } from "@/lib/search-slugs.mjs";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => PACES.map((sec) => ({ pace: paceSlug(sec) }));
type Params = { params: Promise<{ pace: string }> };
const find = (slug: string) => PACES.find((sec) => paceSlug(sec) === slug);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const sec = find((await params).pace);
  if (!sec) return {};
  return pageMeta({
    title: `러닝 페이스 ${paceWord(sec)}, 10km ${timeWord(sec * 10)}`,
    description: `1km를 ${paceWord(sec)}에 뛰면 5km ${timeWord(sec * 5)}, 10km ${timeWord(sec * 10)}, 하프 ${timeWord(sec * DIST.half.km)}, 풀코스 ${timeWord(sec * DIST.full.km)}이에요. 러닝머신은 시속 ${treadmill(sec)}km예요.`,
    path: `/tools/pace/${paceSlug(sec)}/`,
  });
}

export default async function PacePage({ params }: Params) {
  const sec = find((await params).pace);
  if (!sec) notFound();
  const near = PACES.filter((p) => Math.abs(p - sec) <= 30);
  return (
    <Landing active="tools" path={`/tools/pace/${paceSlug(sec)}/`} title={`러닝 페이스 ${paceWord(sec)}`} crumbs={[{ label: "러닝 도구", href: "/tools/" }, { label: "페이스 계산기", href: "/tools/pace/" }]}
      answer={<><span className="nowrap">10km <b>{timeWord(sec * 10)}</b>,</span> <span className="nowrap">하프 <b>{timeWord(sec * DIST.half.km)}</b>,</span> <span className="nowrap">러닝머신 시속 <b>{treadmill(sec)}km</b></span></>}
      rows={[{ name: "페이스", links: PACE_LINKS }, { name: "목표", links: GOAL_LINKS }, { name: "계산", links: [{ href: "/tools/pace/", label: "페이스 계산기" }, { href: "/tools/treadmill/", label: "러닝머신 속도" }] }]}>
      <LandTable caption="페이스별 완주 기록" head={["거리", ...near.map(paceWord)]} rows={Object.values(DIST).map((d) => [d.name, ...near.map((p) => clock(p * d.km))] as [string, ...string[]])} />
      <LandTable caption="트랙과 러닝머신" head={["맞추는 법", ...near.map(paceWord)]} rows={[["트랙 400m", ...near.map((p) => clock(p * 0.4))], ["러닝머신", ...near.map((p) => `${treadmill(p)}km/h`)]]} />
    </Landing>
  );
}
