"use client";
// 고객센터 찾기 + 왼쪽 분류 + 오른쪽 펼침 답(LAYOUT_MAP 14, 틀 D). 서버로 보내는 것 없이 브라우저 안에서만 거른다.
// 찾는 말이 질문·답·비슷한 말(words) 어디에든 있으면 보인다. 0개면 "이렇게 찾아볼까요" + 많이 찾는 말 + 문의하기.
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

/** 찾는 말을 띄어 쓴 낱말마다 나눠, 모든 낱말이 들어 있는 질문만 남긴다. */
function search(query: string) {
  const words = query.trim().split(/\s+/).map(norm).filter(Boolean);
  return FAQS.filter((item) => {
    const hay = norm(`${item.q}${item.a}${item.cat}${item.words ?? ""}`);
    return words.every((word) => hay.includes(word));
  });
}

export function HelpCenter() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CatKey>(HOT);
  const needle = norm(query);
  const list = useMemo(() => (needle ? search(query) : FAQS.filter(inCat(cat))), [needle, query, cat]);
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
            <div className="hp-list">
              {list.map((item, index) => (
                <Accordion key={`${needle ? "q" : cat}-${item.id}`} question={item.q} open={index === 0}>
                  <span className="hp-cat-tag">{item.cat}</span>
                  {item.a}
                  {item.link && <> <A className="hp-ans-link" href={item.link.href}>{item.link.label}</A></>}
                </Accordion>
              ))}
            </div>
          ) : (
            <Card className="hp-none">
              <p><b>‘{query.trim()}’에 맞는 질문이 없어요</b></p>
              <p className="ui-meta">이렇게 찾아볼까요</p>
              <div className="hp-kws">
                {FAQ_KEYWORDS.map((word) => <FilterChip key={word} pressed={false} onClick={() => setQuery(word)}>{word}</FilterChip>)}
              </div>
              <div className="row">
                <Button onClick={() => setQuery("")}>찾는 말 지우기</Button>
                <Button href="#ask">문의하기</Button>
              </div>
            </Card>
          )}
          <Card className="hp-notfound">
            <div><b>답을 못 찾았나요?</b><p className="ui-meta">평일 2일 안에 메일로 답해요</p></div>
            <div className="row">
              <Button href="/refund/">환불 요청</Button>
              <Button href="#ask">문의하기</Button>
            </div>
          </Card>
        </section>
      </div>
    </>
  );
}
