"use client";
// 러닝 사전 쪽(/dict/)의 움직이는 부분(대개편 14): 검색(초성 포함) · 오늘의 러닝 용어 · 묶음 탭 6칸(초보 먼저 + 주제 5).
// 목록은 서버에서 다 그려 두고(검색엔진이 183개 주소를 모두 봄) 안 보이는 탭은 hidden 으로만 숨긴다.
// 네 상태: 준비 중(하이드레이션 전 — 검색 칸 aria-busy · "검색 준비 중") · 비어 있음(검색 0개 → 버튼 하나 "검색 지우기")
//          · 오류(이 부분만 ErrorState + 다시 시도) · 정상.
import { Component, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Glyph, IconArrowRight, IconClose, IconSearch } from "@/components/icons";
import { Button, Card, Chip, EmptyState, ErrorState, ListGroup, ListRow, Tabs, TERM_TOPIC, termHref, type TabItem } from "@/components/ui/ds";
import { DICT_TOPICS, type DictTopic } from "@/data/dict/types";
import { pickTermOfDay } from "@/data/dict/today";
import { prepareIndex, searchTerms, type DictListItem } from "./search";

export type DictTab = "beginner" | DictTopic;
const TAB_IDS: readonly DictTab[] = ["beginner", ...DICT_TOPICS.map((topic) => topic.id)];
const isTab = (value: string): value is DictTab => (TAB_IDS as readonly string[]).includes(value);

const TAB_HINT: Record<DictTab, string> = {
  beginner: "처음 달리기를 시작했다면 이 낱말부터 알아 두면 좋아요.",
  ...Object.fromEntries(DICT_TOPICS.map((topic) => [topic.id, `${topic.label} · ${topic.hint}`])) as Record<DictTopic, string>,
};

const kstDateLabel = (date: Date) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(date);

function TodayCard({ item, dateLabel }: { item: DictListItem; dateLabel: string | null }) {
  const topic = TERM_TOPIC[item.topic];
  return (
    <Card as="section" className="dict-today" aria-labelledby="dict-today-t" tone="accent">
      <p className="dict-today-eyebrow" id="dict-today-t">
        <Glyph name={topic.glyph} size={20} />
        <span>오늘의 러닝 용어{dateLabel && <span className="dict-today-date"> · {dateLabel}</span>}</span>
      </p>
      <h2 className="dict-today-word" data-term-of-day={item.id}>{item.word}</h2>
      <p className="dict-today-short">{item.short}</p>
      <Button href={termHref(item.id)} variant="secondary" size="sm" iconEnd={<IconArrowRight size={18} />} aria-label={`${item.word} 자세히 보기`}>자세히 보기</Button>
    </Card>
  );
}

function TermRows({ items, label, showTopic }: { items: readonly DictListItem[]; label: string; showTopic?: boolean }) {
  return (
    <ListGroup label={label} className="dict-rows">
      {items.map((item) => (
        <ListRow
          key={item.id}
          href={termHref(item.id)}
          title={item.word}
          sub={item.short}
          trail={showTopic ? <Chip>{TERM_TOPIC[item.topic].label}</Chip> : undefined}
        />
      ))}
    </ListGroup>
  );
}

class DictBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) {
      return <ErrorState title="사전을 못 그렸어요" text="잠깐 뒤에 다시 해 볼게요." onRetry={() => this.setState({ failed: false })} />;
    }
    return this.props.children;
  }
}

export function DictBrowser(props: { items: DictListItem[]; todayId: string }) {
  return <DictBoundary><DictBrowserInner {...props} /></DictBoundary>;
}

