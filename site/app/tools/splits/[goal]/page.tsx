// 목표 기록 하나에 한 쪽(PLAN_355): "서브4 페이스", "하프 2시간 페이스". 셈은 lib/pace-math.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandTable, Landing } from "@/components/seo/Landing";
import { DIST, clock, paceWord, passTimes, timeWord, treadmill, type DistKey } from "@/lib/pace-math";
import { GOAL_LINKS, PACE_LINKS, goalName } from "@/lib/search-links";
import { GOALS, goalSlug } from "@/lib/search-slugs.mjs";
import { pageMeta } from "@/lib/seo";

type Goal = [DistKey, number, string];
const ALL = GOALS as unknown as Goal[];
export const dynamicParams = false;
export const generateStaticParams = () => ALL.map((goal) => ({ goal: goalSlug(goal) }));
type Params = { params: Promise<{ goal: string }> };
const find = (slug: string) => ALL.find((goal) => goalSlug(goal) === slug);
const RACES: Record<DistKey, string> = { full: "full", half: "half", "10k": "10k", "5k": "5k" };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const goal = find((await params).goal);
  if (!goal) return {};
  const [dist, sec] = goal, d = DIST[dist], pace = sec / d.km, mid = passTimes(dist, sec);
  return pageMeta({
    title: `${goalName(goal)} 페이스 ${paceWord(pace)}, 구간 기록표`,
    description: `${d.name}를 ${timeWord(sec)}에 뛰려면 1km를 ${paceWord(pace)}에 가요. ${mid.slice(0, 2).map((r) => `${r.at} ${clock(r.sec)}`).join(", ")}부터 결승선까지 통과 시간을 봐요.`,
    path: `/tools/splits/${goalSlug(goal)}/`,
  });
}

export default async function GoalPage({ params }: Params) {
  const goal = find((await params).goal);
  if (!goal) notFound();
  const [dist, sec] = goal, d = DIST[dist], pace = sec / d.km;
  return (
    <Landing active="tools" path={`/tools/splits/${goalSlug(goal)}/`} title={`${goalName(goal)} 페이스`} crumbs={[{ label: "러닝 도구", href: "/tools/" }, { label: "대회 구간표", href: "/tools/splits/" }]}
      answer={<>{d.name} {timeWord(sec)}, <span className="nowrap">1km <b>{paceWord(pace)}</b>,</span> <span className="nowrap">러닝머신 시속 <b>{treadmill(pace)}km</b></span></>}
      rows={[{ name: "목표", links: GOAL_LINKS }, { name: "페이스", links: PACE_LINKS }, { name: "대회", links: [{ href: `/races/distance/${RACES[dist]}/`, label: `${d.name} 대회 일정` }] }]}>
      <LandTable caption={`${goalName(goal)} 구간 기록표`} head={["지점", "통과 시간"]} rows={passTimes(dist, sec).map((r) => [r.at, clock(r.sec)] as [string, string])} />
    </Landing>
  );
}
