// 러닝 사전 낱말 쪽(/dict/<id>/, 대개편 14): 한 줄 뜻 · 아픈 낱말 알림 줄 · 긴 설명(다른 낱말에 밑줄) · 근거 · 이어 보기.
// 183쪽을 굽는다(generateStaticParams). 검색용 제목·설명과 구조화 자료(DefinedTerm)를 쪽마다.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AutoTerms, termScope } from "@/components/dict/AutoTerms";
import { CareNote } from "@/components/dict/CareNote";
import { DICT_PATH, DICT_SET_ID, levelLabel, termMeta, termPath, TOPIC_GLYPH, topicLabel } from "@/components/dict/meta";
import { Glyph, IconArrowRight } from "@/components/icons";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { Button, Chip, ListGroup, ListRow } from "@/components/ui/ds";
import { getTerm, TERMS } from "@/data/dict/terms";
import { breadcrumbList } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import "@/components/dict/dict.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return TERMS.map((term) => ({ id: term.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const term = getTerm((await params).id);
  return term ? termMeta(term) : {};
}

export default async function TermPage({ params }: { params: Promise<{ id: string }> }) {
  const term = getTerm((await params).id);
  if (!term) notFound();
  const topic = { label: topicLabel(term), glyph: TOPIC_GLYPH[term.topic] };
  const related = term.related.map(getTerm).filter((item) => item !== undefined);
  // 이 쪽 주인공 낱말과 아래 "이어 보기" 낱말은 본문에서 밑줄 치지 않는다(같은 곳으로 두 번 보내지 않게).
  const scope = termScope([term.id, ...term.related]);
  const url = `${SITE_ORIGIN}${termPath(term.id)}`;
  return (
    <AppShell active="dict">
      <PageHeader
        breadcrumb={[{ label: "러닝 사전", href: DICT_PATH }, { label: `${topic.label} 낱말`, href: `${DICT_PATH}#${term.topic}` }, { label: term.word }]}
        title={term.word}
      />
      <article className="dict-term" aria-labelledby="page-title">
        <p className="dict-term-tags">
          <Chip icon={<Glyph name={topic.glyph} size={18} />}>{topic.label}</Chip>
          <Chip tone={term.level === "beginner" ? "ok" : "neutral"}>{levelLabel(term)}</Chip>
        </p>
        <p className="dict-term-short">{term.short}</p>
        {term.aliases.length > 0 && <p className="dict-term-alias">같은 말 · {term.aliases.join(" · ")}</p>}
        {term.care && <CareNote care={term.care} />}
        <section className="dict-term-long" aria-labelledby="dict-long-t">
          <h2 className="dict-h2" id="dict-long-t">자세히</h2>
          <p><AutoTerms text={term.long} scope={scope} max={4} /></p>
          {term.source && <p className="dict-term-source">숫자 근거 · {term.source}</p>}
        </section>
        {related.length > 0 && (
          <section className="dict-term-related" aria-labelledby="dict-related-t">
            <h2 className="dict-h2" id="dict-related-t">이어 보기</h2>
            <ListGroup label="이어 볼 낱말" className="dict-rows">
              {related.map((item) => <ListRow key={item.id} href={termPath(item.id)} title={item.word} sub={item.short} />)}
            </ListGroup>
          </section>
        )}
        <p className="dict-term-more">
          <Button href={`${DICT_PATH}#${term.topic}`} variant="secondary" iconEnd={<IconArrowRight size={18} />}>{topic.label} 낱말 모두 보기</Button>
        </p>
      </article>
      <JsonLd graph={[
        {
          "@type": "DefinedTerm", "@id": `${url}#term`, name: term.word,
          ...(term.aliases.length ? { alternateName: term.aliases } : {}),
          description: `${term.short}. ${term.long}`,
          url, inLanguage: "ko-KR", termCode: term.id,
          inDefinedTermSet: { "@type": "DefinedTermSet", "@id": DICT_SET_ID, name: "로봄 러닝 사전", url: `${SITE_ORIGIN}${DICT_PATH}` },
        },
        breadcrumbList([{ name: "러닝 사전", path: DICT_PATH }, { name: term.word, path: termPath(term.id) }]),
      ]} />
    </AppShell>
  );
}