function DictBrowserInner({ items, todayId }: { items: DictListItem[]; todayId: string }) {
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<DictTab>("beginner");
  const [today, setToday] = useState<{ id: string; label: string | null }>({ id: todayId, label: null });
  const input = useRef<HTMLInputElement>(null);
  const topicsRef = useRef<HTMLElement>(null);
  const hintId = useId();
  const index = useMemo(() => prepareIndex(items), [items]);
  const byTab = useMemo(() => {
    const map = { beginner: items.filter((item) => item.level === "beginner") } as Record<DictTab, DictListItem[]>;
    for (const topic of DICT_TOPICS) map[topic.id] = items.filter((item) => item.topic === topic.id);
    return map;
  }, [items]);
  const results = useMemo(() => searchTerms(index, query), [index, query]);
  const searching = query.trim().length > 0;

  // 처음 한 번: 주소의 ?q= · #탭 읽기, 하이드레이션 전에 친 글 살리기, 오늘 날짜(한국)로 오늘의 용어 다시 고르기(쪽은 굽는 날 기준).
  useEffect(() => {
    const url = new URL(window.location.href);
    const typed = input.current?.value ?? "";
    const fromUrl = url.searchParams.get("q") ?? "";
    if (typed || fromUrl) setQuery(typed || fromUrl);
    const hash = decodeURIComponent(url.hash.slice(1));
    if (isTab(hash)) setTab(hash);
    const now = new Date();
    const pick = pickTermOfDay(items, now);
    setToday({ id: pick?.id ?? todayId, label: kstDateLabel(now) });
    setReady(true);
    const onHash = () => {
      const next = decodeURIComponent(window.location.hash.slice(1));
      if (isTab(next)) { setQuery(""); setTab(next); topicsRef.current?.scrollIntoView({ block: "start" }); }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [items, todayId]);

  // 검색어를 주소에 남겨 공유·뒤로 가기에 쓰게(쪽 이동 없이 바꿈).
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim()); else url.searchParams.delete("q");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, [query, ready]);

  const choose = (next: DictTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.hash = next;
    window.history.replaceState(window.history.state, "", url);
  };
  const clear = () => { setQuery(""); input.current?.focus(); };

  const todayItem = items.find((item) => item.id === today.id) ?? items[0];
  const tabs: TabItem<DictTab>[] = TAB_IDS.map((id) => ({
    value: id,
    label: id === "beginner" ? "초보 먼저" : TERM_TOPIC[id].label,
    icon: id === "beginner" ? undefined : <Glyph name={TERM_TOPIC[id].glyph} size={20} />,
    badge: <span className="dict-tab-n">{byTab[id].length}</span>,
  }));

  return (
    <div className="dict">
      <form className="dict-search" role="search" aria-label="러닝 사전 찾기" onSubmit={(event) => { event.preventDefault(); input.current?.blur(); }}>
        <label className="dict-search-box">
          <span className="sr-only">찾을 낱말</span>
          <IconSearch size={22} className="dict-search-ic" />
          <input
            ref={input}
            className="dict-search-input"
            type="search"
            name="q"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="예: 페이스, ㅍㅇㅅ, LSD"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-describedby={hintId}
            aria-busy={!ready || undefined}
          />
          {searching && (
            <button type="button" className="dict-search-x" aria-label="검색 지우기" onClick={clear}><IconClose size={20} /></button>
          )}
        </label>
        <p className="dict-search-hint" id={hintId} aria-live="polite">
          {ready ? `낱말 ${items.length}개 · 첫소리(ㅍㅇㅅ)로도 찾아요` : "검색 준비 중이에요…"}
        </p>
      </form>

      {searching ? (
        <section className="dict-results" aria-labelledby="dict-results-t">
          {results.length > 0 ? (
            <>
              <h2 className="dict-h2" id="dict-results-t" aria-live="polite">‘{query.trim()}’ 낱말 {results.length}개</h2>
              <TermRows items={results} label="찾은 낱말" showTopic />
            </>
          ) : (
            <>
              <h2 className="sr-only" id="dict-results-t">찾은 낱말 없음</h2>
              <EmptyState
                icon={<IconSearch size={28} />}
                title={`‘${query.trim()}’ 낱말이 아직 없어요`}
                text="다른 말이나 첫소리(예: ㅍㅇㅅ)로 찾아보세요."
                headingLevel={3}
                action={<Button variant="primary" onClick={clear}>검색 지우기</Button>}
              />
            </>
          )}
        </section>
      ) : (
        <>
          {todayItem && <TodayCard item={todayItem} dateLabel={today.label} />}
          <section className="dict-topics" id="beginner" ref={topicsRef} aria-labelledby="dict-topics-t">
            <h2 className="dict-h2" id="dict-topics-t">묶음별 낱말</h2>
            <Tabs items={tabs} value={tab} onChange={choose} label="낱말 묶음" idBase="dict" className="dict-tabs" />
            {TAB_IDS.map((id) => (
              <div key={id} role="tabpanel" id={`dict-panel-${id}`} aria-labelledby={`dict-tab-${id}`} hidden={id !== tab} tabIndex={0} className="dict-panel">
                <p className="dict-hint">{TAB_HINT[id]}</p>
                <TermRows items={byTab[id]} label={id === "beginner" ? "초보 먼저 낱말" : `${TERM_TOPIC[id].label} 낱말`} showTopic={id === "beginner"} />
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
