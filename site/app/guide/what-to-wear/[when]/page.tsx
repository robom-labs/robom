// 기온별, 계절별 러닝 복장 한 쪽씩(PLAN_355): "0도 러닝 복장", "겨울 러닝 복장". 그림과 옷은 오늘 화면과 같은 자료(data/outfit-v24.json).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/seo/Landing";
import { OutfitLook } from "@/components/outfit/OutfitLook";
import { SectionTitle } from "@/components/ui";
import { OUTFIT_LEVELS, outfitParts, type OutfitLevel } from "@/lib/outfit";
import { SEASON_LINKS, WEAR_LINKS } from "@/lib/search-links";
import { SEASONS, TEMPS } from "@/lib/search-slugs.mjs";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => [...TEMPS, ...SEASONS].map(([when]) => ({ when: String(when) }));
type Params = { params: Promise<{ when: string }> };

const say = (text: string) => text.replaceAll(" + ", ", ").replace(/(?<=[가-힣])·(?=[가-힣])/g, ", ");
const feel = (level: OutfitLevel) => (level.min === null ? "영하 12도 아래" : level.max === null ? "28도 위" : `${level.min}~${level.max}도`);
/** 받침이 있으면 앞, 없으면 뒤 */
const tail = (word: string, a: string, b: string) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? a : b);

function find(when: string) {
  const temp = TEMPS.find(([slug]) => slug === when), season = SEASONS.find(([slug]) => slug === when);
  if (temp) return { name: String(temp[1]), levels: [OUTFIT_LEVELS[Number(temp[2])]], span: "" };
  if (season) return { name: String(season[1]), levels: OUTFIT_LEVELS.slice(Number(season[2]), Number(season[3]) + 1), span: String(season[4]) };
  return null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { when } = await params, it = find(when);
  if (!it) return {};
  const [level] = it.levels, items = level.items;
  return pageMeta(it.span
    ? { title: `${it.name} 러닝 복장, ${it.span}`, description: `${it.name} 러닝 때 입을 옷을 ${it.span} 그림으로 봐요. 상의와 하의, 장갑과 모자까지 기온마다 남녀 옷차림이 있어요.`, path: `/guide/what-to-wear/${when}/` }
    : { title: `${it.name} 러닝 복장, ${items.slice(0, 2).join("과 ").replace("패딩 러닝 재킷", "패딩 재킷").replace(/([가-힣])과 /, (_, c: string) => `${c}${tail(c, "과", "와")} `)}`, description: `${it.name}에는 ${items.join(", ")}${tail(items[items.length - 1], "이면", "면")} 돼요. 체감 온도 ${feel(level)}의 남녀 러닝 옷차림을 그림으로 봐요.`, path: `/guide/what-to-wear/${when}/` });
}

function Look({ level, name }: { level: OutfitLevel; name: string }) {
  return (
    <div className="cx-wear-card">
      <OutfitLook pics={(["w", "m"] as const).map((who) => ({ pic: level.pics[who], alt: `${name} 러닝 복장 ${who === "w" ? "여자" : "남자"}: ${level.items.join(", ")}` }))} parts={outfitParts(level, null)} dots={false}>
        <dl className="cx-wear-more">
          {level.wear.filter(([part]) => part === "바꿔 입기").map(([part, item]) => <div key={part}><dt>{part}</dt><dd>{say(item).replace(/^또는 /, "")}</dd></div>)}
          {level.carry.length > 0 && <div><dt>챙길 것</dt><dd>{level.carry.map((t) => say(t).replace(/\([^)]*\)/g, "")).join(", ")}</dd></div>}
        </dl>
      </OutfitLook>
    </div>
  );
}

export default async function WearPage({ params }: Params) {
  const { when } = await params, it = find(when);
  if (!it) notFound();
  const path = `/guide/what-to-wear/${when}/`, one = it.levels.length === 1 ? it.levels[0] : null, last = one?.items[one.items.length - 1] ?? "";
  return (
    <Landing active="tools" path={path} title={`${it.name} 러닝 복장`} crumbs={[{ label: "러닝 도구", href: "/tools/" }, { label: "기온별 러닝 복장", href: "/guide/what-to-wear/" }]}
      answer={one ? <><b>{one.items.slice(0, -1).map((t) => t + ", ").join("")}</b><span className="nowrap"><b>{last}</b>{tail(last, "이면", "면")} 돼요.</span> 체감 온도 {feel(one)} 기준이에요.</> : <><b>{it.span}</b> 체감 온도에 맞춰 골라요.</>}
      rows={[{ name: "기온", links: WEAR_LINKS }, { name: "계절", links: SEASON_LINKS }, { name: "오늘", links: [{ href: "/today/", label: "우리 동네 오늘 옷차림" }] }]}>
      {one ? <Look level={one} name={it.name} /> : it.levels.map((level) => (
        <section key={level.id} className="cx-sec" aria-labelledby={`w-${level.id}`}>
          <SectionTitle id={`w-${level.id}`}>{`체감 ${feel(level)}`}</SectionTitle>
          <Look level={level} name={`${it.name} ${feel(level)}`} />
        </section>
      ))}
    </Landing>
  );
}
