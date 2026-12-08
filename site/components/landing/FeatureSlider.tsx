"use client";
// 첫 화면 "넘기는 소개판"(REVISION §47): 번호표 1~5 + 좌우 화살표로 한 장씩. 한 장 = 왼쪽 글(번호·제목·설명·3가지) + 오른쪽 그림.
// 모든 장의 글은 처음 HTML 에 다 들어 있다(검색·화면 읽기 프로그램). 보이는 장만 바꾼다. 자동으로 넘기지 않는다.
// 무거운 그림(지도)은 그 장을 처음 열 때 그린다(useSlideSeen).
import { createContext, useContext, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { IconCheck, IconChevronLeft, IconChevronRight } from "../icons";

export type Slide = { n: string; tab: string; kicker: string; title: [string, string]; body: string; points: readonly string[]; art: ReactNode };

const SeenContext = createContext(true);
/** 이 장을 한 번이라도 열었나(지도처럼 숨긴 채 그리면 안 되는 그림용). */
export function useSlideSeen() {
  return useContext(SeenContext);
}

export function FeatureSlider({ slides, label }: { slides: Slide[]; label: string }) {
  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const go = (next: number, focus = false) => {
    const target = (next + slides.length) % slides.length;
    setIndex(target);
    setSeen((prev) => (prev.has(target) ? prev : new Set(prev).add(target)));
    if (focus) tabs.current[target]?.focus();
  };
  const onTabKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") { event.preventDefault(); go(index + 1, true); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); go(index - 1, true); }
    else if (event.key === "Home") { event.preventDefault(); go(0, true); }
    else if (event.key === "End") { event.preventDefault(); go(slides.length - 1, true); }
  };
  return (
    <section className="ld-slider" aria-roledescription="소개판" aria-label={label}>
      <div className="ld-sl-bar">
        <div className="ld-sl-tabs" role="tablist" aria-label="로봄이 잘하는 것">
          {slides.map((slide, at) => (
            <button
              key={slide.n}
              ref={(el) => { tabs.current[at] = el; }}
              type="button"
              role="tab"
              id={`${base}-t${at}`}
              aria-controls={`${base}-p${at}`}
              aria-selected={at === index}
              tabIndex={at === index ? 0 : -1}
              className="ld-sl-tab"
              onClick={() => go(at)}
              onKeyDown={onTabKey}
            >
              <b className="num">{at + 1}</b><span>{slide.tab}</span>
            </button>
          ))}
        </div>
        <div className="ld-sl-arrows">
          <span className="ld-sl-count num" aria-hidden="true">{index + 1} / {slides.length}</span>
          <button type="button" className="ld-sl-arrow" onClick={() => go(index - 1)} aria-label="이전 소개"><IconChevronLeft size={20} /></button>
          <button type="button" className="ld-sl-arrow" onClick={() => go(index + 1)} aria-label="다음 소개"><IconChevronRight size={20} /></button>
        </div>
      </div>
      {slides.map((slide, at) => (
        <div key={slide.n} className="ld-sl-panel" role="tabpanel" id={`${base}-p${at}`} aria-labelledby={`${base}-t${at}`} hidden={at !== index}>
          <div className="ld-sl-copy">
            <p className="ld-feature-kicker"><b className="num">{slide.n}</b>{slide.kicker}</p>
            <h3>{slide.title[0]}<br />{slide.title[1]}</h3>
            <p className="ld-feature-body">{slide.body}</p>
            <ul>{slide.points.map((point) => <li key={point}><IconCheck size={15} strokeWidth={2.4} />{point}</li>)}</ul>
          </div>
          <div className="ld-sl-art"><SeenContext.Provider value={seen.has(at)}>{slide.art}</SeenContext.Provider></div>
        </div>
      ))}
    </section>
  );
}
