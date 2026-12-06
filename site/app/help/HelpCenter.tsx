"use client";
// 고객센터의 찾기 + 분류 + 질문 목록. 서버로 보내는 것 없이 브라우저 안에서만 거른다.
import { useMemo, useState } from "react";
import { IconClose, IconSearch } from "@/components/icons";
import { A, Accordion, Button, Card, FilterChip } from "@/components/ui";
import { FAQ_CATS, FAQ_KEYWORDS, FAQS, type Faq } from "./faq";

const HOT = "많이 찾는";
const ALL = "전체";
type CatKey = typeof HOT | typeof ALL | (typeof FAQ_CATS)[number];

const norm = (text: string) => text.toLowerCase().replace(/\s+/g, "");
const inCat = (cat: CatKey) => (item: Faq) => (cat === HOT ? Boolean(item.hot) : cat === ALL ? true : item.cat === cat);
const CAT_KEYS: CatKey[] = [HOT, ALL, ...FAQ_CATS];
const CATS = CAT_KEYS.map((key) => ({ key, count: FAQS.filter(inCat(key)).length }));

export function HelpCenter() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CatKey>(HOT);
  const needle = norm(query);
  const list = useMemo(() => (needle ? FAQS.filter((item) => norm(item.q + item.a + item.cat).includes(needle)) : FAQS.filter(inCat(cat))), [needle, cat]);
  const title = needle ? `‘${query.trim()}’ 질문` : cat === ALL ? "모든 질문" : cat === HOT ? "많이 찾는 질문" : cat;

  return (
    <>
      <Card className="hp-search">
        <label className="ui-search hp-search-box">
          <span className="sr-only">질문 찾기</span>
          <IconSearch size={19} />
          <input className="ui-input" type="search" value={query} placeholder="궁금한 것을 적어 보세요" autoComplete="off" enterKeyHint="search" onChange={(event) => setQuery(event.target.value)} />
          {query && <button type="button" className="hp-clear" aria-label="찾는 말 지우기" title="지우기" onClick={() => setQuery("")}><IconClose size={16} /></button>}
        </label>
        <div className="hp-kws" role="group" aria-label="많이 찾는 말">
          <span className="ui-meta" aria-hidden="true">많이 찾는 말</span>
          {FAQ_KEYWORDS.map((word) => <FilterChip key={word} pressed={needle === norm(word)} onClick={() => setQuery(needle === norm(word) ? "" : word)}>{word}</FilterChip>)}
        </div>
      </Card>

      <div className="hp-faq">
        <nav className="hp-cats" aria-label="질문 분류">
          {CATS.map((item, index) => (
            <button key={item.key} type="button" className="hp-cat" data-sep={index === 2 || undefined} aria-pressed={!needle && cat === item.key} onClick={() => { setCat(item.key); setQuery(""); }}>
              <span>{item.key}</span><span className="n">{item.count}</span>
            </button>
          ))}
        </nav>
        <section aria-labelledby="hp-list-title">
          <h2 className="hp-list-title" id="hp-list-title" aria-live="polite">{title} <span>{list.length}개</span></h2>
          {list.length ? (
            list.map((item, index) => (
              <Accordion key={`${needle ? "q" : cat}-${item.id}`} question={item.q} open={index === 0}>
                <span className="hp-cat-tag">{item.cat}</span>
                {item.a}
                {item.link && <> <A href={item.link.href}>{item.link.label}</A></>}
              </Accordion>
            ))
          ) : (
            <Card className="hp-none">
              <p><b>‘{query.trim()}’에 맞는 질문이 없어요</b></p>
              <div className="row">
                <Button onClick={() => setQuery("")}>찾는 말 지우기</Button>
                <Button href="#ask">문의하기</Button>
              </div>
            </Card>
          )}
        </section>
      </div>
    </>
  );
}
